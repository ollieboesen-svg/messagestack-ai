// ============================================================================
// Browser-side document text extraction.
//
// Everything runs in the user's browser — no file contents are sent to any
// third-party service. Supported: PDF, DOCX, PPTX, XLSX and the plain-text
// family (txt / md / csv / rtf / json). Anything else is reported as
// "unsupported" so the file can still be stored and read by a human.
// ============================================================================

// Cap what we keep. A 300-page PDF can produce megabytes of text, which would
// bloat the JSONB row. 60k chars is far more than enough to theme + summarise.
export const MAX_EXTRACTED_CHARS = 60000;

export type ExtractionStatus = 'extracted' | 'truncated' | 'empty' | 'unsupported' | 'failed';

export interface ExtractionResult {
  text: string;
  status: ExtractionStatus;
  charCount: number;
  wordCount: number;
  pages?: number;
  error?: string;
}

const TEXT_EXTENSIONS = ['txt', 'md', 'markdown', 'csv', 'tsv', 'rtf', 'json', 'log', 'html', 'htm', 'xml'];

export function extensionOf(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

/** Whether we can pull machine-readable text out of this file type. */
export function canExtract(filename: string): boolean {
  const ext = extensionOf(filename);
  return ext === 'pdf' || ext === 'docx' || ext === 'pptx' || ext === 'xlsx' || TEXT_EXTENSIONS.includes(ext);
}

/** Human label for the file type, used in the UI. */
export function fileKindLabel(filename: string): string {
  const ext = extensionOf(filename);
  const map: Record<string, string> = {
    pdf: 'PDF',
    docx: 'Word',
    doc: 'Word (legacy)',
    pptx: 'PowerPoint',
    ppt: 'PowerPoint (legacy)',
    xlsx: 'Excel',
    xls: 'Excel (legacy)',
    csv: 'CSV',
    tsv: 'TSV',
    md: 'Markdown',
    markdown: 'Markdown',
    txt: 'Text',
    rtf: 'Rich Text',
    json: 'JSON',
    png: 'Image',
    jpg: 'Image',
    jpeg: 'Image',
    gif: 'Image',
    webp: 'Image',
    pages: 'Pages',
    key: 'Keynote',
  };
  return map[ext] || (ext ? ext.toUpperCase() : 'File');
}

function normalise(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function finalise(raw: string, pages?: number): ExtractionResult {
  const clean = normalise(raw);
  if (!clean) {
    return { text: '', status: 'empty', charCount: 0, wordCount: 0, pages };
  }
  const truncated = clean.length > MAX_EXTRACTED_CHARS;
  const text = truncated ? clean.slice(0, MAX_EXTRACTED_CHARS) : clean;
  return {
    text,
    status: truncated ? 'truncated' : 'extracted',
    charCount: clean.length,
    wordCount: clean.split(/\s+/).filter(Boolean).length,
    pages,
  };
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------
async function extractPdf(file: File): Promise<ExtractionResult> {
  const pdfjs: any = await import('pdfjs-dist');
  // Self-hosted worker (copied into /public by the copy-pdf-worker script).
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({
    data: buffer,
    isEvalSupported: false,
    useSystemFonts: true,
  }).promise;

  const chunks: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();

    // Rebuild reading order: pdf.js emits positioned glyph runs, so we insert
    // line breaks whenever the renderer signals end-of-line.
    let pageText = '';
    for (const item of content.items as any[]) {
      if (typeof item.str !== 'string') continue;
      pageText += item.str;
      if (item.hasEOL) pageText += '\n';
      else if (!item.str.endsWith(' ')) pageText += ' ';
    }
    chunks.push(pageText);

    page.cleanup();
    if (chunks.join('').length > MAX_EXTRACTED_CHARS * 1.5) break;
  }

  const result = finalise(chunks.join('\n\n'), doc.numPages);
  await doc.destroy();
  return result;
}

// ---------------------------------------------------------------------------
// Office Open XML (docx / pptx / xlsx) — all are ZIP archives of XML
// ---------------------------------------------------------------------------
function xmlToText(xml: string, blockTags: string[]): string {
  let out = xml;
  // Turn paragraph/row boundaries into newlines before stripping tags
  for (const tag of blockTags) {
    out = out.replace(new RegExp(`</${tag}>`, 'g'), '\n');
  }
  out = out.replace(/<[^>]+>/g, '');
  // Decode the handful of entities OOXML actually emits
  out = out
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, '&');
  return out;
}

async function extractOoxml(file: File, kind: 'docx' | 'pptx' | 'xlsx'): Promise<ExtractionResult> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(await file.arrayBuffer());

  if (kind === 'docx') {
    const entry = zip.file('word/document.xml');
    if (!entry) return { text: '', status: 'empty', charCount: 0, wordCount: 0 };
    const xml = await entry.async('string');
    return finalise(xmlToText(xml, ['w:p', 'w:tr']));
  }

  if (kind === 'pptx') {
    const slideFiles = Object.keys(zip.files)
      .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/)?.[1] || 0);
        const nb = Number(b.match(/slide(\d+)\.xml/)?.[1] || 0);
        return na - nb;
      });

    const parts: string[] = [];
    for (let i = 0; i < slideFiles.length; i++) {
      const xml = await zip.files[slideFiles[i]].async('string');
      const body = xmlToText(xml, ['a:p']).trim();
      if (body) parts.push(`--- Slide ${i + 1} ---\n${body}`);
    }
    return finalise(parts.join('\n\n'), slideFiles.length);
  }

  // xlsx: pull the shared string table plus inline strings
  const sharedEntry = zip.file('xl/sharedStrings.xml');
  const parts: string[] = [];
  if (sharedEntry) {
    const xml = await sharedEntry.async('string');
    parts.push(xmlToText(xml, ['si']));
  }
  const sheetNames = Object.keys(zip.files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  for (const name of sheetNames) {
    const xml = await zip.files[name].async('string');
    // Only inline strings carry literal text; numbers alone aren't useful prose
    const inline = xml.match(/<is>[\s\S]*?<\/is>/g);
    if (inline) parts.push(xmlToText(inline.join(''), ['is']));
  }
  return finalise(parts.join('\n'), sheetNames.length);
}

