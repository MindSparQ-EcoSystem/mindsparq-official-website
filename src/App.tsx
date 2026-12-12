import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, authFetch, signInWithGoogle } from './lib/firebase';
import { buildOrganizationJsonLd, trackRealPageView, updatePageSeo } from './lib/seo';
import { PublicHeader, type MainView } from './components/PublicHeader';
import { PublicWebsite } from './components/PublicWebsite';
import { ControlCenter } from './components/ControlCenter';
import { CourseViewerModal } from './components/CourseViewerModal';
import type {
  ArticleItem,
  CourseItem,
  DbUser,
  EventItem,
  FaqItem,
  Language,
  ProgramItem,
  SiteConfig,
  TeamMemberItem,
  TestimonialItem,
} from './types/platform';

interface UserEnrollmentSummary {
  id: number;
  courseId: number;
  status: string;
  progressPercent: number;
  courseTitle: string;
  courseSlug: string;
  level: string;
  instructorName: string;
}

const FALLBACK_CONFIG: SiteConfig = {
  organizationName: 'MindSparQ Education & Technology',
  tagline: 'Structured Mental Math, AI Coding, Robotics & Educator Training in Butwal, Nepal',
  taglineNe: 'बुटवल, नेपालमा अब्याकस, वैदिक गणित, एआई कोडिङ, रोबोटिक्स तथा शिक्षक तालिम',
  address: 'Gyanbhoomi Path, Kalikanagar, Butwal-11',
  city: 'Butwal',
  province: 'Lumbini Province, Nepal',
  phone: '+977-98570-12345',
  whatsapp: '9779857012345',
  email: 'info@mindsparq.edu.np',
  openingHours: 'Sun–Fri, 7:00 AM – 7:00 PM',
  latitude: 27.6866,
  longitude: 83.4323,
  heroTitle: 'Practical STEM, Mental Math & Robotics for Nepal’s Next Generation',
  heroTitleNe: 'नेपालका विद्यार्थीहरूका लागि व्यावहारिक STEM, अब्याकस र रोबोटिक्स शिक्षा',
  heroSubtitle:
    'MindSparQ Education & Technology in Kalikanagar, Butwal delivers structured Abacus, Vedic Math, AI Coding, Robotics, Drone Training, and School STEM Labs for learners aged 5 to 18 and educators across Rupandehi.',
  heroSubtitleNe:
    'बुटवल-११, कालिकानगरस्थित माइन्डस्पार्कले ५ देखि १८ वर्षका विद्यार्थी, अभिभावक र विद्यालयहरूका लागि अब्याकस, वैदिक गणित, एआई कोडिङ, रोबोटिक्स, ड्रोन र शिक्षक तालिम सञ्चालन गर्दछ।',
  sections: {
    showPrograms: true,
    showCourses: true,
    showSchoolPartnerships: true,
    showEvents: true,
    showKnowledge: true,
    showTestimonials: true,
    showFaq: true,
  },
};

