import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  photoUrl: text('photo_url').notNull().default(''),
  role: text('role').notNull().default('student'),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const programs = pgTable('programs', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  titleNe: text('title_ne').notNull().default(''),
  category: text('category').notNull(),
  ageGroup: text('age_group').notNull(),
  duration: text('duration').notNull(),
  summary: text('summary').notNull(),
  summaryNe: text('summary_ne').notNull().default(''),
  description: text('description').notNull(),
  outcomesJson: text('outcomes_json').notNull().default('[]'),
  imageKey: text('image_key').notNull().default('default'),
  seoTitle: text('seo_title').notNull().default(''),
  metaDescription: text('meta_description').notNull().default(''),
  focusKeyword: text('focus_keyword').notNull().default(''),
  status: text('status').notNull().default('published'),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  programSlug: text('program_slug').notNull(),
  title: text('title').notNull(),
  level: text('level').notNull().default('Beginner'),
  accessType: text('access_type').notNull().default('paid'), // free | paid | private
  durationWeeks: integer('duration_weeks').notNull().default(12),
  priceNpr: integer('price_npr').notNull().default(0),
  instructorName: text('instructor_name').notNull(),
  summary: text('summary').notNull(),
  status: text('status').notNull().default('published'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courseModules = pgTable('course_modules', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const lessons = pgTable('lessons', {
  id: serial('id').primaryKey(),
  moduleId: integer('module_id')
    .references(() => courseModules.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(20),
  isPreview: boolean('is_preview').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('published'),
});

export const enrollments = pgTable('enrollments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('active'), // active | completed | revoked
  progressPercent: integer('progress_percent').notNull().default(0),
  enrolledAt: timestamp('enrolled_at').defaultNow().notNull(),
});

export const inquiries = pgTable('inquiries', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull().default(''),
  studentAge: text('student_age').notNull().default(''),
  programSlug: text('program_slug').notNull().default('general'),
  message: text('message').notNull().default(''),
  source: text('source').notNull().default('Website'), // Website | Google | Facebook | Instagram | TikTok | Referral
  status: text('status').notNull().default('New'), // New | Contacted | Follow-up | Interested | Enrolled | Closed
  assignedToEmail: text('assigned_to_email').notNull().default(''),
  followUpDate: text('follow_up_date').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  titleNe: text('title_ne').notNull().default(''),
  category: text('category').notNull().default('Parent Guides'),
  excerpt: text('excerpt').notNull(),
  content: text('content').notNull(),
  authorName: text('author_name').notNull(),
  authorUid: text('author_uid').notNull().default('system'),
  seoTitle: text('seo_title').notNull().default(''),
  metaDescription: text('meta_description').notNull().default(''),
  focusKeyword: text('focus_keyword').notNull().default(''),
  status: text('status').notNull().default('published'), // draft | pending_review | published
  publishedAt: timestamp('published_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contentRevisions = pgTable('content_revisions', {
  id: serial('id').primaryKey(),
  entityType: text('entity_type').notNull(), // program | article | settings
  entityId: text('entity_id').notNull(),
  snapshotJson: text('snapshot_json').notNull(),
  changedByUid: text('changed_by_uid').notNull(),
  changedByEmail: text('changed_by_email').notNull(),
  summary: text('summary').notNull().default('Updated record'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const pageViews = pgTable('page_views', {
  id: serial('id').primaryKey(),
  path: text('path').notNull(),
  referrer: text('referrer').notNull().default('Direct'),
  source: text('source').notNull().default('Website'),
  deviceType: text('device_type').notNull().default('Desktop'),
  sessionHash: text('session_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  beforeJson: text('before_json').notNull().default('{}'),
  afterJson: text('after_json').notNull().default('{}'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const eventsWorkshops = pgTable('events_workshops', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  eventDate: text('event_date').notNull(),
  location: text('location').notNull(),
  audience: text('audience').notNull(),
  summary: text('summary').notNull(),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const teamMembers = pgTable('team_members', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  roleTitle: text('role_title').notNull(),
  specialization: text('specialization').notNull(),
  credentials: text('credentials').notNull(),
  bio: text('bio').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').notNull(),
  organization: text('organization').notNull(),
  quote: text('quote').notNull(),
  programSlug: text('program_slug').notNull().default('abacus-mental-math'),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const faqs = pgTable('faqs', {
  id: serial('id').primaryKey(),
  question: text('question').notNull(),
  questionNe: text('question_ne').notNull().default(''),
  answer: text('answer').notNull(),
  answerNe: text('answer_ne').notNull().default(''),
  category: text('category').notNull().default('Admissions'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  valueJson: text('value_json').notNull(),
  updatedByEmail: text('updated_by_email').notNull().default('system'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const coursesRelations = relations(courses, ({ many }) => ({
  modules: many(courseModules),
  enrollments: many(enrollments),
}));

export const courseModulesRelations = relations(courseModules, ({ one, many }) => ({
  course: one(courses, {
    fields: [courseModules.courseId],
    references: [courses.id],
  }),
  lessons: many(lessons),
}));

export const lessonsRelations = relations(lessons, ({ one }) => ({
  module: one(courseModules, {
    fields: [lessons.moduleId],
    references: [courseModules.id],
  }),
}));

export const enrollmentsRelations = relations(enrollments, ({ one }) => ({
  user: one(users, {
    fields: [enrollments.userId],
    references: [users.id],
  }),
  course: one(courses, {
    fields: [enrollments.courseId],
    references: [courses.id],
  }),
}));
