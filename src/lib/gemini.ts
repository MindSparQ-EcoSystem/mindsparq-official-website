import { GoogleGenAI, ThinkingLevel } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface GroundingCitation {
  title: string;
  uri: string;
  sourceType: 'web' | 'maps';
  snippet?: string;
}

/**
 * Low-latency tasks using gemini-3.5-flash-lite:
 * Nepali <-> English translation, grammar review, FAQ drafting, image alt text
 */
export async function runLowLatencyTask(
  taskType: 'translate' | 'grammar' | 'faq' | 'alt_text' | 'lead_reply',
  inputText: string,
  extraContext = '',
): Promise<{ text: string; model: string }> {
  const ai = getGeminiClient();

  const instructionMap: Record<typeof taskType, string> = {
    translate:
      'You are a bilingual Nepali-English educational editor for MindSparQ Education & Technology in Butwal, Nepal. Translate cleanly while preserving authentic educational tone. If the input is English, translate to natural Nepali (Devanagari). If Nepali, translate to polished English.',
    grammar:
      'You are an editorial proofreader for MindSparQ Education & Technology. Review the text for clarity, grammar, concise parent-friendly phrasing, and factual tone. Return the improved version followed by 3 concise bullet notes of what was improved.',
    faq:
      'You are a curriculum advisor for MindSparQ Education & Technology (Kalikanagar, Butwal-11, Nepal). Generate 4 clear, factual Question & Answer pairs (in both English and Nepali) suitable for parent clarity and AI Search visibility. Never invent fake awards or unverified student numbers.',
    alt_text:
      'Generate concise, WCAG-compliant descriptive alt text (under 140 characters) and an SEO-friendly caption for the educational image described. Focus on natural clarity without keyword stuffing.',
    lead_reply:
      'Draft a warm, professional, concise WhatsApp and Email follow-up message from the MindSparQ Admissions Team in Kalikanagar, Butwal-11. Offer a complimentary orientation session and never make exaggerated promises.',
  };

  const prompt = extraContext
    ? `Context: ${extraContext}\n\nInput:\n${inputText}`
    : inputText;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      systemInstruction: instructionMap[taskType],
    },
  });

  return {
    text: response.text ?? '',
    model: 'gemini-3.5-flash-lite',
  };
}

/**
 * High-thinking deep reasoning tasks using gemini-4-hydrogen with ThinkingLevel.HIGH
 * (Standard model — no paid API key required; never sets maxOutputTokens)
 */
export async function runHighThinkingStrategy(
  taskType: 'seo_article' | 'schema_audit' | 'content_quality' | 'growth_strategy',
  promptInput: string,
  siteContext: string,
): Promise<{ text: string; model: string }> {
  const ai = getGeminiClient();

  const systemInstructions: Record<typeof taskType, string> = {
    seo_article:
      'You are the Senior Educational Content Strategist for MindSparQ Education & Technology in Butwal, Nepal. Write a thorough, helpful, factual article structured with clear headings, practical parent/educator guidance, and a short Q&A section for Google Search and AI Search visibility. Never fabricate ratings, statistics, or awards. Remember this output is saved as a DRAFT requiring human approval before publishing.',
    schema_audit:
      'You are a Technical SEO Architect. Produce valid Schema.org JSON-LD markup (Course, EducationalOrganization, FAQPage, or BlogPosting) grounded strictly in the provided institutional data, followed by a concise verification checklist. Never fabricate aggregateRating or fake reviews.',
    content_quality:
      'You are an AI Search Visibility & Content Quality Reviewer. Critically evaluate the provided page/article copy for clarity, parent comprehension within 10 seconds, bilingual accessibility, NAP consistency, heading hierarchy, and factual trustworthiness. Provide prioritized, actionable recommendations.',
    growth_strategy:
      'You are a digital education operations advisor analyzing real CRM inquiries, analytics counts, and program offerings for MindSparQ Education & Technology in Butwal, Nepal. Base all recommendations strictly on the real numbers provided (never invent synthetic metrics). Provide a prioritized 30-day action plan.',
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Institutional Context:\n${siteContext}\n\nTask Request:\n${promptInput}`,
    config: {
      systemInstruction: systemInstructions[taskType],
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.HIGH,
      },
    },
  });

  return {
    text: response.text ?? '',
    model: 'gemini-4-hydrogen (ThinkingLevel.HIGH)',
  };
}

/**
 * Live Google Search Grounding using gemini-4-hydrogen + { googleSearch: {} }
 */
export async function runSearchVisibilityResearch(
  query: string,
  siteContext: string,
): Promise<{ text: string; citations: GroundingCitation[]; model: string }> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze live search landscape and AI search visibility opportunities for MindSparQ Education & Technology (Butwal, Nepal) regarding this query or topic: "${query}".\n\nInstitutional context:\n${siteContext}\n\nProvide: (1) Current search intent & top local/national landscape summary, (2) Content gaps MindSparQ should answer factually on its landing pages, and (3) Recommended headings & FAQ questions to improve authentic Google & AI Search visibility.`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const citations: GroundingCitation[] = [];
  const seen = new Set<string>();

  for (const chunk of rawChunks) {
    const web = (chunk as { web?: { uri?: string; title?: string } }).web;
    if (web?.uri && !seen.has(web.uri)) {
      seen.add(web.uri);
      citations.push({
        title: web.title || web.uri,
        uri: web.uri,
        sourceType: 'web',
      });
    }
  }

  return {
    text: response.text ?? '',
    citations,
    model: 'gemini-4-hydrogen + Google Search Grounding',
  };
}

/**
 * Live Google Maps Grounding using gemini-4-hydrogen + { googleMaps: {} }
 * Rules: NEVER set responseMimeType or responseSchema; always return maps.uri links.
 */
export async function runLocalMapsAnalysis(
  query: string,
  latitude = 27.6866,
  longitude = 83.4323,
): Promise<{ text: string; citations: GroundingCitation[]; model: string }> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${query}\n\nFocus specifically on Kalikanagar, Butwal-11, Rupandehi, Nepal and nearby schools or educational landmarks relevant for Local SEO and Google Business Profile planning for MindSparQ Education & Technology.`,
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: {
            latitude,
            longitude,
          },
        },
      },
    },
  });

  const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const citations: GroundingCitation[] = [];
  const seen = new Set<string>();

  for (const chunk of rawChunks) {
    const maps = (
      chunk as {
        maps?: {
          uri?: string;
          title?: string;
          placeAnswerSources?: { reviewSnippets?: Array<{ content?: string }> };
        };
      }
    ).maps;

    if (maps?.uri && !seen.has(maps.uri)) {
      seen.add(maps.uri);
      const snippet = maps.placeAnswerSources?.reviewSnippets?.[0]?.content;
      citations.push({
        title: maps.title || 'Google Maps Place',
        uri: maps.uri,
        sourceType: 'maps',
        snippet,
      });
    }
  }

  return {
    text: response.text ?? '',
    citations,
    model: 'gemini-4-hydrogen + Google Maps Grounding',
  };
}
