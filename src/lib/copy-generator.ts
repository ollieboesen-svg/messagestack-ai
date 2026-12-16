// Shared copy-generation + quality-scoring logic.
// Extracted so both the demo and real project workspaces can reuse it.

export interface Variation {
  id: string;
  content: string;
  rating?: number;
}

export interface CopyQualityScore {
  overall: number;
  readability: {
    score: number;
    grade: string;
    label: string;
  };
  engagement: {
    score: number;
    estimatedOpen?: number;
    estimatedClick?: number;
  };
  structure: {
    score: number;
    hasHook: boolean;
    hasValue: boolean;
    hasCTA: boolean;
  };
  tone: {
    score: number;
    consistency: number;
  };
  recommendations: string[];
}

export const channels = [
  { value: "email", label: "Email", icon: "📧" },
  { value: "social-linkedin", label: "LinkedIn Post", icon: "💼" },
  { value: "social-twitter", label: "Twitter/X", icon: "🐦" },
  { value: "website", label: "Website Copy", icon: "🌐" },
  { value: "blog", label: "Blog Post", icon: "📝" },
  { value: "ad", label: "Advertisement", icon: "📢" },
  { value: "press-release", label: "Press Release", icon: "📰" },
  { value: "video-script", label: "Video Script", icon: "🎥" },
  { value: "other", label: "Other", icon: "✨" }
];

export const tones = [
  "Professional",
  "Conversational",
  "Enthusiastic",
  "Educational",
  "Persuasive",
  "Empathetic",
  "Bold",
  "Authoritative"
];

export const audiences = [
  { value: "executives", label: "C-Suite Executives" },
  { value: "marketing", label: "Marketing Teams" },
  { value: "sales", label: "Sales Teams" },
  { value: "product", label: "Product Managers" },
  { value: "developers", label: "Developers" },
  { value: "customers", label: "End Customers" }
];

export const lengths = [
  { value: "short", label: "Short (50-100 words)" },
  { value: "medium", label: "Medium (100-250 words)" },
  { value: "long", label: "Long (250-500 words)" },
  { value: "custom", label: "Custom length" }
];

// Audience-specific key messages
export const keyMessagesByAudience: { [key: string]: string[] } = {
  executives: [
    "Speed to market - 2-4 weeks vs 3-6 months",
    "60-80% cost reduction vs traditional consulting",
    "Strategic speed without sacrificing quality",
    "Enterprise-grade messaging at scale",
    "ROI-driven positioning framework"
  ],
  marketing: [
    "Complete research-to-copy workflow in one platform",
    "AI-powered content generation from strategic frameworks",
    "Save 15+ hours per week on content creation",
    "Consistent, on-brand messaging at scale",
    "Multi-channel optimization built-in"
  ],
  sales: [
    "Battle-tested sales narratives backed by research",
    "42% improvement in discovery call conversion rates",
    "Research-backed messaging that resonates with buyers",
    "Consistent value proposition across all touchpoints",
    "Faster deal cycles with aligned messaging"
  ],
  product: [
    "Evidence-based positioning from real customer insights",
    "Multi-stakeholder research drives every decision",
    "87% improvement in message-market fit",
    "Launch positioning 75% faster",
    "Data-driven go-to-market strategy"
  ],
  developers: [
    "API-first platform for integration flexibility",
    "Built for technical teams who value efficiency",
    "Automated workflows reduce manual effort by 80%",
    "Open architecture, no vendor lock-in",
    "Scale messaging without scaling headcount"
  ],
  customers: [
    "Get strategic messaging without agency costs",
    "Launch faster with AI-powered guidance",
    "Professional results in days, not months",
    "All-in-one platform replaces 5+ tools",
    "Strategic rigor meets AI speed"
  ]
};