// ---------------------------------------------------------------------------
// Plain text family
// ---------------------------------------------------------------------------
async function extractPlain(file: File, ext: string): Promise<ExtractionResult> {
  let raw = await file.text();

  if (ext === 'rtf') {
    // Strip RTF control words and groups down to the readable payload
    raw = raw
      .replace(/\\'[0-9a-f]{2}/gi, ' ')
      .replace(/\\[a-z]+-?\d* ?/gi, ' ')
      .replace(/[{}]/g, ' ');
  } else if (ext === 'html' || ext === 'htm' || ext === 'xml') {
    raw = xmlToText(raw, ['p', 'div', 'li', 'tr', 'h1', 'h2', 'h3', 'br']);
  } else if (ext === 'json') {
    try {
      // Pull only string leaves — keys and structure add noise, not meaning
      const seen: string[] = [];
      const walk = (v: any) => {
        if (typeof v === 'string') seen.push(v);
        else if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') Object.values(v).forEach(walk);
      };
      walk(JSON.parse(raw));
      raw = seen.join('\n');
    } catch {
      /* fall through with the raw text */
    }
  }

  return finalise(raw);
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------
export async function extractTextFromFile(file: File): Promise<ExtractionResult> {
  const ext = extensionOf(file.name);

  try {
    if (ext === 'pdf') return await extractPdf(file);
    if (ext === 'docx') return await extractOoxml(file, 'docx');
    if (ext === 'pptx') return await extractOoxml(file, 'pptx');
    if (ext === 'xlsx') return await extractOoxml(file, 'xlsx');
    if (TEXT_EXTENSIONS.includes(ext)) return await extractPlain(file, ext);

    return {
      text: '',
      status: 'unsupported',
      charCount: 0,
      wordCount: 0,
      error: `${fileKindLabel(file.name)} files can be stored but not read automatically.`,
    };
  } catch (err: any) {
    console.error('Text extraction failed for', file.name, err);
    return {
      text: '',
      status: 'failed',
      charCount: 0,
      wordCount: 0,
      error: err?.message || 'Could not read this file.',
    };
  }
}

/** Re-extract from an already-uploaded file fetched back as a Blob. */
export async function extractTextFromBlob(blob: Blob, filename: string): Promise<ExtractionResult> {
  const file = new File([blob], filename, { type: blob.type });
  return extractTextFromFile(file);
}
