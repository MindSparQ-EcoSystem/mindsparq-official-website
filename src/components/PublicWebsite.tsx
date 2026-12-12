import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Globe,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Moon,
  Phone,
  Sun,
} from 'lucide-react';
import { getProgramImage, PLATFORM_IMAGES } from '../lib/assets';
import { InquiryForm } from './InquiryForm';
import type { MainView } from './PublicHeader';
import type {
  ArticleItem,
  CourseItem,
  EventItem,
  FaqItem,
  Language,
  ProgramItem,
  SiteConfig,
  TeamMemberItem,
  TestimonialItem,
} from '../types/platform';

interface PublicWebsiteProps {
  activeView: MainView;
  selectedProgramSlug: string | null;
  selectedArticleSlug: string | null;
  config: SiteConfig;
  programs: ProgramItem[];
  courses: CourseItem[];
  articles: ArticleItem[];
  events: EventItem[];
  team: TeamMemberItem[];
  testimonials: TestimonialItem[];
  faqs: FaqItem[];
  language: Language;
  darkMode: boolean;
  onToggleLanguage: (lang: Language) => void;
  onToggleDarkMode: () => void;
  onSelectProgram: (slug: string | null) => void;
  onSelectArticle: (slug: string | null) => void;
  onOpenCourse: (slug: string) => void;
  onNavigate: (view: MainView) => void;
  onScrollToInquiry: (programSlug?: string) => void;
  inquiryDefaultProgram: string;
}

const PROGRAM_CATEGORIES = [
  'All Programs',
  'Mathematics',
  'AI & Robotics',
  'Skills & Assessment',
  'Educators & Schools',
] as const;