// Helper function to generate natural, AI-quality copy
export const generateNaturalCopy = (params: {
  channel: string;
  tone: string;
  audience: string;
  keyMessages: string[];
  customPrompt: string;
  brandContext: string;
  targetWordCount: number;
}) => {
  const { channel, tone, audience, keyMessages, customPrompt, brandContext, targetWordCount } = params;

  const audienceLabel = audiences.find(a => a.value === audience)?.label || "teams";
  const hasCustomTopic = customPrompt && customPrompt.trim().length > 0;

  // Core messaging pillars
  const corePillars = {
    speed: "2-4 weeks vs 3-6 months traditional timeline",
    cost: "60-80% cost reduction compared to agency/consulting fees",
    quality: "Enterprise-grade strategic rigor powered by AI",
    workflow: "Complete research-to-copy workflow in one platform",
    proof: "Proven results with Fortune 500 companies and growth-stage startups"
  };

  if (channel === "email") {
    return generateEmailCopy({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", brandContext, targetWordCount, corePillars });
  } else if (channel === "social-linkedin") {
    return generateLinkedInCopy({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", targetWordCount, corePillars });
  } else if (channel === "social-twitter") {
    return generateTwitterCopy({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", corePillars });
  } else if (channel === "website") {
    return generateWebsiteCopy({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", targetWordCount, corePillars });
  } else if (channel === "blog") {
    return generateBlogCopy({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", targetWordCount, corePillars });
  } else if (channel === "ad") {
    return generateAdCopy({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", corePillars });
  } else if (channel === "press-release") {
    return generatePressRelease({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", targetWordCount, corePillars });
  } else if (channel === "video-script") {
    return generateVideoScript({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", targetWordCount, corePillars });
  } else {
    return generateGenericCopy({ tone, audience: audienceLabel, keyMessages, customPrompt: hasCustomTopic ? customPrompt : "", corePillars });
  }
};

// Email copy generation with natural language, interpreting custom prompts as themes/topics
export const generateEmailCopy = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, brandContext, targetWordCount, corePillars } = params;

  // Helper to extract themes from custom prompt
  const extractThemes = (prompt: string) => {
    if (!prompt) return null;
    const lower = prompt.toLowerCase();
    return {
      isWebinar: lower.includes('webinar') || lower.includes('event'),
      isLaunch: lower.includes('launch') || lower.includes('announce'),
      isFeature: lower.includes('feature') || lower.includes('update') || lower.includes('new'),
      isDemo: lower.includes('demo') || lower.includes('trial'),
      dateMatch: prompt.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d+/i) ||
        prompt.match(/\d+\/\d+/) ||
        prompt.match(/\b\d+th\b|\b\d+st\b|\b\d+nd\b|\b\d+rd\b/i),
      timeMatch: prompt.match(/\d+\s*(am|pm|AM|PM|a\.m\.|p\.m\.)/),
      rawPrompt: prompt
    };
  };

  const themes = extractThemes(customPrompt);

  // Generate subject line based on theme interpretation
  let subject = "";
  if (themes) {
    if (themes.isWebinar) {
      const dateStr = themes.dateMatch ? themes.dateMatch[0] : "";
      subject = tone === "Professional"
        ? `Join us${dateStr ? ` ${dateStr}` : ''}: Strategic messaging webinar`
        : tone === "Enthusiastic"
        ? `Don't miss${dateStr ? ` ${dateStr}` : ''} 🚀 Webinar inside!`
        : tone === "Bold"
        ? "This webinar will change how you think about messaging"
        : tone === "Persuasive"
        ? `Reserve your spot${dateStr ? ` for ${dateStr}` : ''}`
        : `Upcoming webinar${dateStr ? ` on ${dateStr}` : ''}`;
    } else if (themes.isLaunch) {
      subject = tone === "Professional"
        ? "Important product announcement"
        : tone === "Enthusiastic"
        ? "Big news! 🚀"
        : tone === "Bold"
        ? "Everything just changed"
        : tone === "Persuasive"
        ? "Don't miss this launch"
        : "Product announcement";
    } else if (themes.isFeature) {
      subject = tone === "Professional"
        ? "New capabilities now available"
        : tone === "Enthusiastic"
        ? "Game-changing update! ⚡"
        : tone === "Bold"
        ? "The upgrade you've been waiting for"
        : "New features available";
    } else {
      subject = tone === "Professional"
        ? "Strategic messaging update"
        : tone === "Enthusiastic"
        ? "You need to see this 🚀"
        : "Important update";
    }
  } else {
    subject = tone === "Enthusiastic"
      ? "🚀 Transform Your Messaging in Weeks, Not Months"
      : tone === "Bold"
      ? "Stop Wasting Months on Messaging"
      : tone === "Professional"
      ? "Strategic Messaging Made Simple"
      : tone === "Persuasive"
      ? "Don't Let Slow Messaging Hold You Back"
      : "Strategic Messaging, Accelerated";
  }

  // Generate opening based on theme interpretation
  let opening = "";
  if (themes) {
    if (themes.isWebinar) {
      const dateStr = themes.dateMatch ? themes.dateMatch[0] : "";
      const timeStr = themes.timeMatch ? ` at ${themes.timeMatch[0]}` : "";
      opening = tone === "Professional"
        ? `I wanted to reach out to invite you to an upcoming webinar${dateStr ? ` on ${dateStr}` : ''}${timeStr} focused on strategic messaging for ${audience.toLowerCase()}.`
        : tone === "Enthusiastic"
        ? `I'm genuinely excited to invite you to a webinar${dateStr ? ` happening ${dateStr}` : ''}${timeStr} that's going to transform how you think about messaging!`
        : tone === "Bold"
        ? `Let's be direct: We're hosting a webinar${dateStr ? ` on ${dateStr}` : ''}${timeStr} that challenges everything you know about strategic messaging.`
        : tone === "Persuasive"
        ? `What if you could learn the secrets to faster, better messaging? Join our webinar${dateStr ? ` on ${dateStr}` : ''}${timeStr}.`
        : `We're hosting a webinar${dateStr ? ` on ${dateStr}` : ''}${timeStr} specifically for ${audience.toLowerCase()}.`;
    } else if (themes.isLaunch) {
      opening = tone === "Professional"
        ? `I wanted to share some important news about our platform that will significantly impact how ${audience.toLowerCase()} approach strategic messaging.`
        : tone === "Enthusiastic"
        ? `I'm genuinely excited to share news that's going to transform how you develop strategic messaging!`
        : tone === "Bold"
        ? `The messaging landscape just changed. Here's what ${audience.toLowerCase()} need to know.`
        : `We're announcing something that ${audience.toLowerCase()} have been asking for.`;
    } else if (themes.isFeature) {
      opening = tone === "Professional"
        ? `I wanted to update you on new capabilities we've developed specifically for ${audience.toLowerCase()}.`
        : tone === "Enthusiastic"
        ? `We just released something that's going to make your messaging workflow so much better!`
        : `We've been working on something that ${audience.toLowerCase()} are going to love.`;
    } else {
      opening = tone === "Professional"
        ? `I wanted to reach out regarding strategic messaging for ${audience.toLowerCase()}.`
        : tone === "Enthusiastic"
        ? `I'm genuinely excited to share something that could transform your messaging process!`
        : `${audience} face a critical challenge: developing strategic positioning that's both rigorous and fast.`;
    }
  } else {
    opening = tone === "Professional"
      ? `${audience} face a critical challenge: developing strategic positioning that's both rigorous and fast.`
      : tone === "Enthusiastic"
      ? `This is going to change how you think about strategic messaging. Seriously.`
      : tone === "Bold"
      ? `Traditional messaging development is broken. 3-6 months. Tens of thousands of dollars. Fragmented tools. There's a better way.`
      : tone === "Persuasive"
      ? `Imagine launching strategic positioning in 2-4 weeks instead of 3-6 months. For ${audience.toLowerCase()}, this isn't a dream—it's now possible.`
      : `We understand that ${audience.toLowerCase()} face unique challenges in today's fast-paced market.`;
  }

  // Generate value proposition based on theme
  let valueSection = "";
  if (themes) {
    if (themes.isWebinar) {
      valueSection = `\n\nIn this session, you'll discover how MessageStack enables ${audience.toLowerCase()} to develop strategic positioning in 2-4 weeks instead of months—combining AI-powered efficiency with rigorous strategic methodology.`;
    } else if (themes.isLaunch) {
      valueSection = `\n\nToday, we're launching enhanced capabilities that help ${audience.toLowerCase()} accelerate their messaging development while maintaining strategic quality. This represents a fundamental shift in how teams approach positioning.`;
    } else if (themes.isFeature) {
      valueSection = `\n\nThese new features address the challenges ${audience.toLowerCase()} face daily: accelerating messaging timelines, reducing costs, and maintaining strategic rigor throughout the process.`;
    } else {
      valueSection = `\n\nMessageStack transforms how ${audience.toLowerCase()} develop strategic positioning—combining research, analytics, strategy, and AI-powered copy generation in one intelligent platform.`;
    }
  } else {
    valueSection = `\n\nMessageStack is the intelligent platform that brings together research, analytics, strategy, and AI-powered copy generation. Everything ${audience.toLowerCase()} need, in one place.`;
  }

  // Key messages integration (natural, not bullet points for short emails)
  let messagesSection = "";
  if (keyMessages.length > 0) {
    if (targetWordCount < 120) {
      messagesSection = `\n\n${keyMessages[0]}. ${keyMessages[1] || ''}`.trim();
    } else if (targetWordCount < 200) {
      messagesSection = `\n\nWhat makes this possible?\n\n${keyMessages.slice(0, 3).map((m: string) => `• ${m}`).join('\n')}`;
    } else {
      messagesSection = `\n\nHere's what ${audience.toLowerCase()} are experiencing:\n\n${keyMessages.map((m: string) => `• ${m}`).join('\n')}\n\n${brandContext ? 'Our approach combines proven strategic frameworks with AI-powered efficiency. The result? Professional positioning that meets your brand standards, delivered in a fraction of the traditional timeline.' : 'This isn\'t about cutting corners—it\'s about working smarter. Strategic rigor meets AI speed.'}`;
    }
  }

  // Closing with appropriate CTA
  const closings = {
    Professional: targetWordCount > 200
      ? "\n\nWe'd welcome the opportunity to discuss how MessageStack can support your objectives. Would you be available for a brief conversation?"
      : "\n\nI'd be happy to share more details.",
    Enthusiastic: "\n\nReady to transform your messaging process? Let's make it happen! 🚀",
    Bold: "\n\nStop settling for slow. Book a demo and see the difference.",
    Persuasive: "\n\nDon't let traditional timelines hold you back. Join the teams already shipping messaging 75% faster.",
    Conversational: "\n\nWant to chat about it? I'd love to show you how it works.",
    Empathetic: "\n\nWe're here to help. Let's talk about making your messaging process easier.",
    Educational: targetWordCount > 200
      ? "\n\nInterested in learning more about this approach? We've prepared resources specifically for ${audience.toLowerCase()}."
      : "\n\nWant to learn more? Let's connect.",
    Authoritative: "\n\nWe invite you to evaluate MessageStack for your organization. Contact us to schedule a comprehensive demonstration."
  };

  const closing = closings[tone as keyof typeof closings] || closings.Professional;

  const signature = tone === "Conversational" ? "\n\nCheers,\nThe MessageStack Team"
    : tone === "Enthusiastic" ? "\n\nLet's go! 🚀\nThe MessageStack Team"
    : "\n\nBest regards,\nThe MessageStack Team";

  // Construct email
  return `Subject: ${subject}

${opening}

${valueSection}${messagesSection}${closing}${signature}`;
};

// LinkedIn copy generation
export const generateLinkedInCopy = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, targetWordCount, corePillars } = params;

  // Extract themes from prompt
  const extractThemes = (prompt: string) => {
    if (!prompt) return null;
    const lower = prompt.toLowerCase();
    return {
      isWebinar: lower.includes('webinar') || lower.includes('event'),
      isLaunch: lower.includes('launch') || lower.includes('announce'),
      isFeature: lower.includes('feature') || lower.includes('update') || lower.includes('new'),
      dateMatch: prompt.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d+/i) ||
        prompt.match(/\d+\/\d+/),
      rawPrompt: prompt
    };
  };

  const themes = extractThemes(customPrompt);

  // Generate hook based on theme interpretation
  let hook = "";
  if (themes) {
    if (themes.isWebinar) {
      const dateStr = themes.dateMatch ? themes.dateMatch[0] : "";
      hook = tone === "Professional"
        ? `For ${audience}: Join our upcoming webinar${dateStr ? ` on ${dateStr}` : ''} on strategic messaging.`
        : tone === "Enthusiastic"
        ? `🚀 Webinar alert for ${audience}${dateStr ? ` - ${dateStr}` : ''}!`
        : tone === "Bold"
        ? `This webinar${dateStr ? ` on ${dateStr}` : ''} will change how you think about messaging.`
        : `${audience}: Strategic messaging webinar${dateStr ? ` - ${dateStr}` : ''}.`;
    } else if (themes.isLaunch) {
      hook = tone === "Professional"
        ? `For ${audience}: Important platform announcement.`
        : tone === "Enthusiastic"
        ? `Big news for ${audience}! 🚀`
        : tone === "Bold"
        ? `The messaging landscape just changed for ${audience}.`
        : `Announcing: New capabilities for ${audience}.`;
    } else if (themes.isFeature) {
      hook = tone === "Professional"
        ? `For ${audience}: New features now available.`
        : tone === "Enthusiastic"
        ? `Game-changing update for ${audience}! ⚡`
        : `${audience}: See what's new.`;
    } else {
      hook = tone === "Professional"
        ? `For ${audience}: Strategic messaging update.`
        : tone === "Enthusiastic"
        ? `${audience} - this is huge! 🚀`
        : `${audience}: Time to rethink messaging.`;
    }
  } else {
    hook = tone === "Professional"
      ? `${audience} are rethinking strategic messaging. Here's why.`
      : tone === "Enthusiastic"
      ? `Game-changer alert for strategic messaging 🎯`
      : tone === "Bold"
      ? `Traditional messaging development is dead. Here's what's replacing it.`
      : `Real talk for ${audience}:`;
  }

  // Body content based on theme
  let body = "";
  if (themes) {
    if (themes.isWebinar) {
      const dateStr = themes.dateMatch ? themes.dateMatch[0] : "";
      body = `We're hosting a webinar${dateStr ? ` on ${dateStr}` : ''} specifically designed for ${audience}.\n\nYou'll learn:\n→ How to develop strategic positioning in 2-4 weeks (not months)\n→ AI-powered workflows that maintain strategic rigor\n→ Real examples from teams who've transformed their process\n\nThis isn't theory. It's practical methodology you can implement immediately.`;
    } else if (themes.isLaunch) {
      body = `Today marks a significant shift for ${audience}.\n\nWe're launching enhanced capabilities that address the core challenges teams face: compressed timelines, budget constraints, and the need for strategic quality.\n\nMessageStack now integrates:\n→ Multi-stakeholder research collection\n→ AI-powered analytics and insights\n→ Strategic framework development\n→ Channel-optimized copy generation\n\nComplete workflow. One platform.`;
    } else if (themes.isFeature) {
      body = `New capabilities just dropped for ${audience}.\n\nThese features directly address what teams have been asking for:\n${keyMessages.length > 0 ? keyMessages.slice(0, 3).map((m: string) => `✓ ${m}`).join('\n') : '✓ Faster messaging development\n✓ Better strategic quality\n✓ Integrated workflow'}`;
    } else {
      body = `MessageStack helps ${audience} with exactly this challenge—combining strategic rigor with AI-powered speed.\n\n${keyMessages.length > 0 ? keyMessages.slice(0, 3).map((m: string) => `✓ ${m}`).join('\n') : '✓ 2-4 weeks vs 3-6 months\n✓ 60-80% cost reduction\n✓ Complete integrated workflow'}`;
    }
  } else {
    body = `The messaging development process is broken:\n\n❌ 3-6 month timelines\n❌ $50K-$150K consulting fees\n❌ Fragmented tools and vendors\n❌ Disconnected workflows\n\n✅ MessageStack changes this:\n${keyMessages.length > 0 ? keyMessages.slice(0, 3).map((m: string) => `✓ ${m}`).join('\n') : '✓ 2-4 weeks vs 3-6 months\n✓ 60-80% cost reduction\n✓ Complete integrated workflow'}`;
  }

  // Evidence/proof section for longer posts
  let proofSection = "";
  if (targetWordCount > 150) {
    proofSection = `\n\n${tone === "Authoritative" ? "Our research with Fortune 500 companies and growth-stage startups" : "Teams using MessageStack"} report:\n• 75% faster messaging development\n• 60-80% cost reduction vs consulting\n• 87% improvement in message-market fit\n\nThis isn't about shortcuts. It's about working smarter.`;
  }

  // Call to action
  const ctas = {
    Professional: `\n\nInterested in this approach? Learn more: messagestack.ai`,
    Enthusiastic: `\n\nReady to transform your messaging? 🚀 Visit messagestack.ai`,
    Bold: `\n\nStop settling for slow. → messagestack.ai`,
    Conversational: `\n\nThoughts? I'd love to hear your take. And if you want to learn more: messagestack.ai`,
    Persuasive: `\n\nDon't get left behind. Explore MessageStack: messagestack.ai`,
    Educational: `\n\nWant to dive deeper? Full resource library at messagestack.ai`,
    Authoritative: `\n\nFor additional information: messagestack.ai`,
    Empathetic: `\n\nLet's make messaging easier. Learn more: messagestack.ai`
  };

  const cta = ctas[tone as keyof typeof ctas] || ctas.Professional;

  const hashtags = customPrompt && customPrompt.toLowerCase().includes('ai')
    ? `\n\n#AI #Strategy #Marketing #B2B`
    : `\n\n#Strategy #Marketing #ProductMarketing #B2B`;

  return `${hook}\n\n${body}${proofSection}${cta}${hashtags}`;
};

// Twitter copy generation
export const generateTwitterCopy = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, corePillars } = params;

  const tweets = {
    withPrompt: {
      launch: [
        `Product launches need strategic positioning. But 3-6 months with consultants? That's outdated.\n\n${audience} now complete launch messaging in 2-4 weeks with MessageStack.\n\n→ messagestack.ai`,
        `Launch positioning in weeks, not months.\n\nThat's not a dream—it's how ${audience} work now.\n\nMessageStack: ${keyMessages[0] || 'Strategic rigor + AI speed'}\n\n🚀 messagestack.ai`
      ],
      cost: [
        `Strategic messaging: $50K-$150K with consultants.\n\nOr... 60-80% less with MessageStack.\n\nSame rigor. Better speed. Fraction of the cost.\n\n→ messagestack.ai`,
        `Enterprise-grade messaging without enterprise budgets.\n\n${audience} are making it happen with MessageStack.\n\n💰 messagestack.ai`
      ],
      speed: [
        `2-4 weeks vs 3-6 months.\n\nThat's the new timeline for strategic messaging.\n\nMessageStack for ${audience}:\n${keyMessages.slice(0, 2).map((m: string) => `• ${m.split('-')[0].trim()}`).join('\n')}\n\n⚡ messagestack.ai`,
        `Speed without sacrificing quality.\n\nThat's what ${audience} get with MessageStack.\n\nComplete messaging workflow. 2-4 weeks.\n\n→ messagestack.ai`
      ],
      team: [
        `Messaging is collaborative:\n• Research\n• Strategy  \n• Copy\n• Alignment\n\nMessageStack brings it all together for ${audience}.\n\nOne platform. Complete workflow.\n\n🎯 messagestack.ai`,
        `Stop fragmenting your messaging across tools and vendors.\n\n${audience} are unifying everything with MessageStack.\n\n→ messagestack.ai`
      ],
      default: [
        `${customPrompt}\n\nThat's the problem MessageStack solves for ${audience}.\n\n→ messagestack.ai`,
        `For ${audience}: ${customPrompt.substring(0, 100)}...\n\nMessageStack makes it possible.\n\n🚀 messagestack.ai`
      ]
    },
    withoutPrompt: [
      `Strategic messaging in 2-4 weeks instead of 3-6 months.\n\nThat's what ${audience} are achieving with MessageStack.\n\n${keyMessages[0] || 'AI-powered. Strategically rigorous.'}\n\n→ messagestack.ai`,
      `${audience}: Stop paying $100K+ for strategic messaging.\n\n60-80% cost reduction with MessageStack.\nSame quality. Better speed.\n\n→ messagestack.ai`,
      `The complete messaging workflow:\n✓ Research\n✓ Analytics\n✓ Strategy\n✓ Copy generation\n\nOne platform for ${audience}.\n\n🚀 messagestack.ai`
    ]
  };

  // Select appropriate tweet based on custom prompt
  if (customPrompt) {
    const promptLower = customPrompt.toLowerCase();
    if (promptLower.includes('launch')) {
      return tweets.withPrompt.launch[Math.random() > 0.5 ? 0 : 1];
    } else if (promptLower.includes('cost') || promptLower.includes('budget')) {
      return tweets.withPrompt.cost[Math.random() > 0.5 ? 0 : 1];
    } else if (promptLower.includes('speed') || promptLower.includes('fast')) {
      return tweets.withPrompt.speed[Math.random() > 0.5 ? 0 : 1];
    } else if (promptLower.includes('team') || promptLower.includes('collaboration')) {
      return tweets.withPrompt.team[Math.random() > 0.5 ? 0 : 1];
    } else {
      return tweets.withPrompt.default[0];
    }
  } else {
    const randomIndex = Math.floor(Math.random() * tweets.withoutPrompt.length);
    return tweets.withoutPrompt[randomIndex];
  }
};

// Website copy generation
export const generateWebsiteCopy = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, targetWordCount, corePillars } = params;

  let headline = "";
  if (customPrompt) {
    const promptLower = customPrompt.toLowerCase();
    if (promptLower.includes('launch')) {
      headline = "Launch Positioning in Weeks, Not Months";
    } else if (promptLower.includes('cost') || promptLower.includes('afford')) {
      headline = "Enterprise Messaging Without Enterprise Costs";
    } else if (promptLower.includes('speed') || promptLower.includes('fast')) {
      headline = "Strategic Messaging at the Speed of Business";
    } else if (promptLower.includes('ai')) {
      headline = "AI-Powered Strategic Messaging";
    } else {
      headline = "Transform Your Messaging Workflow";
    }
  } else {
    headline = tone === "Bold"
      ? "Stop Wasting Months on Messaging"
      : tone === "Enthusiastic"
      ? "Strategic Messaging, Supercharged"
      : "Strategic Messaging, Accelerated";
  }

  let subheadline = "";
  if (customPrompt) {
    const promptLower = customPrompt.toLowerCase();
    if (promptLower.includes('launch')) {
      subheadline = `${audience} use MessageStack to develop launch positioning in 2-4 weeks with the same strategic rigor traditional consulting delivers in 3-6 months.`;
    } else if (promptLower.includes('cost')) {
      subheadline = `Achieve enterprise-grade strategic messaging for 60-80% less than traditional consulting. Same quality. Better speed. MessageStack for ${audience}.`;
    } else if (promptLower.includes('speed')) {
      subheadline = `MessageStack brings together research, analytics, strategy, and AI-powered copy generation in one platform. Complete messaging development in 2-4 weeks.`;
    } else {
      subheadline = `${customPrompt} MessageStack is the intelligent platform that makes it possible for ${audience}.`;
    }
  } else {
    subheadline = `MessageStack is the intelligent platform for ${audience} who need to develop strategic positioning and messaging quickly without sacrificing quality.`;
  }

  const benefits = keyMessages.length > 0
    ? keyMessages.map((m: string, i: number) => {
        const [title, description] = m.includes(' - ') ? m.split(' - ') : [m, ''];
        return `### ${title}\n${description || m}`;
      }).join('\n\n')
    : `### Speed to Market\n2-4 weeks vs 3-6 months traditional timeline\n\n### Cost Efficiency\n60-80% reduction vs consulting fees\n\n### Strategic Rigor\nAI-powered analysis + proven frameworks\n\n### Complete Workflow\nResearch to final copy, one platform`;

  let evidenceSection = "";
  if (targetWordCount > 300) {
    evidenceSection = `\n\n## Trusted by ${audience}\n\nFortune 500 companies and growth-stage startups use MessageStack to accelerate their messaging development:\n\n- **75% faster** messaging development cycles\n- **60-80% cost reduction** vs traditional consulting\n- **87% improvement** in message-market fit scores\n- **15+ hours saved** per week on content creation\n\nThis isn't about cutting corners. It's about combining the strategic rigor of top consulting firms with AI-powered efficiency.`;
  }

  const cta = tone === "Bold"
    ? "## Stop Settling for Slow\n\nDon't let traditional timelines hold you back. Join the teams already shipping strategic messaging 75% faster."
    : tone === "Persuasive"
    ? "## Ready to Transform Your Messaging?\n\nSee how ${audience} are accelerating their positioning and messaging development with MessageStack."
    : "## Get Started Today\n\nDiscover how MessageStack can accelerate your strategic messaging development.";

  return `# ${headline}\n\n${subheadline}\n\n## Why ${audience} Choose MessageStack\n\n${benefits}${evidenceSection}\n\n${cta}`;
};

// Blog copy generation
export const generateBlogCopy = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, targetWordCount, corePillars } = params;

  let title = "";
  let lede = "";

  if (customPrompt) {
    const promptLower = customPrompt.toLowerCase();

    if (promptLower.includes('launch')) {
      title = `How ${audience} Launch Products with Strategic Positioning in 2-4 Weeks`;
      lede = `Product launches demand strategic positioning. But the traditional approach—hiring consultants, waiting 3-6 months, paying $50K-$150K—doesn't align with modern market speed. Here's how forward-thinking ${audience.toLowerCase()} are changing the equation.`;
    } else if (promptLower.includes('cost')) {
      title = `The Real Cost of Strategic Messaging (And How ${audience} Are Cutting It by 60-80%)`;
      lede = `Strategic messaging is expensive. Agency projects range from $50K to $150K+. Consulting firms charge even more. For ${audience.toLowerCase()}, these costs create real constraints. But what if enterprise-grade positioning didn't require enterprise budgets?`;
    } else if (promptLower.includes('speed')) {
      title = `From Months to Weeks: How ${audience} Are Accelerating Strategic Messaging`;
      lede = `Three to six months. That's how long strategic messaging traditionally takes. For ${audience.toLowerCase()}, that timeline is increasingly untenable. Market windows close. Launches get delayed. Competitors move faster. The question isn't whether to accelerate—it's how.`;
    } else if (promptLower.includes('ai')) {
      title = `AI-Powered Strategic Messaging: A Guide for ${audience}`;
      lede = `Artificial intelligence is transforming how teams develop strategic positioning and messaging. Not by replacing strategic thinking—by augmenting it. ${audience} are discovering they can maintain rigorous methodology while dramatically accelerating execution.`;
    } else {
      title = customPrompt.length > 60 ? `How ${audience} Are Transforming Strategic Messaging` : customPrompt;
      lede = `${customPrompt} This is the challenge ${audience.toLowerCase()} face daily. The solution isn't simple, but it's increasingly clear.`;
    }
  } else {
    title = tone === "Educational"
      ? `How ${audience} Can Launch Strategic Messaging in Weeks, Not Months`
      : tone === "Bold"
      ? `Why Traditional Messaging Development is Dead (And What ${audience} Are Doing Instead)`
      : `The New Playbook for Strategic Messaging: Insights for ${audience}`;

    lede = `The messaging landscape has fundamentally changed. ${audience} today face pressures their predecessors didn't: compressed timelines, budget constraints, demand for both strategic rigor and operational speed. Traditional consulting models haven't adapted. Here's what's replacing them.`;
  }

  const intro = targetWordCount > 400
    ? `## The Traditional Approach is Broken\n\nFor decades, strategic messaging followed a predictable pattern:\n\n1. Hire an expensive consultant or agency\n2. Wait 3-6 months for deliverables\n3. Receive static documents that are outdated before implementation\n4. Struggle to maintain consistency across channels and teams\n\nThis worked when markets moved slowly. Today, for ${audience.toLowerCase()}, it's untenable.`
    : `## The Problem\n\nTraditional messaging development takes 3-6 months and costs $50K-$150K+. ${audience} need faster, more affordable solutions that don't sacrifice strategic quality.`;

  const bodyContent = keyMessages.length > 0
    ? `## What ${audience} Need\n\n${keyMessages.map((m: string, i: number) => `**${i + 1}. ${m}**\n\nThis isn't a nice-to-have. It's table stakes for competing effectively in modern markets.`).join('\n\n')}`
    : `## A Better Approach\n\nMessageStack combines AI-powered efficiency with rigorous strategic methodology:\n\n**Speed**: Complete messaging in 2-4 weeks, not months\n**Cost**: 60-80% reduction vs traditional consulting\n**Quality**: Strategic frameworks used by top consultancies\n**Integration**: Research, analytics, strategy, and copy generation in one platform`;

  let evidenceSection = "";
  if (targetWordCount > 350) {
    evidenceSection = `\n\n## Real Results from Real Teams\n\n${audience} using MessageStack report:\n\n- **75% faster** messaging development cycles\n- **60-80% cost reduction** compared to traditional consulting  \n- **87% improvement** in message-market fit\n- **40%+ increase** in sales narrative resonance\n\nThese aren't marginal improvements. They're step-changes in capability.\n\nThe platform scales from single product launches to enterprise-wide messaging transformation. Fortune 500 companies use it alongside growth-stage startups. The common thread: the need for strategic speed without sacrificing quality.`;
  }

  let howItWorksSection = "";
  if (targetWordCount > 500) {
    howItWorksSection = `\n\n## How It Works\n\nMessageStack integrates the complete positioning and messaging workflow:\n\n**1. Multi-Stakeholder Research**: Collect insights from customers, prospects, and internal teams through intelligent surveys. No scheduling headaches, no delayed responses.\n\n**2. AI-Powered Analytics**: Pattern recognition and insight generation that would take humans weeks to complete manually. Strategic recommendations based on evidence, not assumptions.\n\n**3. Framework Development**: Build message frameworks using proven methodologies—value-led positioning, competitive frameworks, GTM launch structures. Visual, collaborative, and fully editable.\n\n**4. Copy Generation**: Transform strategic frameworks into channel-optimized copy. Email, social, website, blog, ads—all aligned to your core messaging.\n\nEvery step integrated. Every insight preserved. Complete visibility from research through execution.`;
  }

  const conclusion = tone === "Persuasive"
    ? `\n\n## The Choice is Clear\n\nContinue with traditional timelines and costs, or adopt a better approach. ${audience} are already making this transition. The question is when you'll join them.`
    : tone === "Bold"
    ? `\n\n## The Old Way is Over\n\nTraditional messaging development had its time. That time has passed. Smart ${audience.toLowerCase()} are moving on. You should too.`
    : `\n\n## Moving Forward\n\nStrategic messaging doesn't have to take months or cost six figures. For ${audience}, there's now a better way—one that combines rigorous methodology with modern efficiency.`;

  return `# ${title}\n\n${lede}\n\n${intro}\n\n${bodyContent}${evidenceSection}${howItWorksSection}${conclusion}`;
};

// Ad copy generation
export const generateAdCopy = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, corePillars } = params;

  let headline = "";
  let body = "";

  if (customPrompt) {
    const promptLower = customPrompt.toLowerCase();

    if (promptLower.includes('launch')) {
      headline = tone === "Bold"
        ? `${audience}: Launch in Weeks, Not Months`
        : `Launch Positioning 75% Faster`;
      body = keyMessages[0] || "Strategic positioning in 2-4 weeks. MessageStack for product launches.";
    } else if (promptLower.includes('cost')) {
      headline = `Cut Messaging Costs by 60-80%`;
      body = `${audience} get enterprise-grade strategic messaging without enterprise budgets. ${keyMessages[0] || 'Same rigor. Better price.'}`;
    } else if (promptLower.includes('speed')) {
      headline = tone === "Enthusiastic"
        ? `Messaging That Moves at Your Speed 🚀`
        : `2-4 Weeks. Not 3-6 Months.`;
      body = `${audience} need messaging that keeps pace with business. ${keyMessages[0] || 'Strategic rigor + AI speed = MessageStack'}`;
    } else {
      headline = `${audience}: Transform Your Messaging`;
      body = customPrompt.substring(0, 80) + (customPrompt.length > 80 ? '...' : '');
    }
  } else {
    headline = tone === "Bold"
      ? `${audience}: Stop Waiting Months for Messaging`
      : tone === "Enthusiastic"
      ? `Strategic Messaging Just Got 10x Faster 🚀`
      : `Strategic Messaging in Weeks, Not Months`;

    body = keyMessages[0] || "MessageStack: AI-powered platform for strategic positioning. 2-4 weeks vs 3-6 months.";
  }

  const cta = tone === "Bold"
    ? "→ Break Free from Slow Timelines | Book Demo"
    : tone === "Persuasive"
    ? "→ Don't Get Left Behind | Start Free Trial"
    : "→ See How It Works | Book Demo";

  return `${headline}\n\n${body}\n\n${keyMessages[1] || 'Trusted by Fortune 500 companies and growth-stage startups.'}\n\n${cta}`;
};

// Press release generation
export const generatePressRelease = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, targetWordCount, corePillars } = params;

  const today = new Date();
  const formattedDate = today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  let headline = "";
  let subhead = "";
  let leadParagraph = "";

  if (customPrompt) {
    const promptLower = customPrompt.toLowerCase();

    if (promptLower.includes('launch') || promptLower.includes('announce')) {
      headline = `MessageStack Launches AI-Powered Strategic Messaging Platform for ${audience}`;
      subhead = `Revolutionary platform reduces messaging development time by 75% while maintaining enterprise-grade strategic rigor`;
      leadParagraph = `[CITY, STATE] – MessageStack today announced the launch of its intelligent platform that transforms how organizations develop strategic positioning and messaging. Designed specifically for ${audience.toLowerCase()}, the platform integrates the complete workflow—from multi-stakeholder research to AI-powered copy generation—reducing typical 3-6 month timelines to just 2-4 weeks.`;
    } else if (promptLower.includes('funding') || promptLower.includes('investment')) {
      headline = `MessageStack Secures Funding to Accelerate Strategic Messaging Innovation`;
      subhead = `Investment enables expansion of AI-powered platform serving ${audience}`;
      leadParagraph = `[CITY, STATE] – MessageStack today announced it has secured funding to accelerate development of its strategic messaging platform. The investment will enable the company to expand capabilities that help ${audience.toLowerCase()} develop positioning and messaging in weeks instead of months, at a fraction of traditional consulting costs.`;
    } else if (promptLower.includes('partnership') || promptLower.includes('integration')) {
      headline = `MessageStack Announces Strategic Partnership to Enhance ${audience} Capabilities`;
      subhead = `Integration brings AI-powered messaging to broader market`;
      leadParagraph = `[CITY, STATE] – MessageStack today announced a strategic partnership that extends its AI-powered messaging platform to ${audience.toLowerCase()}. The collaboration addresses growing demand for faster, more affordable strategic messaging development.`;
    } else {
      headline = `MessageStack Transforms Strategic Messaging for ${audience}`;
      subhead = `AI-powered platform delivers enterprise-grade positioning in weeks, not months`;
      leadParagraph = `[CITY, STATE] – MessageStack today announced significant advancements in how ${audience.toLowerCase()} develop strategic positioning and messaging. ${customPrompt}`;
    }
  } else {
    headline = `MessageStack Launches AI-Powered Platform to Transform Strategic Messaging for ${audience}`;
    subhead = `Revolutionary platform reduces messaging development time by 75% while maintaining strategic rigor`;
    leadParagraph = `[CITY, STATE] – MessageStack today announced the launch of its intelligent platform that transforms how organizations develop strategic positioning and messaging. ${tone === "Bold" ? "The platform directly challenges traditional consulting models" : "The platform addresses growing demand for faster, more affordable strategic messaging"} by combining AI-powered automation with rigorous strategic methodology.`;
  }

  const capabilitiesParagraph = keyMessages.length > 0
    ? `Key capabilities include:\n\n${keyMessages.map((m: string) => `• ${m}`).join('\n')}`
    : `Key capabilities include:\n\n• Complete messaging development in 2-4 weeks vs 3-6 months\n• 60-80% cost reduction compared to traditional consulting\n• Evidence-based positioning driven by systematic multi-stakeholder research\n• AI-powered content generation from strategic frameworks\n• Integrated workflow from research through final copy`;

  const quoteParagraph = tone === "Authoritative"
    ? `"Traditional messaging development timelines are no longer viable in today's fast-paced market," said [Spokesperson Name], [Title] at MessageStack. "Our platform delivers the strategic rigor of top-tier consulting with the speed and efficiency that modern teams demand. ${audience} can now achieve in weeks what previously took months."`
    : tone === "Bold"
    ? `"We built MessageStack to solve a problem we experienced firsthand: the traditional approach to strategic messaging is broken," said [Spokesperson Name], [Title] at MessageStack. "Three to six months. $50K-$150K+. Fragmented tools and vendors. That model doesn't work anymore. We're replacing it."`
    : `"We built MessageStack to solve a problem we experienced firsthand," said [Spokesperson Name], [Title] at MessageStack. "Teams need strategic messaging that's both fast and rigorous. Our platform delivers both by combining proven strategic frameworks with AI-powered efficiency."`;

  let adoptionParagraph = "";
  if (targetWordCount > 350) {
    adoptionParagraph = `\n\nEarly adopters report significant improvements in time-to-market, cost efficiency, and messaging effectiveness. ${audience} using the platform have achieved 75% faster messaging development cycles and 60-80% cost reduction compared to traditional consulting approaches, while maintaining or exceeding quality standards.\n\nThe platform addresses a growing market need. As product cycles accelerate and budgets tighten, organizations require strategic positioning that moves at the speed of business without sacrificing quality or rigor.`;
  }

  const boilerplate = `\n\n## About MessageStack\n\nMessageStack is an AI-powered platform that transforms strategic positioning and messaging development. By combining rigorous strategic methodology with artificial intelligence, MessageStack enables teams to develop enterprise-grade messaging in weeks instead of months, at a fraction of traditional consulting costs. The platform integrates the complete workflow from multi-stakeholder research through AI-powered copy generation, serving Fortune 500 companies and growth-stage startups.`;

  const contact = `\n\nFor more information, visit messagestack.ai or contact:\n\n[Contact Name]\n[Email]\n[Phone]`;

  return `FOR IMMEDIATE RELEASE\n\n${formattedDate}\n\n# ${headline}\n\n## ${subhead}\n\n${leadParagraph}\n\nDesigned specifically for ${audience.toLowerCase()}, MessageStack integrates the complete positioning and messaging workflow—from multi-stakeholder research to AI-powered copy generation—in a single platform.\n\n${capabilitiesParagraph}\n\n${quoteParagraph}${adoptionParagraph}${boilerplate}${contact}\n\n###`;
};

