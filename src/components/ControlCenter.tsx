import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageCircle,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import { AiSeoWorkspace } from './AiSeoWorkspace';
import type {
  ArticleItem,
  AuditLogItem,
  CourseItem,
  DbUser,
  InquiryItem,
  ProgramItem,
  RealAnalyticsSummary,
  RevisionItem,
  SiteConfig,
  UserRole,
} from '../types/platform';

type AdminTab =
  | 'overview'
  | 'crm'
  | 'cms'
  | 'builder'
  | 'seo'
  | 'ai'
  | 'security';

const STAFF_ROLES: UserRole[] = [
  'super_admin',
  'owner',
  'admin',
  'editor',
  'content_writer',
  'seo_manager',
  'teacher',
];

const PUBLISH_ROLES: UserRole[] = ['super_admin', 'owner', 'admin', 'editor'];
const ADMIN_ROLES: UserRole[] = ['super_admin', 'owner', 'admin'];

const ALL_ROLES: UserRole[] = [
  'super_admin',
  'owner',
  'admin',
  'editor',
  'content_writer',
  'seo_manager',
  'teacher',
  'student',
  'parent',
];

const LEAD_STATUSES: InquiryItem['status'][] = [
  'New',
  'Contacted',
  'Follow-up',
  'Interested',
  'Enrolled',
  'Closed',
];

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

interface ControlCenterProps {
  currentUser: DbUser | null;
  authLoading: boolean;
  userEnrollments: UserEnrollmentSummary[];
  config: SiteConfig;
  courses: CourseItem[];
  onOpenCourse: (slug: string) => void;
  onRefreshPublicData: () => Promise<void>;
}

