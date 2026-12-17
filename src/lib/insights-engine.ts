// ============================================================================
// Insights engine — turns raw source material (uploaded documents, the written
// brief, and open-text survey answers) into themes, evidence sentences and
// strategic imperatives.
//
// Runs entirely in the browser and is fully deterministic: the same inputs
// always produce the same output, so a consultant can defend every line of the
// strategy back to the source sentence it came from.
// ============================================================================

const rid = () => Math.random().toString(36).slice(2, 10);

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------
const STOPWORDS = new Set(
  `a about above after again against all am an and any are aren't as at be because been before being below
   between both but by can cannot could couldn't did didn't do does doesn't doing don't down during each few for
   from further had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him
   himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most mustn't my
   myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she she'd
   she'll she's should shouldn't so some such than that that's the their theirs them themselves then there
   there's these they they'd they'll they're they've this those through to too under until up very was wasn't we
   we'd we'll we're we've were weren't what what's when when's where where's which while who who's whom why why's
   with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves also just get got make
   made really much many lot new use used using one two three first second next last thing things way ways
   able across among around before behind beyond however therefore thus within without via per etc ie eg
   slide page figure table appendix contents introduction overview summary conclusion`
    .split(/\s+/)
    .filter(Boolean)
);

const POSITIVE = new Set(
  `good great excellent strong love loved best better improve improved improvement success successful gain gains
   growth grow grew win winning advantage benefit benefits valuable value effective efficient fast easy simple
   clear trusted trust reliable confident positive happy satisfied delight recommend leading leader innovative
   opportunity opportunities impressive outstanding seamless powerful`.split(/\s+/).filter(Boolean)
);

const NEGATIVE = new Set(
  `bad poor weak worst worse difficult difficulty hard confusing confused unclear slow expensive costly complex
   complicated frustrating frustrated frustration problem problems issue issues risk risks concern concerns
   barrier barriers blocker challenge challenges pain painful struggle struggling fail failure failed lose lost
   losing decline declining gap gaps lack lacking missing broken disappointing disappointed friction bottleneck
   churn`.split(/\s+/).filter(Boolean)
);

// Cue families. Each one maps a rhetorical signal in the source material to the
// kind of strategic imperative it should produce.
interface CueFamily {
  id: string;
  label: string;
  patterns: RegExp;
  titlePrefix: string;
  angle: string;
  basePriority: 'high' | 'medium' | 'low';
  /**
   * How unambiguous this signal is. A sentence can trip several families at
   * once ("customers report a 34% reduction" is both audience and proof), so
   * the most specific match wins rather than whichever is declared first.
   */
  specificity: number;
}

const CUE_FAMILIES: CueFamily[] = [
  {
    id: 'challenge',
    label: 'Challenge',
    patterns:
      /\b(challenge|challenges|problem|problems|pain|painful|struggle|struggling|barrier|barriers|blocker|friction|risk|risks|concern|concerns|difficult|difficulty|frustrat\w*|confus\w*|gap|gaps|lack|lacking|obstacle)\b/i,
    titlePrefix: 'Neutralise',
    angle: 'This came through as a recurring obstacle. Messaging has to defuse it rather than talk around it.',
    basePriority: 'high',
    specificity: 4,
  },
  {
    id: 'goal',
    label: 'Objective',
    patterns:
      /\b(goal|goals|objective|objectives|aim|aims|we need to|we want to|we must|our mission|priority|priorities|target of|intend to|looking to|hope to|ambition)\b/i,
    titlePrefix: 'Lead with',
    angle: 'Stated as an explicit intention in the source material, so it belongs at the top of the message hierarchy.',
    basePriority: 'high',
    specificity: 3,
  },
  {
    id: 'differentiator',
    label: 'Differentiator',
    patterns:
      /\b(unique|uniquely|differentiat\w*|unlike|only (?:one|company|platform|provider)|competitive advantage|advantage|stand out|sets us apart|proprietary|exclusive|first to)\b/i,
    titlePrefix: 'Own',
    angle: 'Flagged as a point of difference. Claim it explicitly before a competitor does.',
    basePriority: 'high',
    specificity: 5,
  },
  {
    id: 'audience',
    label: 'Audience',
    patterns:
      /\b(audience|audiences|customer|customers|buyer|buyers|segment|segments|persona|personas|target market|prospect|prospects|stakeholder|stakeholders|decision maker|end user|users)\b/i,
    titlePrefix: 'Speak directly to',
    angle: 'A specific audience is named repeatedly, which means generic messaging will under-perform here.',
    basePriority: 'medium',
    specificity: 2,
  },
  {
    id: 'proof',
    label: 'Proof',
    patterns:
      /(\b\d+(\.\d+)?\s?%|\b(roi|revenue|savings?|saved|increase[ds]?|reduc\w+|growth|grew|doubled|tripled|uplift|conversion|retention|payback|benchmark|case study|result[s]?)\b)/i,
    titlePrefix: 'Prove it with',
    angle: 'Hard numbers are available. Concrete proof outperforms adjectives in every channel.',
    basePriority: 'medium',
    specificity: 6,
  },
];

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface SourceDocument {
  id: string;
  name: string;
  text: string;
}