export default function App() {
  const [activeView, setActiveView] = useState<MainView>('home');
  const [selectedProgramSlug, setSelectedProgramSlug] = useState<string | null>(null);
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(null);
  const [activeCourseSlug, setActiveCourseSlug] = useState<string | null>(null);
  const [inquiryDefaultProgram, setInquiryDefaultProgram] = useState('abacus-mental-math');

  const [language, setLanguage] = useState<Language>('en');
  const [darkMode, setDarkMode] = useState<boolean>(false);

  // Public database state
  const [config, setConfig] = useState<SiteConfig>(FALLBACK_CONFIG);
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [team, setTeam] = useState<TeamMemberItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Auth state
  const [currentUser, setCurrentUser] = useState<DbUser | null>(null);
  const [userEnrollments, setUserEnrollments] = useState<UserEnrollmentSummary[]>([]);
  const [authLoading, setAuthLoading] = useState(true);

  const loadPublicBootstrap = useCallback(async () => {
    setCatalogError(null);
    try {
      const res = await fetch('/api/public/bootstrap');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load MindSparQ catalog.');
      if (data.config) setConfig(data.config);
      setPrograms(data.programs ?? []);
      setCourses(data.courses ?? []);
      setArticles(data.articles ?? []);
      setEvents(data.events ?? []);
      setTeam(data.team ?? []);
      setTestimonials(data.testimonials ?? []);
      setFaqs(data.faqs ?? []);
    } catch (err: unknown) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to connect to MindSparQ server.');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicBootstrap();
  }, [loadPublicBootstrap]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Sync Firebase Auth -> PostgreSQL user profile & enrollments
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setUserEnrollments([]);
        setAuthLoading(false);
        return;
      }
      try {
        const res = await authFetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.user ?? null);
          setUserEnrollments(data.enrollments ?? []);
        } else {
          setCurrentUser(null);
        }
      } catch {
        setCurrentUser(null);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Track real page views + update dynamic per-route SEO & JSON-LD
  useEffect(() => {
    let currentPath = '/';
    let pageTitle = `${config.organizationName} – STEM, Abacus & Robotics in Butwal, Nepal`;
    let pageDesc = config.tagline;
    let jsonLd: Record<string, unknown> = buildOrganizationJsonLd(config);

    if (selectedProgramSlug) {
      const prog = programs.find((p) => p.slug === selectedProgramSlug);
      currentPath = `/programs/${selectedProgramSlug}`;
      if (prog) {
        pageTitle = prog.seoTitle || `${prog.title} – ${config.organizationName}`;
        pageDesc = prog.metaDescription || prog.summary;
        jsonLd = {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: prog.title,
          description: prog.description,
          provider: {
            '@type': 'EducationalOrganization',
            name: config.organizationName,
            sameAs: window.location.origin,
          },
        };
      }
    } else if (selectedArticleSlug) {
      const art = articles.find((a) => a.slug === selectedArticleSlug);
      currentPath = `/knowledge/${selectedArticleSlug}`;
      if (art) {
        pageTitle = art.seoTitle || `${art.title} – MindSparQ Knowledge Center`;
        pageDesc = art.metaDescription || art.excerpt;
        jsonLd = {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: art.title,
          description: art.excerpt,
          author: { '@type': 'Person', name: art.authorName },
          dateModified: art.updatedAt,
        };
      }
    } else if (activeView !== 'home') {
      currentPath = `/${activeView}`;
      const viewTitles: Record<MainView, string> = {
        home: pageTitle,
        programs: `Programs – ${config.organizationName}`,
        courses: `LMS Courses – ${config.organizationName}`,
        knowledge: `Knowledge Center – ${config.organizationName}`,
        about: `About & Trainers – ${config.organizationName}`,
        portal: `Control Center & Learner Portal – ${config.organizationName}`,
      };
      pageTitle = viewTitles[activeView];
    }

    updatePageSeo({
      title: pageTitle,
      description: pageDesc,
      path: currentPath,
      jsonLd,
    });

    // Only log real public page views (exclude admin portal from visitor counts)
    if (activeView !== 'portal') {
      trackRealPageView(currentPath);
    }
  }, [activeView, selectedProgramSlug, selectedArticleSlug, config, programs, articles]);

  const handleNavigate = (view: MainView) => {
    setSelectedProgramSlug(null);
    setSelectedArticleSlug(null);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollToInquiry = (programSlug?: string) => {
    if (programSlug) setInquiryDefaultProgram(programSlug);
    if (activeView === 'portal' || activeView === 'courses' || activeView === 'knowledge') {
      setSelectedProgramSlug(null);
      setSelectedArticleSlug(null);
      setActiveView('home');
      setTimeout(() => {
        document.getElementById('admission-inquiry')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    const el = document.getElementById('admission-inquiry');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      setSelectedProgramSlug(null);
      setSelectedArticleSlug(null);
      setActiveView('home');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <PublicHeader
        activeView={activeView}
        language={language}
        onNavigate={handleNavigate}
        onOpenInquiry={() => handleScrollToInquiry()}
      />

      {catalogError && (
        <div className="mx-auto max-w-7xl px-6 pt-6">
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {catalogError}
          </div>
        </div>
      )}

      {activeView === 'portal' ? (
        <ControlCenter
          currentUser={currentUser}
          authLoading={authLoading}
          userEnrollments={userEnrollments}
          config={config}
          courses={courses}
          onOpenCourse={(slug) => setActiveCourseSlug(slug)}
          onRefreshPublicData={loadPublicBootstrap}
        />
      ) : loadingCatalog ? (
        <main className="mx-auto max-w-7xl px-6 py-20">
          <div className="space-y-4">
            <div className="h-8 w-64 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-96 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          </div>
        </main>
      ) : (
        <PublicWebsite
          activeView={activeView}
          selectedProgramSlug={selectedProgramSlug}
          selectedArticleSlug={selectedArticleSlug}
          config={config}
          programs={programs}
          courses={courses}
          articles={articles}
          events={events}
          team={team}
          testimonials={testimonials}
          faqs={faqs}
          language={language}
          darkMode={darkMode}
          onToggleLanguage={setLanguage}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onSelectProgram={(slug) => {
            setSelectedProgramSlug(slug);
            setSelectedArticleSlug(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectArticle={(slug) => {
            setSelectedArticleSlug(slug);
            setSelectedProgramSlug(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCourse={(slug) => setActiveCourseSlug(slug)}
          onNavigate={handleNavigate}
          onScrollToInquiry={handleScrollToInquiry}
          inquiryDefaultProgram={inquiryDefaultProgram}
        />
      )}

      {activeCourseSlug && (
        <CourseViewerModal
          courseSlug={activeCourseSlug}
          currentUser={currentUser}
          language={language}
          onClose={() => setActiveCourseSlug(null)}
          onRequestAdmission={(programSlug) => handleScrollToInquiry(programSlug)}
          onSignIn={() => void signInWithGoogle()}
        />
      )}
    </div>
  );
}