// Video script generation
export const generateVideoScript = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, targetWordCount, corePillars } = params;

  let scriptTitle = "";
  let duration = "";
  let hook = "";

  if (customPrompt) {
    const promptLower = customPrompt.toLowerCase();

    if (promptLower.includes('launch')) {
      scriptTitle = "Launch Positioning in Weeks, Not Months";
      hook = tone === "Enthusiastic"
        ? "NARRATOR (energetic): Ready to launch faster than you ever thought possible?"
        : "NARRATOR: Product launches demand strategic positioning. But three to six months? That's too slow.";
    } else if (promptLower.includes('cost')) {
      scriptTitle = "Enterprise Messaging Without Enterprise Costs";
      hook = "NARRATOR: What if I told you enterprise-grade strategic messaging doesn't require enterprise budgets?";
    } else if (promptLower.includes('speed')) {
      scriptTitle = "Strategic Messaging at the Speed of Business";
      hook = "NARRATOR: Weeks, not months. Strategic rigor, not shortcuts. Is it possible?";
    } else {
      scriptTitle = "MessageStack - Transform Your Messaging";
      hook = `NARRATOR: ${customPrompt}`;
    }
  } else {
    scriptTitle = "MessageStack - Strategic Messaging Accelerated";
    hook = tone === "Enthusiastic"
      ? "NARRATOR (energetic): Tired of waiting months for strategic messaging? We have great news."
      : "NARRATOR: Strategic messaging shouldn't take months to develop.";
  }

  duration = targetWordCount < 150 ? "30 seconds" : targetWordCount < 250 ? "60 seconds" : "90-120 seconds";

  const problem = `[VISUAL: Problem illustration - calendar pages flying, dollar signs, frustrated teams]\n\nNARRATOR: ${audience} face a common challenge. Traditional messaging development takes three to six months. Costs range from fifty to one hundred fifty thousand dollars. And the process fragments across multiple vendors and tools.`;

  const solution = customPrompt
    ? `[VISUAL: Platform interface - clean, modern, integrated]\n\nNARRATOR: MessageStack changes that. ${customPrompt.toLowerCase().includes('launch') ? 'One platform for complete launch positioning. Research to final copy. Two to four weeks.' : customPrompt.toLowerCase().includes('cost') ? 'Enterprise-grade strategic messaging. Sixty to eighty percent lower cost. Same quality.' : 'One intelligent platform. Complete messaging workflow. Dramatically faster.'}`
    : `[VISUAL: Platform demo - smooth workflow from research to copy]\n\nNARRATOR: MessageStack brings together research, analytics, strategy, and AI-powered copy generation. Everything ${audience.toLowerCase()} need. One platform.`;

  const benefits = keyMessages.length > 0
    ? keyMessages.slice(0, 3).map((m: string, i: number) => `[VISUAL: Benefit ${i + 1} on screen with supporting visual]\n\nNARRATOR: ${m}.`).join('\n\n')
    : `[VISUAL: Key benefits appear sequentially]\n\nNARRATOR: Two to four weeks versus three to six months.\n\n[VISUAL: Next benefit]\n\nNARRATOR: Sixty to eighty percent cost reduction.\n\n[VISUAL: Final benefit]\n\nNARRATOR: Strategic rigor plus AI speed.`;

  const proof = targetWordCount > 200
    ? `\n\n[VISUAL: Customer logos or testimonial quote]\n\nNARRATOR: Fortune 500 companies and growth-stage startups trust MessageStack. Seventy-five percent faster messaging development. Eighty-seven percent improvement in message-market fit. Real results from real teams.`
    : "";

  const closing = tone === "Bold"
    ? `\n\n[VISUAL: Bold CTA screen]\n\nNARRATOR: Stop settling for slow. Break free from traditional timelines.`
    : tone === "Persuasive"
    ? `\n\n[VISUAL: Persuasive CTA]\n\nNARRATOR: Join the teams already shipping strategic messaging seventy-five percent faster. Don't get left behind.`
    : `\n\n[VISUAL: Professional CTA]\n\nNARRATOR: Strategic messaging. Accelerated.`;

  const cta = `\n\n[VISUAL: Final screen with logo and URL]\n\nNARRATOR: MessageStack. Learn more at messagestack dot ai.\n\n[END]`;

  const productionNotes = tone === "Enthusiastic"
    ? `\n\n---\n\nProduction Notes:\n- Upbeat, modern music throughout\n- Quick cuts, dynamic transitions  \n- Energetic voiceover, confident delivery\n- Show platform UI in action\n- Include specific metrics and proof points on screen`
    : tone === "Professional"
    ? `\n\n---\n\nProduction Notes:\n- Sophisticated, minimal background music\n- Clean cuts, professional pacing\n- Clear, authoritative narration\n- Platform demos with real data\n- Emphasize trust signals and credibility`
    : `\n\n---\n\nProduction Notes:\n- Contemporary instrumental track\n- Smooth transitions\n- Professional voiceover\n- Platform UI demonstrations\n- Visual reinforcement of key messages`;

  return `VIDEO SCRIPT: ${scriptTitle}\nDuration: ${duration}\nTone: ${tone}\n\n---\n\n[VISUAL: Opening shot - brand animation]\n\n${hook}\n\n${problem}\n\n${solution}\n\n${benefits}${proof}${closing}${cta}${productionNotes}`;
};