export function ControlCenter({
  currentUser,
  authLoading,
  userEnrollments,
  config,
  courses,
  onOpenCourse,
  onRefreshPublicData,
}: ControlCenterProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [globalSearch, setGlobalSearch] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Admin datasets
  const [analytics, setAnalytics] = useState<RealAnalyticsSummary | null>(null);
  const [inquiriesList, setInquiriesList] = useState<InquiryItem[]>([]);
  const [adminPrograms, setAdminPrograms] = useState<ProgramItem[]>([]);
  const [adminArticles, setAdminArticles] = useState<ArticleItem[]>([]);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [usersList, setUsersList] = useState<DbUser[]>([]);
  const [allEnrollments, setAllEnrollments] = useState<
    Array<{ id: number; userId: number; courseId: number; status: string }>
  >([]);
  const [auditLogsList, setAuditLogsList] = useState<AuditLogItem[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  // CRM filters & AI reply helper
  const [leadStatusFilter, setLeadStatusFilter] = useState<string>('All');
  const [aiReplyDraft, setAiReplyDraft] = useState<{ inquiryId: number; text: string } | null>(null);
  const [generatingReplyId, setGeneratingReplyId] = useState<number | null>(null);

  // CMS New Article Editor
  const [newArticleTitle, setNewArticleTitle] = useState('');
  const [newArticleTitleNe, setNewArticleTitleNe] = useState('');
  const [newArticleCategory, setNewArticleCategory] = useState('Parent Guides');
  const [newArticleKeyword, setNewArticleKeyword] = useState('Abacus Classes in Butwal');
  const [newArticleExcerpt, setNewArticleExcerpt] = useState('');
  const [newArticleContent, setNewArticleContent] = useState('');
  const [savingArticle, setSavingArticle] = useState(false);

  // Program SEO quick-editor state
  const [editingProgram, setEditingProgram] = useState<ProgramItem | null>(null);

  // Website Builder / Canonical NAP Settings Draft
  const [settingsDraft, setSettingsDraft] = useState<SiteConfig>(config);
  const [savingSettings, setSavingSettings] = useState(false);

  // Enrollment grant form
  const [grantUserId, setGrantUserId] = useState<string>('');
  const [grantCourseId, setGrantCourseId] = useState<string>('');

  const isStaff = Boolean(currentUser && STAFF_ROLES.includes(currentUser.role));
  const isAdmin = Boolean(currentUser && ADMIN_ROLES.includes(currentUser.role));
  const canPublish = Boolean(currentUser && PUBLISH_ROLES.includes(currentUser.role));

  useEffect(() => {
    setSettingsDraft(config);
  }, [config]);

  const loadControlCenterData = async () => {
    if (!currentUser || !STAFF_ROLES.includes(currentUser.role)) return;
    setLoadingAdmin(true);
    setErrorNotice(null);
    try {
      const requests: Promise<Response>[] = [
        authFetch('/api/admin/analytics'),
        authFetch('/api/admin/inquiries'),
        authFetch('/api/admin/programs'),
        authFetch('/api/admin/articles'),
        authFetch('/api/admin/revisions'),
      ];

      if (ADMIN_ROLES.includes(currentUser.role)) {
        requests.push(authFetch('/api/admin/users'), authFetch('/api/admin/audit-logs'));
      }

      const responses = await Promise.all(requests);
      const [anaRes, inqRes, progRes, artRes, revRes, usrRes, audRes] = responses;

      if (anaRes.ok) setAnalytics(await anaRes.json());
      if (inqRes.ok) {
        const d = await inqRes.json();
        setInquiriesList(d.inquiries ?? []);
      }
      if (progRes.ok) {
        const d = await progRes.json();
        setAdminPrograms(d.programs ?? []);
      }
      if (artRes.ok) {
        const d = await artRes.json();
        setAdminArticles(d.articles ?? []);
      }
      if (revRes.ok) {
        const d = await revRes.json();
        setRevisions(d.revisions ?? []);
      }
      if (usrRes && usrRes.ok) {
        const d = await usrRes.json();
        setUsersList(d.users ?? []);
        setAllEnrollments(d.enrollments ?? []);
      }
      if (audRes && audRes.ok) {
        const d = await audRes.json();
        setAuditLogsList(d.logs ?? []);
      }
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to load Control Center data.');
    } finally {
      setLoadingAdmin(false);
    }
  };

  useEffect(() => {
    if (isStaff) {
      void loadControlCenterData();
    }
  }, [currentUser?.uid, currentUser?.role]);

  const filteredInquiries = useMemo(() => {
    return inquiriesList.filter((inq) => {
      const matchesStatus = leadStatusFilter === 'All' || inq.status === leadStatusFilter;
      const q = globalSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        inq.fullName.toLowerCase().includes(q) ||
        inq.phone.toLowerCase().includes(q) ||
        inq.programSlug.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [inquiriesList, leadStatusFilter, globalSearch]);

  const handleUpdateInquiry = async (
    id: number,
    patch: Partial<Pick<InquiryItem, 'status' | 'assignedToEmail' | 'followUpDate' | 'notes'>>,
  ) => {
    setErrorNotice(null);
    try {
      const res = await authFetch(`/api/admin/inquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update lead.');
      setInquiriesList((prev) => prev.map((item) => (item.id === id ? data.inquiry : item)));
      setStatusNotice(`Lead #MSQ-${id} updated.`);
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Could not update lead.');
    }
  };

  const handleGenerateLeadReply = async (inq: InquiryItem) => {
    setGeneratingReplyId(inq.id);
    setErrorNotice(null);
    try {
      const res = await authFetch('/api/ai/quick', {
        method: 'POST',
        body: JSON.stringify({
          taskType: 'lead_reply',
          inputText: `Parent/Student: ${inq.fullName}, Program: ${inq.programSlug}, Age/Grade: ${inq.studentAge || 'Not specified'}, Message: ${inq.message || 'Interested in admission details'}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to draft reply.');
      setAiReplyDraft({ inquiryId: inq.id, text: data.text });
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to generate reply.');
    } finally {
      setGeneratingReplyId(null);
    }
  };

  const handleCreateArticle = async (targetStatus: 'draft' | 'pending_review' | 'published') => {
    if (newArticleTitle.trim().length < 4 || newArticleContent.trim().length < 20) {
      setErrorNotice('Please enter an article title and at least 20 characters of body content.');
      return;
    }
    setSavingArticle(true);
    setErrorNotice(null);
    try {
      const res = await authFetch('/api/admin/articles', {
        method: 'POST',
        body: JSON.stringify({
          title: newArticleTitle.trim(),
          titleNe: newArticleTitleNe.trim(),
          category: newArticleCategory,
          focusKeyword: newArticleKeyword.trim(),
          excerpt: (newArticleExcerpt.trim() || newArticleContent.trim()).slice(0, 240),
          content: newArticleContent.trim(),
          status: targetStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save article.');
      setNewArticleTitle('');
      setNewArticleTitleNe('');
      setNewArticleExcerpt('');
      setNewArticleContent('');
      setStatusNotice(`Article saved with status: ${data.article.status}.`);
      await Promise.all([loadControlCenterData(), onRefreshPublicData()]);
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Could not save article.');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleUpdateArticleStatus = async (id: number, status: 'draft' | 'pending_review' | 'published') => {
    setErrorNotice(null);
    try {
      const res = await authFetch(`/api/admin/articles/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to change article status.');
      setStatusNotice(`Article #${id} status updated to ${status}.`);
      await Promise.all([loadControlCenterData(), onRefreshPublicData()]);
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Could not update article.');
    }
  };

  const handleSaveProgramSeo = async () => {
    if (!editingProgram) return;
    setErrorNotice(null);
    try {
      const res = await authFetch(`/api/admin/programs/${editingProgram.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editingProgram.title,
          titleNe: editingProgram.titleNe,
          summary: editingProgram.summary,
          seoTitle: editingProgram.seoTitle,
          metaDescription: editingProgram.metaDescription,
          focusKeyword: editingProgram.focusKeyword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update program.');
      setEditingProgram(null);
      setStatusNotice(`Program "${data.program.title}" updated and revision saved.`);
      await Promise.all([loadControlCenterData(), onRefreshPublicData()]);
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to save program.');
    }
  };

  const handleRestoreRevision = async (revId: number) => {
    setErrorNotice(null);
    try {
      const res = await authFetch(`/api/admin/revisions/${revId}/restore`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Rollback failed.');
      setStatusNotice(`Restored revision #${revId} (${data.entityType}).`);
      await Promise.all([loadControlCenterData(), onRefreshPublicData()]);
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Rollback failed.');
    }
  };

  const handleSaveSiteSettings = async () => {
    setSavingSettings(true);
    setErrorNotice(null);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsDraft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings.');
      setStatusNotice('Website settings and canonical NAP updated across all pages.');
      await Promise.all([loadControlCenterData(), onRefreshPublicData()]);
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRoleChange = async (userId: number, role: UserRole) => {
    setErrorNotice(null);
    try {
      const res = await authFetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to change role.');
      setStatusNotice(`Updated ${data.user.email} to role: ${data.user.role}.`);
      await loadControlCenterData();
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Role update failed.');
    }
  };

  const handleGrantEnrollment = async () => {
    const uId = Number(grantUserId);
    const cId = Number(grantCourseId);
    if (!uId || !cId) {
      setErrorNotice('Select both a learner and a course to grant enrollment.');
      return;
    }
    setErrorNotice(null);
    try {
      const res = await authFetch('/api/admin/enrollments', {
        method: 'POST',
        body: JSON.stringify({ userId: uId, courseId: cId, status: 'active' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to grant enrollment.');
      setStatusNotice('Course enrollment activated on server. Learner can now access full lessons.');
      await loadControlCenterData();
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Enrollment grant failed.');
    }
  };

  // =========================================================================
  // NOT SIGNED IN VIEW
  // =========================================================================
  if (authLoading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-20 text-center text-sm text-slate-500">
        Checking authentication state...
      </main>
    );
  }

  if (!currentUser) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <div className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            MindSparQ Unified Identity &amp; Access
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-950 dark:text-white">
            Sign In to Learner Portal &amp; Control Center
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Authentication is verified cryptographically on our server via Firebase Auth and linked to PostgreSQL role-based access control. Students and parents access enrolled LMS tracks; staff and owners manage CRM leads, CMS publishing, real analytics, SEO, and Gemini AI tools.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2.5 rounded-lg bg-blue-700 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              Sign In with Google
            </button>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // STUDENT / PARENT LEARNER PORTAL VIEW
  // =========================================================================
  if (!isStaff) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Learner Portal · Role: {currentUser.role} · {currentUser.email}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-slate-950 dark:text-white">
              Welcome, {currentUser.displayName || currentUser.email}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => void logOut()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>

        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold text-slate-950 dark:text-white">
            Your Enrolled Courses
          </h2>
          {userEnrollments.length === 0 ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              You have no active course enrollments yet. Open any free course below to enroll immediately, or submit an Admission Inquiry for paid Robotics and AI labs.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
              {userEnrollments.map((enr) => (
                <div
                  key={enr.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {enr.level} · {enr.instructorName} · Status: {enr.status}
                    </p>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-950 dark:text-white">
                      {enr.courseTitle}
                    </h3>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-mono-tabular text-xs text-slate-500">
                      Progress: {enr.progressPercent}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(enr.courseSlug)}
                      className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                    >
                      Open Lessons
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold text-slate-950 dark:text-white">
            Available MindSparQ Courses
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            {courses.map((course) => (
              <div
                key={course.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {course.accessType.toUpperCase()} · {course.durationWeeks} weeks
                  </p>
                  <p className="mt-1 font-medium text-slate-950 dark:text-white">{course.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCourse(course.slug)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  View Syllabus
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    );
  }

  // =========================================================================
  // STAFF / OWNER INTEGRATED MINDPSARQ CONTROL CENTER
  // =========================================================================
  const sidebarItems: Array<{
    id: AdminTab;
    group: string;
    label: string;
    icon: typeof LayoutDashboard;
    visible: boolean;
  }> = [
    { id: 'overview', group: 'Overview', label: 'Dashboard & Analytics', icon: LayoutDashboard, visible: true },
    { id: 'crm', group: 'Growth & CRM', label: 'CRM & Leads', icon: Users, visible: true },
    { id: 'cms', group: 'Content', label: 'Programs, Blog & Revisions', icon: FileText, visible: true },
    { id: 'builder', group: 'Website', label: 'Site Builder & NAP', icon: Settings, visible: isAdmin },
    { id: 'seo', group: 'Growth & CRM', label: 'SEO & Search Visibility', icon: Globe, visible: true },
    { id: 'ai', group: 'Growth & CRM', label: 'AI Management Center', icon: Bot, visible: true },
    { id: 'security', group: 'Administration', label: 'Roles, LMS & Audit Logs', icon: Shield, visible: isAdmin },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1440px] flex-col lg:flex-row">
      {/* Sidebar Navigation (256px) */}
      <aside className="w-full shrink-0 border-b border-slate-200 bg-white p-5 lg:w-64 lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-950">
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="font-display text-sm font-bold text-slate-950 dark:text-white">
            MindSparQ Control Center
          </p>
          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
            {currentUser.email}
          </p>
          <p className="mt-0.5 text-xs font-medium text-blue-700 dark:text-blue-400">
            Role: {currentUser.role.replace('_', ' ')}
          </p>
        </div>

        <nav className="mt-4 flex flex-row gap-1 overflow-x-auto lg:flex-col">
          {sidebarItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setStatusNotice(null);
                  }}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => void logOut()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Control Center Viewport */}
      <main className="flex-1 bg-slate-50 p-6 lg:p-8 dark:bg-slate-950/60">
        {/* Top Context Breadcrumb + Global Search */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            MindSparQ Control Center /{' '}
            <span className="font-medium text-slate-900 dark:text-white">
              {sidebarItems.find((i) => i.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search leads, programs..."
                className="w-56 rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadControlCenterData()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              {loadingAdmin ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {errorNotice && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {errorNotice}
          </div>
        )}

        {/* ===================================================================
            TAB 1: OVERVIEW & REAL POSTGRESQL ANALYTICS
           =================================================================== */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                Executive Overview &amp; Verified Real Analytics
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                100% live counts queried from PostgreSQL `page_views` and `inquiries` tables—zero artificial baseline offsets.
              </p>
            </div>

            {analytics ? (
              <>
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Verified Page Views</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-950 dark:text-white">
                      {analytics.totalVisits.toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Today: {analytics.todayVisits} · 7d: {analytics.weeklyVisits}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Unique Sessions</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-950 dark:text-white">
                      {analytics.uniqueSessions.toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      30d Views: {analytics.monthlyVisits}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">CRM Inquiries</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-950 dark:text-white">
                      {analytics.totalInquiries}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Enrolled: {analytics.enrolledCount} · Conv: {analytics.conversionRate}%
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Editorial &amp; Catalog</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-950 dark:text-white">
                      {analytics.publishedPrograms} / {analytics.publishedCourses}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Programs / Courses · Pending Blogs: {analytics.pendingArticles}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                      <BarChart3 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                      Top Landing Pages
                    </div>
                    <div className="mt-4 space-y-2.5">
                      {analytics.topPages.length === 0 ? (
                        <p className="text-xs text-slate-500">No tracked page views yet.</p>
                      ) : (
                        analytics.topPages.map((p) => (
                          <div key={p.path} className="flex items-center justify-between text-xs">
                            <span className="truncate text-slate-700 dark:text-slate-300">{p.path}</span>
                            <span className="font-mono-tabular font-medium text-slate-950 dark:text-white">
                              {p.views}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Traffic Sources &amp; Devices
                    </p>
                    <div className="mt-4 space-y-2">
                      {analytics.trafficSources.map((s) => (
                        <div key={s.source} className="flex items-center justify-between text-xs">
                          <span className="text-slate-700 dark:text-slate-300">{s.source}</span>
                          <span className="font-mono-tabular text-slate-950 dark:text-white">{s.views}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
                      {analytics.deviceBreakdown.map((d) => (
                        <div key={d.device} className="flex items-center justify-between py-0.5 text-xs">
                          <span className="text-slate-500 dark:text-slate-400">{d.device}</span>
                          <span className="font-mono-tabular text-slate-900 dark:text-slate-200">{d.views}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Program Inquiry Demand
                    </p>
                    <div className="mt-4 space-y-2.5">
                      {analytics.inquiriesByProgram.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          Submit a test inquiry from the public website to see live attribution here.
                        </p>
                      ) : (
                        analytics.inquiriesByProgram.map((item) => (
                          <div key={item.programSlug} className="flex items-center justify-between text-xs">
                            <span className="truncate text-slate-700 dark:text-slate-300">
                              {item.programSlug}
                            </span>
                            <span className="font-mono-tabular font-medium text-slate-950 dark:text-white">
                              {item.count}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">Loading real analytics...</p>
            )}
          </div>
        )}

        {/* ===================================================================
            TAB 2: CRM & LEADS PIPELINE (Audit §3.1)
           =================================================================== */}
        {activeTab === 'crm' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                  CRM &amp; Admissions Lead Pipeline
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Track every visitor inquiry from New to Enrolled with counselor assignment, follow-up dates, and WhatsApp responses.
                </p>
              </div>

              <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-900">
                {(['All', ...LEAD_STATUSES] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLeadStatusFilter(st)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      leadStatusFilter === st
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {aiReplyDraft && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 dark:border-blue-900/60 dark:bg-blue-950/30">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-blue-900 dark:text-blue-200">
                    Suggested Follow-Up for Lead #MSQ-{aiReplyDraft.inquiryId} (gemini-3.5-flash-lite)
                  </p>
                  <button
                    type="button"
                    onClick={() => setAiReplyDraft(null)}
                    className="text-xs text-slate-600 hover:underline dark:text-slate-400 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">
                  {aiReplyDraft.text}
                </p>
              </div>
            )}

            {filteredInquiries.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                No inquiries match your current filter. Inquiries submitted from the public Admission Inquiry form appear here immediately.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      <th className="px-4 py-3 font-semibold">Lead &amp; Contact</th>
                      <th className="px-4 py-3 font-semibold">Program &amp; Source</th>
                      <th className="px-4 py-3 font-semibold">Stage</th>
                      <th className="px-4 py-3 font-semibold">Follow-Up &amp; Counselor</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredInquiries.map((inq) => (
                      <tr key={inq.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-semibold text-slate-950 dark:text-white">
                            {inq.fullName}{' '}
                            <span className="font-mono-tabular font-normal text-slate-400">
                              #MSQ-{inq.id}
                            </span>
                          </p>
                          <p className="mt-0.5 font-mono-tabular text-slate-600 dark:text-slate-300">
                            {inq.phone} {inq.email ? `· ${inq.email}` : ''}
                          </p>
                          {inq.message && (
                            <p className="mt-1 max-w-xs text-slate-500 dark:text-slate-400">
                              {inq.message}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            {inq.programSlug}
                          </p>
                          <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                            Source: {inq.source} {inq.studentAge ? `· ${inq.studentAge}` : ''}
                          </p>
                          <p className="mt-0.5 font-mono-tabular text-slate-400">
                            {new Date(inq.createdAt).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <select
                            aria-label={`Lead status for ${inq.fullName}`}
                            value={inq.status}
                            onChange={(e) =>
                              void handleUpdateInquiry(inq.id, {
                                status: e.target.value as InquiryItem['status'],
                              })
                            }
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          >
                            {LEAD_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5 align-top space-y-1.5">
                          <input
                            type="date"
                            defaultValue={inq.followUpDate}
                            onBlur={(e) =>
                              void handleUpdateInquiry(inq.id, { followUpDate: e.target.value })
                            }
                            className="block w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                          <input
                            type="text"
                            placeholder="Counselor email / note"
                            defaultValue={inq.notes}
                            onBlur={(e) =>
                              void handleUpdateInquiry(inq.id, { notes: e.target.value })
                            }
                            className="block w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-col gap-1.5">
                            <a
                              href={`https://wa.me/${inq.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                                `Namaste ${inq.fullName}, thank you for contacting MindSparQ Education & Technology regarding ${inq.programSlug}.`,
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400 whitespace-nowrap"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                            <button
                              type="button"
                              disabled={generatingReplyId === inq.id}
                              onClick={() => void handleGenerateLeadReply(inq)}
                              className="text-left text-xs font-medium text-blue-700 hover:underline dark:text-blue-400 whitespace-nowrap cursor-pointer"
                            >
                              {generatingReplyId === inq.id ? 'Drafting...' : 'Draft AI Reply'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TAB 3: CMS (Programs SEO Editor, Blog Editorial Workflow & Rollback)
           =================================================================== */}
        {activeTab === 'cms' && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                Content Management, Approval Queue &amp; Revision Rollback
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Manage bilingual articles, enforce role-based publishing approvals, edit per-program SEO metadata, and roll back previous snapshots.
              </p>
            </div>

            {/* New Article Composer */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                Compose Knowledge Article
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <input
                  type="text"
                  value={newArticleTitle}
                  onChange={(e) => setNewArticleTitle(e.target.value)}
                  placeholder="Article Title (English) *"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <input
                  type="text"
                  value={newArticleTitleNe}
                  onChange={(e) => setNewArticleTitleNe(e.target.value)}
                  placeholder="Article Title (Nepali — Optional)"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <select
                  value={newArticleCategory}
                  onChange={(e) => setNewArticleCategory(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="Parent Guides">Parent Guides</option>
                  <option value="STEM Education">STEM Education</option>
                  <option value="School Partnerships">School Partnerships</option>
                  <option value="Teacher Resources">Teacher Resources</option>
                </select>
                <input
                  type="text"
                  value={newArticleKeyword}
                  onChange={(e) => setNewArticleKeyword(e.target.value)}
                  placeholder="SEO Focus Keyword"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <input
                type="text"
                value={newArticleExcerpt}
                onChange={(e) => setNewArticleExcerpt(e.target.value)}
                placeholder="Short summary / meta description (120–160 characters ideal)"
                className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <textarea
                rows={4}
                value={newArticleContent}
                onChange={(e) => setNewArticleContent(e.target.value)}
                placeholder="Write factual, helpful content for parents, students, and educators..."
                className="mt-4 w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={savingArticle}
                  onClick={() => void handleCreateArticle('pending_review')}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  Submit for Approval
                </button>
                {canPublish && (
                  <button
                    type="button"
                    disabled={savingArticle}
                    onClick={() => void handleCreateArticle('published')}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                  >
                    Publish Directly
                  </button>
                )}
              </div>
            </section>

            {/* Articles Table with Approval Controls */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                Knowledge Articles &amp; Editorial Queue
              </h2>
              <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                {adminArticles.map((art) => (
                  <div key={art.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-950 dark:text-white">{art.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {art.category} · Status: {art.status} · Focus: {art.focusKeyword || 'None'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {canPublish && art.status !== 'published' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateArticleStatus(art.id, 'published')}
                          className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
                        >
                          Approve &amp; Publish
                        </button>
                      )}
                      {canPublish && art.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateArticleStatus(art.id, 'draft')}
                          className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                        >
                          Unpublish
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Program Per-Page SEO Editor */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                Programs &amp; Per-Page SEO Metadata
              </h2>

              {editingProgram ? (
                <div className="mt-4 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      Editing: {editingProgram.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditingProgram(null)}
                      className="text-xs text-slate-500 hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                        SEO Title ({editingProgram.seoTitle.length}/60 chars)
                      </label>
                      <input
                        type="text"
                        value={editingProgram.seoTitle}
                        onChange={(e) =>
                          setEditingProgram({ ...editingProgram, seoTitle: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                        Focus Keyword
                      </label>
                      <input
                        type="text"
                        value={editingProgram.focusKeyword}
                        onChange={(e) =>
                          setEditingProgram({ ...editingProgram, focusKeyword: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                      Meta Description ({editingProgram.metaDescription.length}/160 chars)
                    </label>
                    <textarea
                      rows={2}
                      value={editingProgram.metaDescription}
                      onChange={(e) =>
                        setEditingProgram({ ...editingProgram, metaDescription: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSaveProgramSeo()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" /> Save Program SEO &amp; Snapshot Revision
                  </button>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {adminPrograms.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-950 dark:text-white">{p.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          /programs/{p.slug} · Keyword: {p.focusKeyword || 'Unset'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingProgram(p)}
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                      >
                        Edit SEO &amp; Copy
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Revision History & One-Click Rollback */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                  Revision History &amp; One-Click Rollback
                </h2>
              </div>
              <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                {revisions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Edit any program, article, or website setting to create a restorable revision snapshot.
                  </p>
                ) : (
                  revisions.slice(0, 10).map((rev) => (
                    <div key={rev.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-xs font-medium text-slate-900 dark:text-white">{rev.summary}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {rev.entityType} #{rev.entityId} · By {rev.changedByEmail} ·{' '}
                          {new Date(rev.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {canPublish && (
                        <button
                          type="button"
                          onClick={() => void handleRestoreRevision(rev.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore Snapshot
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* ===================================================================
            TAB 4: WEBSITE BUILDER & CANONICAL NAP SETTINGS
           =================================================================== */}
        {activeTab === 'builder' && isAdmin && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                Website Builder &amp; Unified Business Information (NAP)
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Maintain a single official Name, Address, Phone, and Section layout across your homepage, footer, and LocalBusiness JSON-LD.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Official Organization Name
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.organizationName}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, organizationName: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Canonical Street Address (Local SEO)
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.address}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, address: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Official Phone
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.phone}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Official Email
                  </label>
                  <input
                    type="email"
                    value={settingsDraft.email}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Hero Copy (English &amp; Nepali)
                </p>
                <input
                  type="text"
                  value={settingsDraft.heroTitle}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroTitle: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <input
                  type="text"
                  value={settingsDraft.heroTitleNe}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroTitleNe: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Homepage Section Visibility Controls
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {(Object.keys(settingsDraft.sections) as Array<keyof SiteConfig['sections']>).map(
                    (key) => (
                      <label
                        key={key}
                        className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={settingsDraft.sections[key]}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              sections: { ...settingsDraft.sections, [key]: e.target.checked },
                            })
                          }
                          className="h-4 w-4 accent-blue-700"
                        />
                        <span>{key.replace('show', '')}</span>
                      </label>
                    ),
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void handleSaveSiteSettings()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  {savingSettings ? 'Saving Settings...' : 'Save Website Settings'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 5 & 6: SEO & AI MANAGEMENT WORKSPACES
           =================================================================== */}
        {activeTab === 'seo' && (
          <AiSeoWorkspace
            mode="seo"
            config={config}
            onSavedDraftArticle={() => void loadControlCenterData()}
          />
        )}
        {activeTab === 'ai' && (
          <AiSeoWorkspace
            mode="ai"
            config={config}
            onSavedDraftArticle={() => void loadControlCenterData()}
          />
        )}

        {/* ===================================================================
            TAB 7: RBAC ROLES, LMS ENROLLMENTS & TAMPER-RESISTANT AUDIT LOGS
           =================================================================== */}
        {activeTab === 'security' && isAdmin && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                Staff Roles, LMS Enrollment Grants &amp; Audit Logs
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                All roles and course enrollments are enforced directly on the PostgreSQL backend. Audit logs are server-authored and cannot be forged from the browser.
              </p>
            </div>

            {/* Staff & Users RBAC Table */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                User Accounts &amp; Role-Based Access Control
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2.5 font-semibold">User</th>
                      <th className="py-2.5 font-semibold">Database Role</th>
                      <th className="py-2.5 font-semibold">Enrollments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {usersList.map((u) => {
                      const uEnr = allEnrollments.filter((e) => e.userId === u.id && e.status === 'active');
                      return (
                        <tr key={u.id}>
                          <td className="py-3">
                            <p className="font-medium text-slate-950 dark:text-white">
                              {u.displayName || 'MindSparQ User'}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">{u.email}</p>
                          </td>
                          <td className="py-3">
                            <select
                              aria-label={`Role for ${u.email}`}
                              value={u.role}
                              disabled={u.id === currentUser.id}
                              onChange={(e) => void handleRoleChange(u.id, e.target.value as UserRole)}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white disabled:opacity-60"
                            >
                              {ALL_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 font-mono-tabular text-slate-600 dark:text-slate-300">
                            {uEnr.length} active course(s)
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Grant Paid / Private LMS Enrollment */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                  Activate Paid / Private LMS Course Enrollment
                </h2>
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <select
                  value={grantUserId}
                  onChange={(e) => setGrantUserId(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">Select user account...</option>
                  {usersList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.email} ({u.role})
                    </option>
                  ))}
                </select>
                <select
                  value={grantCourseId}
                  onChange={(e) => setGrantCourseId(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">Select LMS course...</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.accessType})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void handleGrantEnrollment()}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                >
                  Grant Course Access
                </button>
              </div>
            </section>

            {/* Server-Authoritative Audit Log */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                Server-Verified Audit Trail
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 font-semibold">Timestamp</th>
                      <th className="py-2 font-semibold">Actor</th>
                      <th className="py-2 font-semibold">Action</th>
                      <th className="py-2 font-semibold">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {auditLogsList.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-4 text-slate-500">
                          Audit events will appear here whenever staff update leads, roles, settings, or content.
                        </td>
                      </tr>
                    ) : (
                      auditLogsList.map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 font-mono-tabular text-slate-500 dark:text-slate-400">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2.5 text-slate-800 dark:text-slate-200">
                            {log.actorEmail} · {log.actorRole}
                          </td>
                          <td className="py-2.5 font-mono-tabular font-medium text-slate-950 dark:text-white">
                            {log.action}
                          </td>
                          <td className="py-2.5 text-slate-600 dark:text-slate-400">
                            {log.targetType} #{log.targetId}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