export function PublicWebsite({
  activeView,
  selectedProgramSlug,
  selectedArticleSlug,
  config,
  programs,
  courses,
  articles,
  events,
  team,
  testimonials,
  faqs,
  language,
  darkMode,
  onToggleLanguage,
  onToggleDarkMode,
  onSelectProgram,
  onSelectArticle,
  onOpenCourse,
  onNavigate,
  onScrollToInquiry,
  inquiryDefaultProgram,
}: PublicWebsiteProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All Programs');
  const [openFaqId, setOpenFaqId] = useState<number | null>(faqs[0]?.id ?? null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredPrograms = useMemo(() => {
    if (categoryFilter === 'All Programs') return programs;
    return programs.filter((p) => p.category === categoryFilter);
  }, [programs, categoryFilter]);

  const selectedProgram = selectedProgramSlug
    ? programs.find((p) => p.slug === selectedProgramSlug) ?? null
    : null;

  const selectedArticle = selectedArticleSlug
    ? articles.find((a) => a.slug === selectedArticleSlug) ?? null
    : null;

  const markImageFailed = (key: string) =>
    setFailedImages((prev) => ({ ...prev, [key]: true }));

  // =========================================================================
  // DEDICATED PROGRAM SEO LANDING VIEW
  // =========================================================================
  if (selectedProgram) {
    const programCourses = courses.filter((c) => c.programSlug === selectedProgram.slug);
    const imgSrc = getProgramImage(selectedProgram.imageKey);

    return (
      <main className="mx-auto max-w-6xl px-6 py-10 pb-24">
        <button
          type="button"
          onClick={() => onSelectProgram(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          {language === 'ne' ? 'सबै कार्यक्रममा फर्कनुहोस्' : 'Back to All Programs'}
        </button>

        <div className="mt-6 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {selectedProgram.category} · {selectedProgram.ageGroup} · {selectedProgram.duration}
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
                {language === 'ne' && selectedProgram.titleNe
                  ? selectedProgram.titleNe
                  : selectedProgram.title}
              </h1>
              <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {language === 'ne' && selectedProgram.summaryNe
                  ? selectedProgram.summaryNe
                  : selectedProgram.summary}
              </p>
              <p className="mt-4 max-w-[68ch] text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {selectedProgram.description}
              </p>
            </div>

            <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {language === 'ne' ? 'विद्यार्थीले के सिक्नेछन्' : 'Key Learning Outcomes'}
              </h2>
              <ul className="mt-3 space-y-2.5">
                {selectedProgram.outcomes.map((outcome, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              {!failedImages[selectedProgram.slug] ? (
                <img
                  src={imgSrc}
                  alt={`${selectedProgram.title} at MindSparQ Butwal`}
                  referrerPolicy="no-referrer"
                  onError={() => markImageFailed(selectedProgram.slug)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center p-6 text-center">
                  <GraduationCap className="h-10 w-10 text-blue-700 dark:text-blue-400" />
                  <p className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {selectedProgram.title}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {programCourses.length > 0 && (
          <section className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800">
            <h2 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
              Structured LMS Courses for This Program
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              {programCourses.map((course) => (
                <div
                  key={course.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {course.level} · {course.durationWeeks} weeks ·{' '}
                      {course.accessType === 'free'
                        ? 'Free Access'
                        : `NPR ${course.priceNpr.toLocaleString()}`}
                    </p>
                    <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {course.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{course.summary}</p>
                  </div>
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.slug)}
                      className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer"
                    >
                      Inspect Curriculum &amp; Preview Lessons
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-14">
          <InquiryForm
            programs={programs}
            config={config}
            language={language}
            defaultProgramSlug={selectedProgram.slug}
          />
        </section>
      </main>
    );
  }

  // =========================================================================
  // DEDICATED ARTICLE READER VIEW
  // =========================================================================
  if (selectedArticle) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-10 pb-24">
        <button
          type="button"
          onClick={() => onSelectArticle(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          {language === 'ne' ? 'ज्ञान केन्द्रमा फर्कनुहोस्' : 'Back to Knowledge Center'}
        </button>

        <article className="mt-6">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {selectedArticle.category} · By {selectedArticle.authorName} · Updated{' '}
            {new Date(selectedArticle.updatedAt).toLocaleDateString()}
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {language === 'ne' && selectedArticle.titleNe
              ? selectedArticle.titleNe
              : selectedArticle.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            {selectedArticle.excerpt}
          </p>

          <div className="mt-8 border-t border-slate-200 pt-8 dark:border-slate-800">
            <div className="max-w-[70ch] space-y-5 whitespace-pre-line text-base leading-relaxed text-slate-700 dark:text-slate-300">
              {selectedArticle.content}
            </div>
          </div>
        </article>

        <section className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800">
          <InquiryForm
            programs={programs}
            config={config}
            language={language}
            defaultProgramSlug={inquiryDefaultProgram}
          />
        </section>
      </main>
    );
  }

  // Determine which sections to emphasize based on activeView
  const showHomeAll = activeView === 'home';

  return (
    <div className="pb-16 md:pb-0">
      {/* =====================================================================
          HERO SECTION (Home View) — 10-Second Parent Clarity
         ===================================================================== */}
      {showHomeAll && (
        <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto max-w-7xl px-6 pt-8 pb-12 lg:pt-12 lg:pb-16">
            {/* Clean Utility Bar below header: Bilingual Switch & Theme Switch */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-900">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {config.address} · {config.city}, {config.province}
              </p>
              <div className="flex items-center gap-3">
                <div
                  role="group"
                  aria-label="Language switch"
                  className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('en')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      language === 'en'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('ne')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      language === 'ne'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    नेपाली
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900 cursor-pointer"
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* 2-Column Balanced Hero Split */}
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                  {config.organizationName}
                </p>
                <h1 className="mt-3 font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-slate-950 dark:text-white">
                  {language === 'ne' ? config.heroTitleNe : config.heroTitle}
                </h1>
                <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-slate-600 dark:text-slate-300">
                  {language === 'ne' ? config.heroSubtitleNe : config.heroSubtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onScrollToInquiry()}
                    className="rounded-lg bg-blue-700 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap cursor-pointer"
                  >
                    {language === 'ne' ? 'निःशुल्क अभिमुखीकरण बुक गर्नुहोस्' : 'Book Free Orientation'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('programs')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900 whitespace-nowrap cursor-pointer"
                  >
                    {language === 'ne' ? 'सबै ९ कार्यक्रम हेर्नुहोस्' : 'Explore All 9 Programs'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                  {!failedImages['hero'] ? (
                    <img
                      src={PLATFORM_IMAGES.hero}
                      alt="Students building robotics kits and coding at MindSparQ STEM Lab in Butwal, Nepal"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('hero')}
                      className="h-full w-full object-cover lg:h-full"
                    />
                  ) : (
                    <div className="flex h-full min-h-[300px] items-center justify-center p-8 text-center">
                      <p className="font-display text-xl font-semibold text-slate-700 dark:text-slate-200">
                        MindSparQ STEM &amp; Robotics Lab · Butwal, Nepal
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Institutional Clarity Strip Below Hero Split */}
            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 md:grid-cols-4 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ne' ? 'उमेर समूह' : 'Who We Teach'}
                </p>
                <p className="mt-1 font-display text-base font-semibold text-slate-950 dark:text-white">
                  {language === 'ne' ? '५–१८ वर्ष र शिक्षक' : 'Ages 5–18 & Educators'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ne' ? 'कार्यक्रम संख्या' : 'Specialized Tracks'}
                </p>
                <p className="mt-1 font-display text-base font-semibold text-slate-950 dark:text-white tabular-nums">
                  {programs.length} Structured Programs
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ne' ? 'सिकाइ माध्यम' : 'Delivery Format'}
                </p>
                <p className="mt-1 font-display text-base font-semibold text-slate-950 dark:text-white">
                  In-Center Lab · Schools · Online
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ne' ? 'खुल्ने समय' : 'Center Hours'}
                </p>
                <p className="mt-1 font-display text-base font-semibold text-slate-950 dark:text-white">
                  {config.openingHours}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          PROGRAMS CATALOG (All 9 Core Programs + Dedicated SEO Pages)
         ===================================================================== */}
      {(activeView === 'programs' || (showHomeAll && config.sections.showPrograms)) && (
        <section className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                01. {language === 'ne' ? 'पाठ्यक्रम र कार्यक्रमहरू' : 'Academic & Technology Programs'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                {language === 'ne'
                  ? 'प्रत्येक उमेर र लक्ष्यअनुसार संरचित कार्यक्रम'
                  : 'Structured Tracks Built for Measurable Skill Growth'}
              </h2>
            </div>

            {/* Interactive Segmented Category Filter */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {PROGRAM_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredPrograms.map((prog, index) => (
              <article
                key={prog.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div>
                  {index < 3 && (
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
                      <img
                        src={getProgramImage(prog.imageKey)}
                        alt={prog.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-6">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {prog.category} · {prog.ageGroup}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-semibold text-slate-950 dark:text-white">
                      {language === 'ne' && prog.titleNe ? prog.titleNe : prog.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {language === 'ne' && prog.summaryNe ? prog.summaryNe : prog.summary}
                    </p>
                    <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {prog.duration}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onSelectProgram(prog.slug)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-900 transition-colors hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400 whitespace-nowrap cursor-pointer"
                  >
                    {language === 'ne' ? 'विवरण हेर्नुहोस्' : 'Program Details'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onScrollToInquiry(prog.slug)}
                    className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400 whitespace-nowrap cursor-pointer"
                  >
                    {language === 'ne' ? 'सोधपुछ' : 'Inquire'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          LMS COURSES SECTION (Role & Enrollment Verified Curriculum)
         ===================================================================== */}
      {(activeView === 'courses' || (showHomeAll && config.sections.showCourses)) && (
        <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                02. {language === 'ne' ? 'लर्निङ पोर्टल र कोर्सहरू' : 'Learning Platform & Guided Courses'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                {language === 'ne'
                  ? 'निःशुल्क अभ्यास पाठ र सुरक्षित नामाङ्कन कोर्सहरू'
                  : 'Open Preview Lessons & Server-Verified Enrolled Tracks'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Preview foundational units openly before enrolling. Full labs, code sheets, and private partner-school modules unlock automatically once enrollment is verified in our database.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {course.level} · {course.durationWeeks} Weeks · {course.instructorName}
                      </span>
                      <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-200">
                        {course.accessType === 'free'
                          ? 'Free'
                          : `NPR ${course.priceNpr.toLocaleString()}`}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-xl font-semibold text-slate-950 dark:text-white">
                      {course.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {course.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {course.accessType === 'free' ? (
                        <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-amber-600" />
                      )}
                      {course.accessType === 'free'
                        ? 'Open Access'
                        : course.accessType === 'paid'
                          ? 'Preview + Enrolled Lessons'
                          : 'Private Partner Faculty'}
                    </span>

                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.slug)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900 whitespace-nowrap cursor-pointer"
                    >
                      Open Curriculum
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          SCHOOL PARTNERSHIPS & EVENTS
         ===================================================================== */}
      {(showHomeAll || activeView === 'about') && config.sections.showSchoolPartnerships && (
        <section className="mx-auto max-w-7xl px-6 py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                <img
                  src={PLATFORM_IMAGES.workshop}
                  alt="MindSparQ STEM teacher training workshop in Nepal"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                03. {language === 'ne' ? 'विद्यालय सहकार्य र कार्यशाला' : 'School Partnerships & Workshops'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                {language === 'ne'
                  ? 'रूपन्देही र नेपालभरका विद्यालयका लागि STEM ल्याब र शिक्षक तालिम'
                  : 'Turnkey STEM Labs & Faculty Upskilling for Partner Schools'}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                We collaborate directly with school principals and academic directors across Butwal, Tilottama, Bhairahawa, and Lumbini Province to integrate weekly Robotics, Abacus, and AI Coding periods backed by trained in-house teachers.
              </p>

              {config.sections.showEvents && events.length > 0 && (
                <div className="mt-6 space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Upcoming Center &amp; Educator Events
                  </p>
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{ev.eventDate}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ev.audience}</span>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-slate-950 dark:text-white">
                        {ev.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {ev.summary}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onScrollToInquiry('school-partnership')}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 whitespace-nowrap cursor-pointer"
                >
                  Request School Partnership Proposal
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          KNOWLEDGE CENTER (Bilingual Educational Articles & SEO Guides)
         ===================================================================== */}
      {(activeView === 'knowledge' || (showHomeAll && config.sections.showKnowledge)) && (
        <section className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                04. {language === 'ne' ? 'ज्ञान केन्द्र र अभिभावक मार्गदर्शन' : 'Knowledge Center'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                {language === 'ne'
                  ? 'अभिभावक र शिक्षकका लागि प्रमाणित शैक्षिक लेखहरू'
                  : 'Parent Guides, Educator Playbooks & STEM Insights'}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {articles.map((art) => (
                <article
                  key={art.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-6 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                >
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {art.category} · {art.authorName}
                    </p>
                    <h3 className="mt-2.5 font-display text-lg font-semibold leading-snug text-slate-950 dark:text-white">
                      {language === 'ne' && art.titleNe ? art.titleNe : art.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {art.excerpt}
                    </p>
                  </div>
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => onSelectArticle(art.slug)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 cursor-pointer"
                    >
                      {language === 'ne' ? 'पूरा लेख पढ्नुहोस्' : 'Read Article'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          ABOUT, LEADERSHIP, CAMPUS & ATTRIBUTABLE TESTIMONIALS
         ===================================================================== */}
      {(activeView === 'about' || showHomeAll) && (
        <section className="border-t border-slate-200 py-16 dark:border-slate-800">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
              <div className="flex flex-col justify-center lg:col-span-5">
                <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                  05. {language === 'ne' ? 'संस्थागत परिचय र प्रशिक्षक टोली' : 'About & Leadership'}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                  {language === 'ne'
                    ? 'बुटवलमा आधारित विश्वसनीय सिकाइ केन्द्र'
                    : 'Built in Butwal for Authentic Academic Outcomes'}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  MindSparQ Education &amp; Technology combines classical cognitive fluency (Abacus, Vedic Math, Handwriting) with modern engineering practice (AI Coding, Robotics, Drone Tech). Every batch keeps class sizes focused so instructors know each student’s learning pace.
                </p>
                <div className="mt-6 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  <p className="flex items-center gap-2.5">
                    <MapPin className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                    <span>
                      {config.address}, {config.city}, {config.province}
                    </span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                    <span className="tabular-nums">{config.phone}</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                    <span>{config.email}</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                    <span>{config.openingHours}</span>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                  <img
                    src={PLATFORM_IMAGES.campus}
                    alt="MindSparQ Education & Technology learning center in Kalikanagar, Butwal-11"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Verified Trainers Grid */}
            <div className="mt-14">
              <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
                {language === 'ne' ? 'हाम्रा प्रमुख प्रशिक्षकहरू' : 'Leadership & Verified Trainers'}
              </h3>
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {team.map((member) => (
                  <div
                    key={member.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                      {member.roleTitle}
                    </p>
                    <h4 className="mt-1 font-display text-lg font-semibold text-slate-950 dark:text-white">
                      {member.name}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {member.credentials}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {member.bio}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Attributable Testimonials */}
            {config.sections.showTestimonials && testimonials.length > 0 && (
              <div className="mt-14 border-t border-slate-200 pt-12 dark:border-slate-800">
                <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
                  {language === 'ne' ? 'अभिभावक र साझेदार विद्यालयका अनुभव' : 'Parent & Partner School Outcomes'}
                </h3>
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                  {testimonials.map((t) => (
                    <blockquote
                      key={t.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        “{t.quote}”
                      </p>
                      <footer className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                        <p className="text-sm font-semibold text-slate-950 dark:text-white">
                          {t.authorName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t.authorRole} · {t.organization}
                        </p>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* =====================================================================
          FAQ & REAL DATABASE CONTACT / ADMISSION INQUIRY SECTION
         ===================================================================== */}
      {(showHomeAll || activeView === 'about' || activeView === 'programs') && (
        <section
          id="admission-inquiry"
          className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950"
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              {config.sections.showFaq && (
                <div className="lg:col-span-5">
                  <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                    {language === 'ne' ? 'प्रायः सोधिने प्रश्नहरू' : 'Frequently Asked Questions'}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold text-slate-950 dark:text-white">
                    {language === 'ne' ? 'भर्ना र कक्षा सम्बन्धी स्पष्ट उत्तर' : 'Clear Answers for Parents & Schools'}
                  </h2>

                  <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {faqs.map((item) => {
                      const isOpen = openFaqId === item.id;
                      return (
                        <div key={item.id} className="py-4">
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                            aria-expanded={isOpen}
                            className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                          >
                            <span>
                              {language === 'ne' && item.questionNe ? item.questionNe : item.question}
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                              {language === 'ne' && item.answerNe ? item.answerNe : item.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className={config.sections.showFaq ? 'lg:col-span-7' : 'lg:col-span-12'}>
                <InquiryForm
                  programs={programs}
                  config={config}
                  language={language}
                  defaultProgramSlug={inquiryDefaultProgram}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          QUIET INSTITUTIONAL FOOTER (Consistent NAP + Crawler Links)
         ===================================================================== */}
      <footer className="border-t border-slate-200 bg-slate-50 py-12 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-display text-lg font-bold text-slate-950 dark:text-white">
                {config.organizationName}
              </p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {language === 'ne' ? config.taglineNe : config.tagline}
              </p>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {config.address}, {config.city}, {config.province} · {config.phone} · {config.email}
              </p>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">Navigation</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-400">
                <button type="button" onClick={() => onNavigate('programs')} className="text-left hover:text-slate-950 dark:hover:text-white cursor-pointer">
                  Programs
                </button>
                <button type="button" onClick={() => onNavigate('courses')} className="text-left hover:text-slate-950 dark:hover:text-white cursor-pointer">
                  LMS Courses
                </button>
                <button type="button" onClick={() => onNavigate('knowledge')} className="text-left hover:text-slate-950 dark:hover:text-white cursor-pointer">
                  Knowledge Center
                </button>
                <button type="button" onClick={() => onNavigate('about')} className="text-left hover:text-slate-950 dark:hover:text-white cursor-pointer">
                  About &amp; Trainers
                </button>
                <button type="button" onClick={() => onNavigate('portal')} className="text-left hover:text-slate-950 dark:hover:text-white cursor-pointer">
                  Control Center
                </button>
                <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-slate-950 dark:hover:text-white">
                  XML Sitemap
                </a>
              </div>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">Direct Support</p>
              <div className="mt-3 space-y-2.5">
                <a
                  href={`https://wa.me/${config.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  WhatsApp Admissions Desk
                </a>
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <Globe className="h-3.5 w-3.5" />
                  <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="hover:underline">
                    robots.txt
                  </a>
                  <span aria-hidden="true">·</span>
                  <span>{config.openingHours}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            © {new Date().getFullYear()} {config.organizationName}. All rights reserved.
          </div>
        </div>
      </footer>

      {/* Mobile Compact Sticky Admission Bar (<= 56px height, compliant with 15% mobile sticky cap) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 backdrop-blur-sm md:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <a
          href={`https://wa.me/${config.whatsapp.replace(/\D/g, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:text-slate-200 whitespace-nowrap"
        >
          <MessageCircle className="h-4 w-4 text-emerald-600" />
          WhatsApp
        </a>
        <button
          type="button"
          onClick={() => onScrollToInquiry()}
          className="min-h-[40px] flex-1 rounded-lg bg-blue-700 px-4 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
        >
          {language === 'ne' ? 'निःशुल्क अभिमुखीकरण बुक गर्नुहोस्' : 'Book Free Orientation'}
        </button>
      </div>
    </div>
  );
}