// Generic fallback
export const generateGenericCopy = (params: any) => {
  const { tone, audience, keyMessages, customPrompt, corePillars } = params;

  const opening = customPrompt
    ? `${customPrompt}\n\nThat's the challenge ${audience} face. MessageStack solves it.`
    : `Strategic messaging for ${audience} shouldn't take months or cost six figures.`;

  const body = keyMessages.length > 0
    ? `\n\n${keyMessages.join('\n\n')}`
    : `\n\nMessageStack combines strategic rigor with AI-powered speed:\n\n• Complete messaging in 2-4 weeks\n• 60-80% cost reduction vs consulting\n• Enterprise-grade quality at scale`;

  const closing = tone === "Persuasive"
    ? "\n\nReady to transform your messaging process? Don't let traditional timelines hold you back."
    : "\n\nDiscover how MessageStack can accelerate your strategic messaging development.";

  return `${opening}${body}${closing}`;
};

// Copy Quality Scoring Functions

// Calculate Flesch Reading Ease Score
export const calculateReadability = (text: string): { score: number; grade: string; label: string } => {
  // Remove special characters and normalize
  const cleanText = text.replace(/[^\w\s.!?]/g, '').trim();

  // Count sentences (approximate)
  const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 0).length;

  // Count words
  const words = cleanText.split(/\s+/).filter(w => w.length > 0).length;

  // Count syllables (approximate)
  const syllables = cleanText.toLowerCase()
    .split(/\s+/)
    .reduce((count, word) => {
      const syllableCount = word
        .replace(/(?:[^laeiouy]|ed|[^laeiouy]e)$/, '')
        .replace(/^y/, '')
        .match(/[aeiouy]{1,2}/g)?.length || 1;
      return count + syllableCount;
    }, 0);

  // Prevent division by zero
  if (sentences === 0 || words === 0) {
    return { score: 60, grade: "10-12", label: "Moderate" };
  }

  // Flesch Reading Ease formula: 206.835 - 1.015(words/sentences) - 84.6(syllables/words)
  const avgWordsPerSentence = words / sentences;
  const avgSyllablesPerWord = syllables / words;
  const fleschScore = Math.round(206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord));

  // Determine grade level and label
  let grade = "";
  let label = "";

  if (fleschScore >= 90) {
    grade = "5";
    label = "Very Easy";
  } else if (fleschScore >= 80) {
    grade = "6";
    label = "Easy";
  } else if (fleschScore >= 70) {
    grade = "7";
    label = "Fairly Easy";
  } else if (fleschScore >= 60) {
    grade = "8-9";
    label = "Standard";
  } else if (fleschScore >= 50) {
    grade = "10-12";
    label = "Moderate";
  } else if (fleschScore >= 30) {
    grade = "College";
    label = "Difficult";
  } else {
    grade = "Graduate";
    label = "Very Difficult";
  }

  return {
    score: Math.max(0, Math.min(100, fleschScore)),
    grade,
    label
  };
};

