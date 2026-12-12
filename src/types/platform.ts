export type Language = 'en' | 'ne';

export type UserRole =
  | 'super_admin'
  | 'owner'
  | 'admin'
  | 'editor'
  | 'content_writer'
  | 'seo_manager'
  | 'teacher'
  | 'student'
  | 'parent';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface ProgramItem {
  id: number;
  slug: string;
  title: string;
  titleNe: string;
  category: string;
  ageGroup: string;
  duration: string;
  summary: string;
  summaryNe: string;
  description: string;
  outcomes: string[];
  imageKey: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  status: string;
  sortOrder: number;
  updatedAt: string;
}

export interface LessonItem {
  id: number;
  moduleId: number;
  title: string;
  content: string | null;
  durationMinutes: number;
  isPreview: boolean;
  locked: boolean;
  sortOrder: number;
  status: string;
}

export interface CourseModuleItem {
  id: number;
  courseId: number;
  title: string;
  sortOrder: number;
  lessons: LessonItem[];
}

export interface CourseItem {
  id: number;
  slug: string;
  programSlug: string;
  title: string;
  level: string;
  accessType: 'free' | 'paid' | 'private';
  durationWeeks: number;
  priceNpr: number;
  instructorName: string;
  summary: string;
  status: string;
  enrolled?: boolean;
  progressPercent?: number;
  modules?: CourseModuleItem[];
}

export interface ArticleItem {
  id: number;
  slug: string;
  title: string;
  titleNe: string;
  category: string;
  excerpt: string;
  content: string;
  authorName: string;
  authorUid: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  status: 'draft' | 'pending_review' | 'published';
  publishedAt: string | null;
  updatedAt: string;
}

export interface InquiryItem {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  studentAge: string;
  programSlug: string;
  message: string;
  source: string;
  status: 'New' | 'Contacted' | 'Follow-up' | 'Interested' | 'Enrolled' | 'Closed';
  assignedToEmail: string;
  followUpDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventItem {
  id: number;
  slug: string;
  title: string;
  eventDate: string;
  location: string;
  audience: string;
  summary: string;
  status: string;
}

export interface TeamMemberItem {
  id: number;
  name: string;
  roleTitle: string;
  specialization: string;
  credentials: string;
  bio: string;
  sortOrder: number;
}

export interface TestimonialItem {
  id: number;
  authorName: string;
  authorRole: string;
  organization: string;
  quote: string;
  programSlug: string;
  isPublished: boolean;
}

export interface FaqItem {
  id: number;
  question: string;
  questionNe: string;
  answer: string;
  answerNe: string;
  category: string;
  sortOrder: number;
}

export interface SiteConfig {
  organizationName: string;
  tagline: string;
  taglineNe: string;
  address: string;
  city: string;
  province: string;
  phone: string;
  whatsapp: string;
  email: string;
  openingHours: string;
  latitude: number;
  longitude: number;
  heroTitle: string;
  heroTitleNe: string;
  heroSubtitle: string;
  heroSubtitleNe: string;
  sections: {
    showPrograms: boolean;
    showCourses: boolean;
    showSchoolPartnerships: boolean;
    showEvents: boolean;
    showKnowledge: boolean;
    showTestimonials: boolean;
    showFaq: boolean;
  };
}

export interface AuditLogItem {
  id: number;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  beforeJson: string;
  afterJson: string;
  createdAt: string;
}

export interface RevisionItem {
  id: number;
  entityType: string;
  entityId: string;
  snapshotJson: string;
  changedByEmail: string;
  summary: string;
  createdAt: string;
}

export interface RealAnalyticsSummary {
  totalVisits: number;
  todayVisits: number;
  weeklyVisits: number;
  monthlyVisits: number;
  uniqueSessions: number;
  totalInquiries: number;
  enrolledCount: number;
  conversionRate: number;
  topPages: Array<{ path: string; views: number }>;
  trafficSources: Array<{ source: string; views: number }>;
  deviceBreakdown: Array<{ device: string; views: number }>;
  inquiriesByProgram: Array<{ programSlug: string; count: number }>;
  inquiriesByStatus: Array<{ status: string; count: number }>;
  pendingArticles: number;
  publishedPrograms: number;
  publishedCourses: number;
  activeUsers: number;
}