export interface CorpusInput {
  documents: SourceDocument[];
  brief: string;
  responseTexts: { text: string; label: string }[];
}

export interface Theme {
  term: string;
  label: string;
  count: number;
  weight: number;
  sources: string[];
}

export interface EvidenceSentence {
  id: string;
  text: string;
  source: string;
  score: number;
  cue: string | null;
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface DerivedInsight {
  id: string;
  category: string;
  finding: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  importance: 'high' | 'medium' | 'low';
  origin: 'documents' | 'brief' | 'responses' | 'survey';
}

export interface DerivedImperative {
  id: string;
  title: string;
  description: string;
  rationale: string;
  priority: 'high' | 'medium' | 'low';
  evidence: string[];
  origin: string;
}

export interface CorpusSummary {
  themes: Theme[];
  evidence: EvidenceSentence[];
  insights: DerivedInsight[];
  imperatives: DerivedImperative[];
  stats: {
    documentCount: number;
    briefWords: number;
    responseCount: number;
    totalWords: number;
    sentencesScanned: number;
  };
}

// ---------------------------------------------------------------------------
// Text utilities
// ---------------------------------------------------------------------------
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[-']+|[-']+$/g, ''))
    .filter((w) => w.length > 2 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])|(?<=[.!?])$/)
    .map((s) => s.trim().replace(/^[-•*\d.)\s]+/, '').trim())
    .filter((s) => s.length >= 40 && s.length <= 400 && /[a-z]/.test(s));
}