// Calculate engagement prediction based on channel and content
export const calculateEngagement = (text: string, channel: string, tone: string): { score: number; estimatedOpen?: number; estimatedClick?: number } => {
  let score = 70; // baseline
  const lowerText = text.toLowerCase();

  // Analyze subject line for email
  if (channel === "email") {
    const subjectMatch = text.match(/Subject:(.+)/);
    if (subjectMatch) {
      const subject = subjectMatch[1].trim();
      const subjectLength = subject.length;

      // Optimal subject line length: 40-60 characters
      if (subjectLength >= 40 && subjectLength <= 60) {
        score += 10;
      } else if (subjectLength < 30 || subjectLength > 70) {
        score -= 10;
      }

      // Check for power words
      const powerWords = ['transform', 'proven', 'accelerate', 'exclusive', 'limited', 'new', 'discover', 'secret', 'powerful'];
      const hasPowerWords = powerWords.some(word => subject.toLowerCase().includes(word));
      if (hasPowerWords) score += 5;

      // Check for personalization indicators
      if (subject.includes('you') || subject.includes('your')) score += 5;

      // Check for numbers/stats
      if (/\d+/.test(subject)) score += 5;
    }

    // Estimated open rate based on score
    const estimatedOpen = Math.min(45, Math.max(15, 20 + (score - 70) * 0.3));

    // Estimated click rate (typically 2-5% of opens)
    const estimatedClick = estimatedOpen * 0.15;

    return {
      score: Math.max(0, Math.min(100, score)),
      estimatedOpen: Math.round(estimatedOpen * 10) / 10,
      estimatedClick: Math.round(estimatedClick * 10) / 10
    };
  }

  // Social media engagement factors
  if (channel.includes("social")) {
    // Check for hashtags
    const hashtagCount = (text.match(/#/g) || []).length;
    if (hashtagCount >= 2 && hashtagCount <= 5) {
      score += 10;
    } else if (hashtagCount > 5) {
      score -= 5;
    }

    // Check for emojis (moderate use)
    const emojiCount = (text.match(/[\u{1F300}-\u{1F9FF}]/gu) || []).length;
    if (emojiCount >= 1 && emojiCount <= 3) {
      score += 5;
    }

    // Check for questions (engagement driver)
    if (text.includes('?')) score += 5;

    // Check for urgency/FOMO
    const urgencyWords = ['now', 'today', 'limited', 'don\'t miss', 'last chance'];
    if (urgencyWords.some(word => lowerText.includes(word))) score += 5;
  }

  // Check for clear call-to-action
  const ctaWords = ['learn more', 'book', 'demo', 'get started', 'try', 'contact', 'download', 'explore', 'discover', 'join'];
  const hasCTA = ctaWords.some(word => lowerText.includes(word));
  if (hasCTA) score += 10;

  // Tone alignment
  if (tone === "Enthusiastic" && (lowerText.includes('!') || lowerText.includes('🚀'))) {
    score += 5;
  }

  return {
    score: Math.max(0, Math.min(100, score)),
  };
};

// Analyze copy structure
export const analyzeStructure = (text: string, channel: string): { score: number; hasHook: boolean; hasValue: boolean; hasCTA: boolean } => {
  const lowerText = text.toLowerCase();
  let score = 0;

  // Check for hook (attention-grabbing opening)
  const hasHook = text.split('\n')[0].length > 0 && (
    text.split('\n')[0].includes('?') ||
    text.split('\n')[0].length < 100 ||
    lowerText.includes('imagine') ||
    lowerText.includes('what if') ||
    lowerText.includes('discover')
  );
  if (hasHook) score += 30;

  // Check for value proposition
  const valueWords = ['save', 'reduce', 'improve', 'increase', 'faster', 'better', 'proven', 'results', 'roi', 'benefit'];
  const hasValue = valueWords.some(word => lowerText.includes(word));
  if (hasValue) score += 40;

  // Check for clear CTA
  const ctaWords = ['learn more', 'book', 'demo', 'get started', 'try', 'contact', 'download', 'visit', 'explore', 'discover', 'join', 'sign up'];
  const hasCTA = ctaWords.some(word => lowerText.includes(word));
  if (hasCTA) score += 30;

  return {
    score: Math.max(0, Math.min(100, score)),
    hasHook,
    hasValue,
    hasCTA
  };
};

// Analyze tone consistency
export const analyzeTone = (text: string, expectedTone: string): { score: number; consistency: number } => {
  const lowerText = text.toLowerCase();
  let score = 70; // baseline
  let consistency = 70;

  // Define tone indicators
  const toneIndicators: { [key: string]: { positive: string[]; negative: string[] } } = {
    Professional: {
      positive: ['we', 'our', 'platform', 'solution', 'organization', 'strategic', 'enterprise'],
      negative: ['!', '🚀', 'awesome', 'amazing', 'crush', 'killer']
    },
    Conversational: {
      positive: ['you', 'your', 'hey', 'let\'s', 'we\'re', 'i\'m'],
      negative: ['pursuant', 'henceforth', 'notwithstanding', 'aforementioned']
    },
    Enthusiastic: {
      positive: ['!', '🚀', 'excited', 'amazing', 'incredible', 'transform'],
      negative: ['however', 'nevertheless', 'consequently']
    },
    Bold: {
      positive: ['stop', 'break', 'don\'t', 'never', 'old way', 'outdated'],
      negative: ['perhaps', 'might', 'possibly', 'consider']
    },
    Persuasive: {
      positive: ['imagine', 'what if', 'don\'t miss', 'join', 'proven', 'guaranteed'],
      negative: ['maybe', 'possibly', 'might']
    },
    Empathetic: {
      positive: ['understand', 'we know', 'you\'re not alone', 'help', 'support'],
      negative: ['must', 'should', 'need to']
    },
    Educational: {
      positive: ['learn', 'discover', 'understand', 'how', 'guide', 'insight'],
      negative: ['buy now', 'limited time', 'act fast']
    },
    Authoritative: {
      positive: ['research', 'data', 'proven', 'evidence', 'study', 'analysis'],
      negative: ['i think', 'maybe', 'probably']
    }
  };

  const indicators = toneIndicators[expectedTone];
  if (indicators) {
    // Check for positive indicators
    const positiveCount = indicators.positive.filter(word => lowerText.includes(word)).length;
    consistency += positiveCount * 5;

    // Check for negative indicators
    const negativeCount = indicators.negative.filter(word => lowerText.includes(word)).length;
    consistency -= negativeCount * 10;

    score = consistency;
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    consistency: Math.max(0, Math.min(100, consistency))
  };
};

// Generate recommendations based on scores
export const generateRecommendations = (
  readability: { score: number; label: string },
  engagement: { score: number },
  structure: { hasHook: boolean; hasValue: boolean; hasCTA: boolean },
  tone: { consistency: number },
  channel: string
): string[] => {
  const recommendations: string[] = [];

  // Readability recommendations
  if (readability.score < 50) {
    recommendations.push("Consider simplifying language - shorter sentences and common words improve readability");
  } else if (readability.score > 80 && (channel === "email" || channel === "blog")) {
    recommendations.push("Content may be too simple for professional audience - add more depth where appropriate");
  }

  // Engagement recommendations
  if (engagement.score < 60) {
    if (channel === "email") {
      recommendations.push("Strengthen subject line with numbers, power words, or personalization");
    } else if (channel.includes("social")) {
      recommendations.push("Add 2-3 relevant hashtags and consider using an emoji to increase engagement");
    }
  }

  // Structure recommendations
  if (!structure.hasHook) {
    recommendations.push("Add a compelling hook in the opening to grab attention immediately");
  }
  if (!structure.hasValue) {
    recommendations.push("Clarify the value proposition - what specific benefit does the reader get?");
  }
  if (!structure.hasCTA) {
    recommendations.push("Include a clear call-to-action to guide readers on next steps");
  }

  // Tone recommendations
  if (tone.consistency < 60) {
    recommendations.push("Review copy for tone consistency - some phrases may not align with intended voice");
  }

  // Channel-specific recommendations
  if (channel === "email") {
    const wordCount = readability.score; // Approximation
    if (wordCount > 200) {
      recommendations.push("Email may be too long - consider breaking into multiple emails or shortening");
    }
  }

  if (recommendations.length === 0) {
    recommendations.push("Great work! This copy meets quality standards across all metrics");
  }

  return recommendations;
};

// Main quality scoring function
export const calculateCopyQuality = (text: string, channel: string, tone: string): CopyQualityScore => {
  const readability = calculateReadability(text);
  const engagement = calculateEngagement(text, channel, tone);
  const structure = analyzeStructure(text, channel);
  const toneAnalysis = analyzeTone(text, tone);

  // Calculate overall score (weighted average)
  const overall = Math.round(
    (readability.score * 0.25) +
    (engagement.score * 0.3) +
    (structure.score * 0.25) +
    (toneAnalysis.score * 0.2)
  );

  const recommendations = generateRecommendations(
    readability,
    engagement,
    structure,
    toneAnalysis,
    channel
  );

  return {
    overall,
    readability,
    engagement,
    structure,
    tone: toneAnalysis,
    recommendations
  };
};
