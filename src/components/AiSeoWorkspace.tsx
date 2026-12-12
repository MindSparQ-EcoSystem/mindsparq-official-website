import { useState } from 'react';
import {
  Brain,
  ExternalLink,
  FilePlus2,
  Globe,
  MapPin,
  Search,
  Zap,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import type { SiteConfig } from '../types/platform';

interface Citation {
  title: string;
  uri: string;
  sourceType: 'web' | 'maps';
  snippet?: string;
}

function safeHttpUrl(uri: string): string | null {
  try {
    const parsed = new URL(uri);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

interface AiSeoWorkspaceProps {
  mode: 'seo' | 'ai';
  config: SiteConfig;
  onSavedDraftArticle: () => void;
}

const PRESET_QUERIES = [
  'Best Abacus Classes in Butwal',
  'Robotics Classes in Butwal Nepal',
  'AI Coding for Kids in Nepal',
  'STEM Education & Teacher Training in Rupandehi',
];

export function AiSeoWorkspace({
  mode,
  config,
  onSavedDraftArticle,
}: AiSeoWorkspaceProps) {
  // Search Grounding State
  const [searchQuery, setSearchQuery] = useState(PRESET_QUERIES[0]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<{
    text: string;
    citations: Citation[];
    model: string;
  } | null>(null);

  // Maps Grounding State
  const [mapsQuery, setMapsQuery] = useState(
    'Schools, coaching centers, and educational landmarks near Kalikanagar, Butwal-11 for Local SEO',
  );
  const [mapsLoading, setMapsLoading] = useState(false);
  const [mapsResult, setMapsResult] = useState<{
    text: string;
    citations: Citation[];
    model: string;
  } | null>(null);

  // Low-Latency Studio State (gemini-3.5-flash-lite)
  const [quickTask, setQuickTask] = useState<'translate' | 'grammar' | 'faq' | 'alt_text'>('translate');
  const [quickInput, setQuickInput] = useState(
    'MindSparQ Education & Technology in Kalikanagar, Butwal-11 offers structured Abacus, Vedic Math, AI Coding, and Robotics classes for ages 5 to 18.',
  );
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickResult, setQuickResult] = useState<{ text: string; model: string } | null>(null);

  // High-Thinking Strategy State (gemini-4-hydrogen ThinkingLevel.HIGH)
  const [deepTask, setDeepTask] = useState<
    'seo_article' | 'schema_audit' | 'content_quality' | 'growth_strategy'
  >('seo_article');
  const [deepPrompt, setDeepPrompt] = useState(
    'Draft a helpful parent guide on why combining Abacus mental math with hands-on Robotics prepares Grades 4–9 students in Butwal for strong analytical thinking.',
  );
  const [deepLoading, setDeepLoading] = useState(false);
  const [deepResult, setDeepResult] = useState<{ text: string; model: string } | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runSearchVisibility = async (q?: string) => {
    const targetQuery = q ?? searchQuery;
    if (q) setSearchQuery(q);
    setSearchLoading(true);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/ai/search-visibility', {
        method: 'POST',
        body: JSON.stringify({ query: targetQuery }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Search grounding request failed.');
      setSearchResult(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to run Search Grounding.');
    } finally {
      setSearchLoading(false);
    }
  };

  const runMapsGrounding = async () => {
    setMapsLoading(true);
    setErrorMsg(null);
    try {
      let coords = { latitude: config.latitude, longitude: config.longitude };
      if ('geolocation' in navigator) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 2500 });
          });
          coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        } catch {
          // Default to MindSparQ Kalikanagar, Butwal-11 coordinates
        }
      }

      const res = await authFetch('/api/ai/local-maps', {
        method: 'POST',
        body: JSON.stringify({
          query: mapsQuery,
          latitude: coords.latitude,
          longitude: coords.longitude,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Maps grounding request failed.');
      setMapsResult(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to run Google Maps Grounding.');
    } finally {
      setMapsLoading(false);
    }
  };

  const runQuickStudio = async () => {
    setQuickLoading(true);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/ai/quick', {
        method: 'POST',
        body: JSON.stringify({
          taskType: quickTask,
          inputText: quickInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Instant AI request failed.');
      setQuickResult(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Instant AI request failed.');
    } finally {
      setQuickLoading(false);
    }
  };

  const runDeepThinking = async () => {
    setDeepLoading(true);
    setErrorMsg(null);
    setDraftNotice(null);
    try {
      const res = await authFetch('/api/ai/deep-strategy', {
        method: 'POST',
        body: JSON.stringify({
          taskType: deepTask,
          promptInput: deepPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'High-thinking request failed.');
      setDeepResult(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Deep strategy analysis failed.');
    } finally {
      setDeepLoading(false);
    }
  };

  const saveDeepOutputAsDraft = async () => {
    if (!deepResult?.text) return;
    setSavingDraft(true);
    setDraftNotice(null);
    setErrorMsg(null);
    try {
      const firstLine =
        deepResult.text
          .split('\n')
          .map((l) => l.replace(/^#+\s*/, '').trim())
          .find((l) => l.length > 8) || 'AI Draft Educational Article';
      const title = firstLine.slice(0, 140);
      const excerpt = deepResult.text.replace(/[#*_]/g, '').trim().slice(0, 220);

      const res = await authFetch('/api/admin/articles', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category: 'STEM Education',
          excerpt,
          content: deepResult.text,
          focusKeyword: 'STEM Education in Nepal',
          status: 'pending_review',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save draft.');
      setDraftNotice(
        `Saved as "Pending Review" draft (#${data.article?.id}). Human editor approval is required before publishing.`,
      );
      onSavedDraftArticle();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  if (mode === 'seo') {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
            SEO Command Center &amp; AI Search Visibility
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Verify crawler readiness, inspect your live PostgreSQL-generated sitemap, and run real-time Google Search &amp; Google Maps grounding analysis.
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {/* Technical SEO Verification Row */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">Dynamic XML Sitemap</p>
            <p className="mt-1 font-display text-base font-semibold text-slate-950 dark:text-white">
              Live Cloud SQL Sync
            </p>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Automatically includes published Programs, Courses, and Articles with real last-modified dates.
            </p>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              Inspect /sitemap.xml <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">Crawler Accessibility</p>
            <p className="mt-1 font-display text-base font-semibold text-slate-950 dark:text-white">
              Googlebot · Bingbot · OAI-SearchBot
            </p>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Public pages allowed for Search &amp; AI indexing while `/api/` and `/admin` stay protected.
            </p>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              Inspect /robots.txt <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">Canonical Institutional NAP</p>
            <p className="mt-1 font-display text-base font-semibold text-slate-950 dark:text-white">
              {config.city}, {config.province}
            </p>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              {config.address} · {config.phone}
            </p>
          </div>
        </div>

        {/* Google Search Grounding Panel */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
            <Search className="h-4 w-4" />
            <span>Google Search Grounding · gemini-4-hydrogen</span>
          </div>
          <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-950 dark:text-white">
            Live Search &amp; AI Visibility Analyzer
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Analyze live web results for target Nepal &amp; Butwal education keywords to identify content gaps and parent questions.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {PRESET_QUERIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void runSearchVisibility(q)}
                className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter target keyword or parent question..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="button"
              disabled={searchLoading}
              onClick={() => void runSearchVisibility()}
              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {searchLoading ? 'Searching Live Web...' : 'Analyze Search Visibility'}
            </button>
          </div>

          {searchResult && (
            <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Engine: {searchResult.model}</p>
              <div className="max-w-none whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {searchResult.text}
              </div>

              {searchResult.citations.length > 0 && (
                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Verified Google Search Sources
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {searchResult.citations.map((c, idx) => {
                      const safeUrl = safeHttpUrl(c.uri);
                      if (!safeUrl) return null;
                      return (
                        <li key={idx}>
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:underline dark:text-blue-400"
                          >
                            <Globe className="h-3.5 w-3.5 shrink-0" />
                            <span>{c.title}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Google Maps Grounding Panel */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
            <MapPin className="h-4 w-4" />
            <span>Google Maps Grounding · Local SEO (Butwal-11 &amp; Rupandehi)</span>
          </div>
          <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-950 dark:text-white">
            Local Campus &amp; School Ecosystem Discovery
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Query live Google Maps data around Kalikanagar, Butwal-11 ({config.latitude}, {config.longitude}) to plan local outreach and Google Business Profile positioning.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={mapsQuery}
              onChange={(e) => setMapsQuery(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="button"
              disabled={mapsLoading}
              onClick={() => void runMapsGrounding()}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 whitespace-nowrap cursor-pointer"
            >
              {mapsLoading ? 'Querying Google Maps...' : 'Run Local Maps Audit'}
            </button>
          </div>

          {mapsResult && (
            <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Engine: {mapsResult.model}</p>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {mapsResult.text}
              </div>

              {mapsResult.citations.length > 0 && (
                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Google Maps Places &amp; Links
                  </p>
                  <ul className="mt-2 space-y-2">
                    {mapsResult.citations.map((c, idx) => {
                      const safeUrl = safeHttpUrl(c.uri);
                      if (!safeUrl) return null;
                      return (
                        <li key={idx} className="text-xs">
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-blue-700 hover:underline dark:text-blue-400"
                          >
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span>{c.title}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                          {c.snippet && (
                            <p className="mt-0.5 pl-5 text-slate-500 dark:text-slate-400">{c.snippet}</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  // =========================================================================
  // AI MANAGEMENT CENTER MODE (Low-Latency Studio + High-Thinking Strategy)
  // =========================================================================
  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          AI Management Center
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Human-in-the-loop publishing guard active: AI assists with drafting, translation, and audits, but never publishes or changes website settings without staff approval.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Low-Latency Instant Studio */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
          <Zap className="h-4 w-4" />
          <span>Low-Latency Studio · gemini-3.5-flash-lite</span>
        </div>
        <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-950 dark:text-white">
          Fast Bilingual Translation, Grammar Review, FAQ &amp; Alt-Text
        </h3>

        <div className="mt-4 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
          {(
            [
              { id: 'translate', label: 'Nepali ↔ English' },
              { id: 'grammar', label: 'Grammar & Clarity' },
              { id: 'faq', label: 'Bilingual FAQ Generator' },
              { id: 'alt_text', label: 'Image Alt-Text' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setQuickTask(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                quickTask === tab.id
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <textarea
          rows={4}
          value={quickInput}
          onChange={(e) => setQuickInput(e.target.value)}
          className="mt-4 w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={quickLoading}
            onClick={() => void runQuickStudio()}
            className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {quickLoading ? 'Running Fast AI...' : 'Run Instant Assistant'}
          </button>
        </div>

        {quickResult && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs text-slate-500 dark:text-slate-400">Model: {quickResult.model}</p>
            <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {quickResult.text}
            </div>
          </div>
        )}
      </section>

      {/* High-Thinking Strategic Engine */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
          <Brain className="h-4 w-4" />
          <span>High-Thinking Deep Reasoning · gemini-4-hydrogen (ThinkingLevel.HIGH)</span>
        </div>
        <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-950 dark:text-white">
          SEO Article Drafter, Schema Auditor &amp; Content Quality Reviewer
        </h3>

        <div className="mt-4 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
          {(
            [
              { id: 'seo_article', label: 'SEO Article Draft' },
              { id: 'schema_audit', label: 'Schema JSON-LD Builder' },
              { id: 'content_quality', label: 'Content Quality Audit' },
              { id: 'growth_strategy', label: '30-Day Growth Plan' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDeepTask(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                deepTask === tab.id
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <textarea
          rows={4}
          value={deepPrompt}
          onChange={(e) => setDeepPrompt(e.target.value)}
          className="mt-4 w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Deep reasoning uses extended thinking tokens before producing structured recommendations.
          </p>
          <button
            type="button"
            disabled={deepLoading}
            onClick={() => void runDeepThinking()}
            className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 whitespace-nowrap cursor-pointer"
          >
            {deepLoading ? 'Reasoning Deeply...' : 'Run High-Thinking Analysis'}
          </button>
        </div>

        {draftNotice && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            {draftNotice}
          </div>
        )}

        {deepResult && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Engine: {deepResult.model}
              </span>
              {deepTask === 'seo_article' && (
                <button
                  type="button"
                  disabled={savingDraft}
                  onClick={() => void saveDeepOutputAsDraft()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  {savingDraft ? 'Saving Draft...' : 'Save as Pending Review Draft'}
                </button>
              )}
            </div>
            <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {deepResult.text}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