function titleise(term: string): string {
  return term
    .split(' ')
    .map((w) => (w.length > 3 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function scoreSentiment(tokens: string[]): 'positive' | 'negative' | 'neutral' {
  let pos = 0;
  let neg = 0;
  for (const t of tokens) {
    if (POSITIVE.has(t)) pos++;
    if (NEGATIVE.has(t)) neg++;
  }
  if (neg > pos) return 'negative';
  if (pos > neg) return 'positive';
  return 'neutral';
}

function trimTo(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

// ---------------------------------------------------------------------------
// Theme extraction (unigrams + bigrams, weighted by spread across sources)
// ---------------------------------------------------------------------------
function extractThemes(chunks: { text: string; source: string }[], limit = 12): Theme[] {
  const counts = new Map<string, { count: number; sources: Set<string> }>();

  const bump = (term: string, source: string, by = 1) => {
    const entry = counts.get(term) || { count: 0, sources: new Set<string>() };
    entry.count += by;
    entry.sources.add(source);
    counts.set(term, entry);
  };

  for (const chunk of chunks) {
    const tokens = tokenize(chunk.text);
    for (let i = 0; i < tokens.length; i++) {
      bump(tokens[i], chunk.source);
      if (i < tokens.length - 1) {
        // Bigrams are far more descriptive than single words, so weight them up
        bump(`${tokens[i]} ${tokens[i + 1]}`, chunk.source, 2);
      }
    }
  }

  // Scale the cut-off to the corpus. A 150-word brief has different frequency
  // maths to a 40-page deck, and a fixed threshold would return nothing at all
  // for short inputs.
  const totalTokens = chunks.reduce((n, c) => n + tokenize(c.text).length, 0);
  const minUnigram = totalTokens > 4000 ? 5 : totalTokens > 1200 ? 3 : 2;
  const minBigram = totalTokens > 4000 ? 6 : totalTokens > 1200 ? 4 : 2;

  const themes: Theme[] = [];
  for (const [term, entry] of counts) {
    const isBigram = term.includes(' ');
    if (!isBigram && entry.count < minUnigram) continue;
    if (isBigram && entry.count < minBigram * 2) continue;

    // Spread across multiple sources is a stronger signal than raw frequency
    const spread = 1 + (entry.sources.size - 1) * 0.6;
    themes.push({
      term,
      label: titleise(term),
      count: isBigram ? Math.round(entry.count / 2) : entry.count,
      weight: entry.count * spread * (isBigram ? 1.5 : 1),
      sources: Array.from(entry.sources),
    });
  }

  themes.sort((a, b) => b.weight - a.weight);

  // Drop unigrams that are already covered by a stronger bigram
  const kept: Theme[] = [];
  for (const theme of themes) {
    const covered = kept.some(
      (k) => k.term !== theme.term && k.term.includes(theme.term) && !theme.term.includes(' ')
    );
    if (!covered) kept.push(theme);
    if (kept.length >= limit) break;
  }
  return kept;
}

// ---------------------------------------------------------------------------
// Evidence sentence scoring (extractive summarisation)
// ---------------------------------------------------------------------------
function extractEvidence(
  chunks: { text: string; source: string }[],
  themes: Theme[],
  limit = 24
): EvidenceSentence[] {
  const themeWeight = new Map(themes.map((t) => [t.term, t.weight]));
  const maxWeight = Math.max(1, ...themes.map((t) => t.weight));
  const out: EvidenceSentence[] = [];
  const seen = new Set<string>();

  for (const chunk of chunks) {
    const sentences = splitSentences(chunk.text);
    sentences.forEach((sentence, idx) => {
      const fingerprint = sentence.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
      if (!fingerprint || seen.has(fingerprint)) return;
      seen.add(fingerprint);

      const tokens = tokenize(sentence);
      if (tokens.length < 5) return;

      let score = 0;
      for (const token of tokens) {
        score += (themeWeight.get(token) || 0) / maxWeight;
      }
      for (let i = 0; i < tokens.length - 1; i++) {
        score += ((themeWeight.get(`${tokens[i]} ${tokens[i + 1]}`) || 0) / maxWeight) * 1.5;
      }
      // Normalise so long sentences don't automatically win
      score = score / Math.sqrt(tokens.length);

      // Opening lines of a document usually carry the thesis
      if (idx < 3) score *= 1.15;

      // A sentence can trip several cue families; keep the most specific one
      const cue = CUE_FAMILIES.filter((f) => f.patterns.test(sentence)).sort(
        (a, b) => b.specificity - a.specificity
      )[0];
      if (cue) score *= 1.4;

      out.push({
        id: rid(),
        text: sentence,
        source: chunk.source,
        score,
        cue: cue?.id ?? null,
        sentiment: scoreSentiment(tokens),
      });
    });
  }

  out.sort((a, b) => b.score - a.score);
  return out.slice(0, limit);
}

// ---------------------------------------------------------------------------
// Imperatives
// ---------------------------------------------------------------------------
function buildImperatives(
  evidence: EvidenceSentence[],
  themes: Theme[],
  sourceLabel: string
): DerivedImperative[] {
  const imperatives: DerivedImperative[] = [];
  const usedThemes = new Set<string>();

  for (const family of CUE_FAMILIES) {
    const matches = evidence.filter((e) => e.cue === family.id);
    if (matches.length === 0) continue;

    // Pick the strongest theme actually present in this family's sentences
    const blob = matches.map((m) => m.text.toLowerCase()).join(' ');
    const theme =
      themes.find((t) => !usedThemes.has(t.term) && blob.includes(t.term)) ||
      themes.find((t) => !usedThemes.has(t.term));
    if (!theme) continue;
    usedThemes.add(theme.term);

    const top = matches.slice(0, 3);
    const priority: DerivedImperative['priority'] =
      matches.length >= 4 ? 'high' : matches.length >= 2 ? family.basePriority : 'medium';

    imperatives.push({
      id: rid(),
      title: `${family.titlePrefix}: ${theme.label}`,
      description:
        `${family.label} signal found in ${matches.length} passage${matches.length !== 1 ? 's' : ''} across ${sourceLabel}. ` +
        `Build messaging around "${theme.label.toLowerCase()}" — ${family.angle.charAt(0).toLowerCase()}${family.angle.slice(1)}`,
      rationale: top.map((t) => `“${trimTo(t.text, 180)}” — ${t.source}`).join('\n\n'),
      priority,
      evidence: top.map((t) => t.id),
      origin: family.label,
    });
  }

  return imperatives.sort((a, b) => {
    const rank = { high: 0, medium: 1, low: 2 };
    return rank[a.priority] - rank[b.priority];
  });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export function summariseCorpus(input: CorpusInput): CorpusSummary {
  const chunks: { text: string; source: string }[] = [];

  for (const doc of input.documents) {
    if (doc.text?.trim()) chunks.push({ text: doc.text, source: doc.name });
  }
  if (input.brief?.trim()) {
    chunks.push({ text: input.brief, source: 'Brief & context' });
  }
  for (const r of input.responseTexts) {
    if (r.text?.trim()) chunks.push({ text: r.text, source: r.label });
  }

  const briefWords = input.brief.trim() ? input.brief.trim().split(/\s+/).length : 0;
  const totalWords = chunks.reduce(
    (sum, c) => sum + (c.text.trim() ? c.text.trim().split(/\s+/).length : 0),
    0
  );

  if (chunks.length === 0) {
    return {
      themes: [],
      evidence: [],
      insights: [],
      imperatives: [],
      stats: {
        documentCount: input.documents.length,
        briefWords,
        responseCount: input.responseTexts.length,
        totalWords: 0,
        sentencesScanned: 0,
      },
    };
  }

  const themes = extractThemes(chunks);
  const evidence = extractEvidence(chunks, themes);

  const sourceLabel = [
    input.documents.filter((d) => d.text?.trim()).length
      ? `${input.documents.filter((d) => d.text?.trim()).length} document${
          input.documents.filter((d) => d.text?.trim()).length !== 1 ? 's' : ''
        }`
      : '',
    briefWords ? 'the brief' : '',
    input.responseTexts.length ? `${input.responseTexts.length} open response${input.responseTexts.length !== 1 ? 's' : ''}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  // Insights: dominant themes plus the sharpest sentiment-bearing passages
  const insights: DerivedInsight[] = [];

  themes.slice(0, 5).forEach((theme) => {
    const origin: DerivedInsight['origin'] = theme.sources.includes('Brief & context')
      ? 'brief'
      : input.documents.some((d) => theme.sources.includes(d.name))
      ? 'documents'
      : 'responses';
    insights.push({
      id: rid(),
      category: theme.label,
      finding: `Appears ${theme.count} time${theme.count !== 1 ? 's' : ''} across ${theme.sources.length} source${
        theme.sources.length !== 1 ? 's' : ''
      } (${trimTo(theme.sources.join(', '), 70)})`,
      sentiment: 'neutral',
      importance: theme.weight > 20 ? 'high' : 'medium',
      origin,
    });
  });

  const charged = evidence.filter((e) => e.sentiment !== 'neutral').slice(0, 4);
  charged.forEach((e) => {
    insights.push({
      id: rid(),
      category: e.cue ? CUE_FAMILIES.find((f) => f.id === e.cue)?.label || 'Signal' : 'Signal',
      finding: trimTo(e.text, 200),
      sentiment: e.sentiment,
      importance: e.sentiment === 'negative' ? 'high' : 'medium',
      origin: e.source === 'Brief & context' ? 'brief' : 'documents',
    });
  });

  const imperatives = buildImperatives(evidence, themes, sourceLabel || 'the source material');

  return {
    themes,
    evidence,
    insights,
    imperatives,
    stats: {
      documentCount: input.documents.filter((d) => d.text?.trim()).length,
      briefWords,
      responseCount: input.responseTexts.length,
      totalWords,
      sentencesScanned: chunks.reduce((n, c) => n + splitSentences(c.text).length, 0),
    },
  };
}

// ---------------------------------------------------------------------------
// Positioning pre-fill
// ---------------------------------------------------------------------------
export const POSITIONING_CATEGORIES = [
  'Target Market',
  'Problem Statement',
  'Unique Value',
  'Key Differentiator',
  'Proof Points',
] as const;

export type PositioningCategory = (typeof POSITIONING_CATEGORIES)[number];

export interface Citation {
  id: string;
  text: string;
  source: string;
}

export interface DerivedPositioning {
  category: PositioningCategory;
  content: string;
  citations: Citation[];
  /** Shown in place of content when the material doesn't cover this category. */
  hint?: string;
}

/**
 * Read "Label: value" lines from the brief — the format the prompt chips on the
 * material page seed — keyed by lower-cased label.
 */
export function parseBriefFields(brief: string): Record<string, { value: string; line: string }> {
  const out: Record<string, { value: string; line: string }> = {};
  for (const raw of (brief || '').split(/\n/)) {
    const line = raw.trim();
    const m = line.match(/^([A-Za-z][A-Za-z ]{1,24}):\s*(.+)$/);
    if (!m) continue;
    const key = m[1].trim().toLowerCase();
    const value = m[2].trim();
    if (value && !out[key]) out[key] = { value, line };
  }
  return out;
}

const BRIEF_KEYS: Record<PositioningCategory, string[]> = {
  'Target Market': ['audience', 'target audience', 'target market', 'customers', 'who'],
  'Problem Statement': ['problem', 'challenge', 'pain', 'pain points'],
  'Unique Value': ['value', 'value proposition', 'promise', 'benefit', 'benefits'],
  'Key Differentiator': ['differentiator', 'differentiators', 'difference', 'usp'],
  'Proof Points': ['proof points', 'proof', 'evidence', 'results'],
};

const HINTS: Record<PositioningCategory, string> = {
  'Target Market': 'Your material doesn’t name a specific audience yet. Who is this for?',
  'Problem Statement': 'No clear problem statement found. What tension does your audience feel?',
  'Unique Value': 'No stated outcome found. What do customers get that they can’t get today?',
  'Key Differentiator': 'No point of difference found. What do you do that alternatives don’t?',
  'Proof Points': 'No numbers or results found. Add a metric, customer result or case study.',
};

/**
 * Rules-based first draft of the positioning brief. Each field is filled from
 * the brief's labelled lines first (the user's own words), then from the
 * strongest matching evidence passage, so every entry traces to a source.
 */
export function derivePositioning(summary: CorpusSummary, brief: string): DerivedPositioning[] {
  const fields = parseBriefFields(brief);
  const used = new Set<string>();

  const fromBrief = (category: PositioningCategory): DerivedPositioning | null => {
    for (const key of BRIEF_KEYS[category]) {
      const f = fields[key];
      if (f) {
        return {
          category,
          content: f.value,
          citations: [{ id: `brief:${key}`, text: f.line, source: 'Brief & context' }],
        };
      }
    }
    return null;
  };

  const pick = (
    predicate: (e: EvidenceSentence) => boolean,
    max = 1
  ): EvidenceSentence[] => {
    const hits = summary.evidence.filter((e) => !used.has(e.id) && predicate(e)).slice(0, max);
    for (const h of hits) used.add(h.id);
    return hits;
  };

  const fromEvidence = (category: PositioningCategory, hits: EvidenceSentence[]): DerivedPositioning => ({
    category,
    content: hits.map((h) => trimTo(h.text, 260)).join('\n'),
    citations: hits.map((h) => ({ id: h.id, text: trimTo(h.text, 220), source: h.source })),
  });

  const competitors = fields.competitors?.value || fields.competitor?.value;

  return POSITIONING_CATEGORIES.map((category) => {
    const briefed = fromBrief(category);
    if (briefed) return briefed;

    let hits: EvidenceSentence[] = [];
    if (category === 'Target Market') {
      hits = pick((e) => e.cue === 'audience');
    } else if (category === 'Problem Statement') {
      hits = pick((e) => e.cue === 'challenge' && e.sentiment === 'negative');
      if (!hits.length) hits = pick((e) => e.cue === 'challenge');
    } else if (category === 'Unique Value') {
      hits = pick((e) => e.sentiment === 'positive' && (e.cue === 'goal' || e.cue === null));
      if (!hits.length) hits = pick((e) => e.cue === 'goal');
    } else if (category === 'Key Differentiator') {
      hits = pick((e) => e.cue === 'differentiator');
    } else if (category === 'Proof Points') {
      hits = pick((e) => e.cue === 'proof', 2);
    }

    if (hits.length) return fromEvidence(category, hits);

    const hint =
      category === 'Key Differentiator' && competitors
        ? `Your brief names ${trimTo(competitors, 80)} as alternatives. What do you do that they don’t?`
        : HINTS[category];
    return { category, content: '', citations: [], hint };
  });
}

/** Compact per-document themes, used to label files in the research list. */
export function themesForDocument(text: string, limit = 4): string[] {
  if (!text?.trim()) return [];
  return extractThemes([{ text, source: 'doc' }], limit).map((t) => t.label);
}
