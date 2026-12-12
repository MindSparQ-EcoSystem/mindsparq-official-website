import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { and, asc, count, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  articles,
  auditLogs,
  contentRevisions,
  courseModules,
  courses,
  enrollments,
  eventsWorkshops,
  faqs,
  inquiries,
  lessons,
  pageViews,
  programs,
  siteSettings,
  teamMembers,
  testimonials,
  users,
} from './src/db/schema.ts';
import { DEFAULT_SITE_CONFIG, ensureSeeded } from './src/db/seed.ts';
import {
  ADMIN_ROLES,
  optionalAuth,
  PUBLISH_ROLES,
  requireAuth,
  requireRole,
  SEO_ROLES,
  STAFF_ROLES,
  type AuthRequest,
  type DbUser,
  type UserRole,
} from './src/middleware/auth.ts';
import {
  runHighThinkingStrategy,
  runLocalMapsAnalysis,
  runLowLatencyTask,
  runSearchVisibilityResearch,
} from './src/lib/gemini.ts';
import type { SiteConfig } from './src/types/platform.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env['PORT'] || 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

// Lightweight in-memory rate limiter for public write & AI endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

// Trusted server-only audit log writer (solves Audit §3.4: actor comes strictly from verified req.dbUser)
async function recordAuditLog(
  actor: DbUser,
  action: string,
  targetType: string,
  targetId: string,
  beforeObj: unknown = {},
  afterObj: unknown = {},
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action,
      targetType,
      targetId,
      beforeJson: JSON.stringify(beforeObj).slice(0, 4000),
      afterJson: JSON.stringify(afterObj).slice(0, 4000),
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

async function getSiteConfig(): Promise<SiteConfig> {
  await ensureSeeded();
  const rows = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'site_config'))
    .limit(1);
  if (rows.length === 0) return DEFAULT_SITE_CONFIG;
  try {
    const parsed = JSON.parse(rows[0].valueJson) as Partial<SiteConfig>;
    return {
      ...DEFAULT_SITE_CONFIG,
      ...parsed,
      sections: {
        ...DEFAULT_SITE_CONFIG.sections,
        ...(parsed.sections ?? {}),
      },
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

// Validation schemas
const inquiryCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().or(z.literal('')).optional().default(''),
  studentAge: z.string().trim().max(40).optional().default(''),
  programSlug: z.string().trim().max(80).optional().default('general'),
  message: z.string().trim().max(1500).optional().default(''),
  source: z
    .enum(['Website', 'Google', 'Facebook', 'Instagram', 'TikTok', 'Referral'])
    .optional()
    .default('Website'),
});

const inquiryUpdateSchema = z.object({
  status: z.enum(['New', 'Contacted', 'Follow-up', 'Interested', 'Enrolled', 'Closed']).optional(),
  assignedToEmail: z.string().trim().max(150).optional(),
  followUpDate: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(2000).optional(),
});

const programUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(90).optional(),
  title: z.string().trim().min(2).max(140),
  titleNe: z.string().trim().max(160).optional().default(''),
  category: z.string().trim().min(2).max(60),
  ageGroup: z.string().trim().min(2).max(60),
  duration: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(10).max(500),
  summaryNe: z.string().trim().max(500).optional().default(''),
  description: z.string().trim().min(10).max(4000),
  outcomes: z.array(z.string().trim().min(2).max(200)).max(8).optional().default([]),
  imageKey: z.string().trim().max(40).optional().default('abacus'),
  seoTitle: z.string().trim().max(120).optional().default(''),
  metaDescription: z.string().trim().max(240).optional().default(''),
  focusKeyword: z.string().trim().max(100).optional().default(''),
  status: z.enum(['draft', 'published', 'archived']).optional().default('published'),
  sortOrder: z.number().int().min(0).max(999).optional().default(10),
});

const articleUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(120).optional(),
  title: z.string().trim().min(4).max(180),
  titleNe: z.string().trim().max(200).optional().default(''),
  category: z.string().trim().min(2).max(60).optional().default('Parent Guides'),
  excerpt: z.string().trim().min(10).max(500),
  content: z.string().trim().min(20).max(15000),
  seoTitle: z.string().trim().max(120).optional().default(''),
  metaDescription: z.string().trim().max(240).optional().default(''),
  focusKeyword: z.string().trim().max(100).optional().default(''),
  status: z.enum(['draft', 'pending_review', 'published']).optional().default('draft'),
});

const trackPageViewSchema = z.object({
  path: z.string().trim().min(1).max(200),
  referrer: z.string().trim().max(200).optional().default('Direct'),
  source: z.string().trim().max(60).optional().default('Website'),
  deviceType: z.enum(['Desktop', 'Mobile', 'Tablet']).optional().default('Desktop'),
  sessionHash: z.string().trim().min(4).max(80),
});

const roleUpdateSchema = z.object({
  role: z.enum([
    'super_admin',
    'owner',
    'admin',
    'editor',
    'content_writer',
    'seo_manager',
    'teacher',
    'student',
    'parent',
  ]),
  isActive: z.boolean().optional(),
});

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Hardened HTTP Security Headers (no unsafe-eval; no X-Frame-Options so preview iframe functions)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    next();
  });

  // =========================================================================
  // SEO CRAWLER ROUTES: Dynamic robots.txt & Database-Driven sitemap.xml
  // =========================================================================
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /admin',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      '',
      'User-agent: Googlebot',
      'Allow: /',
      '',
      'User-agent: Bingbot',
      'Allow: /',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n');
    res.type('text/plain').send(body);
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      await ensureSeeded();
      const baseUrl = (process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const [pubPrograms, pubCourses, pubArticles] = await Promise.all([
        db.select().from(programs).where(eq(programs.status, 'published')).orderBy(asc(programs.sortOrder)),
        db.select().from(courses).where(eq(courses.status, 'published')),
        db.select().from(articles).where(eq(articles.status, 'published')).orderBy(desc(articles.updatedAt)),
      ]);

      const staticUrls = ['/', '/programs', '/courses', '/knowledge', '/about', '/contact'];
      const entries: string[] = [];

      for (const p of staticUrls) {
        entries.push(
          `  <url><loc>${escapeXml(`${baseUrl}${p}`)}</loc><changefreq>weekly</changefreq><priority>${p === '/' ? '1.0' : '0.8'}</priority></url>`,
        );
      }
      for (const prog of pubPrograms) {
        const lastmod = prog.updatedAt.toISOString().split('T')[0];
        entries.push(
          `  <url><loc>${escapeXml(`${baseUrl}/programs/${prog.slug}`)}</loc><lastmod>${lastmod}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`,
        );
      }
      for (const course of pubCourses) {
        const lastmod = course.updatedAt.toISOString().split('T')[0];
        entries.push(
          `  <url><loc>${escapeXml(`${baseUrl}/courses/${course.slug}`)}</loc><lastmod>${lastmod}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`,
        );
      }
      for (const art of pubArticles) {
        const lastmod = art.updatedAt.toISOString().split('T')[0];
        entries.push(
          `  <url><loc>${escapeXml(`${baseUrl}/knowledge/${art.slug}`)}</loc><lastmod>${lastmod}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`,
        );
      }

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch (error) {
      console.error('Failed to generate dynamic sitemap:', error);
      res.status(500).type('text/plain').send('Failed to generate sitemap');
    }
  });

  // =========================================================================
  // AUTH & USER PROFILE ROUTES
  // =========================================================================
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const userEnrollments = await db
        .select({
          id: enrollments.id,
          courseId: enrollments.courseId,
          status: enrollments.status,
          progressPercent: enrollments.progressPercent,
          enrolledAt: enrollments.enrolledAt,
          courseTitle: courses.title,
          courseSlug: courses.slug,
          level: courses.level,
          instructorName: courses.instructorName,
        })
        .from(enrollments)
        .innerJoin(courses, eq(enrollments.courseId, courses.id))
        .where(eq(enrollments.userId, dbUser.id));

      res.json({
        user: dbUser,
        enrollments: userEnrollments,
      });
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      res.status(500).json({ error: 'Unable to load account profile.' });
    }
  });

  // =========================================================================
  // PUBLIC CATALOG & SITE CONFIG ROUTES (Read-Only from Cloud SQL)
  // =========================================================================
  app.get('/api/public/bootstrap', async (_req, res) => {
    try {
      await ensureSeeded();
      const [
        config,
        pubPrograms,
        pubCourses,
        pubArticles,
        pubEvents,
        team,
        pubTestimonials,
        faqList,
      ] = await Promise.all([
        getSiteConfig(),
        db.select().from(programs).where(eq(programs.status, 'published')).orderBy(asc(programs.sortOrder)),
        db.select().from(courses).where(eq(courses.status, 'published')).orderBy(asc(courses.id)),
        db.select().from(articles).where(eq(articles.status, 'published')).orderBy(desc(articles.updatedAt)),
        db.select().from(eventsWorkshops).where(eq(eventsWorkshops.status, 'published')).orderBy(asc(eventsWorkshops.id)),
        db.select().from(teamMembers).orderBy(asc(teamMembers.sortOrder)),
        db.select().from(testimonials).where(eq(testimonials.isPublished, true)).orderBy(desc(testimonials.createdAt)),
        db.select().from(faqs).orderBy(asc(faqs.sortOrder)),
      ]);

      res.json({
        config,
        programs: pubPrograms.map((p) => ({
          ...p,
          outcomes: JSON.parse(p.outcomesJson || '[]') as string[],
        })),
        courses: pubCourses,
        articles: pubArticles,
        events: pubEvents,
        team,
        testimonials: pubTestimonials,
        faqs: faqList,
      });
    } catch (error) {
      console.error('Public bootstrap query failed:', error);
      res.status(500).json({ error: 'Unable to load MindSparQ catalog right now.' });
    }
  });

  // =========================================================================
  // LMS COURSE & LESSON AUTHORIZATION (Audit §3.3 Hardened Server-Side Gate)
  // =========================================================================
  app.get('/api/courses/:slug', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const slug = String(req.params['slug'] || '').trim();
      const foundCourses = await db.select().from(courses).where(eq(courses.slug, slug)).limit(1);
      if (foundCourses.length === 0) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }

      const course = foundCourses[0];
      const viewer = req.dbUser;
      const isPrivilegedStaff = Boolean(
        viewer && ['super_admin', 'owner', 'admin', 'teacher'].includes(viewer.role),
      );

      let activeEnrollment: { id: number; status: string; progressPercent: number } | null = null;
      if (viewer) {
        const rows = await db
          .select({
            id: enrollments.id,
            status: enrollments.status,
            progressPercent: enrollments.progressPercent,
          })
          .from(enrollments)
          .where(and(eq(enrollments.userId, viewer.id), eq(enrollments.courseId, course.id)))
          .limit(1);
        if (rows.length > 0 && ['active', 'completed'].includes(rows[0].status)) {
          activeEnrollment = rows[0];
        }
      }

      const modules = await db
        .select()
        .from(courseModules)
        .where(eq(courseModules.courseId, course.id))
        .orderBy(asc(courseModules.sortOrder));

      const moduleIds = modules.map((m) => m.id);
      const allLessons =
        moduleIds.length > 0
          ? await db
              .select()
              .from(lessons)
              .where(eq(lessons.status, 'published'))
              .orderBy(asc(lessons.sortOrder))
          : [];

      const enrichedModules = modules.map((mod) => ({
        ...mod,
        lessons: allLessons
          .filter((l) => l.moduleId === mod.id)
          .map((l) => {
            // Strict server-side authorization (Audit §3.3):
            // Preview lessons -> open; Free courses -> open; Paid/Private -> requires active enrollment or staff role
            const canReadContent =
              l.isPreview ||
              course.accessType === 'free' ||
              isPrivilegedStaff ||
              Boolean(activeEnrollment);

            return {
              id: l.id,
              moduleId: l.moduleId,
              title: l.title,
              content: canReadContent ? l.content : null,
              durationMinutes: l.durationMinutes,
              isPreview: l.isPreview,
              locked: !canReadContent,
              sortOrder: l.sortOrder,
              status: l.status,
            };
          }),
      }));

      res.json({
        course: {
          ...course,
          enrolled: Boolean(activeEnrollment),
          progressPercent: activeEnrollment?.progressPercent ?? 0,
          modules: enrichedModules,
        },
      });
    } catch (error) {
      console.error('Failed to fetch course details:', error);
      res.status(500).json({ error: 'Unable to load course lessons.' });
    }
  });

  // Self-enrollment ONLY for FREE courses; Paid/Private courses require admin/staff enrollment grant
  app.post('/api/courses/:slug/enroll', requireAuth, async (req: AuthRequest, res) => {
    try {
      const slug = String(req.params['slug'] || '').trim();
      const found = await db.select().from(courses).where(eq(courses.slug, slug)).limit(1);
      if (found.length === 0) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }
      const course = found[0];
      const viewer = req.dbUser!;

      if (course.accessType !== 'free' && !ADMIN_ROLES.includes(viewer.role)) {
        res.status(403).json({
          error:
            'Paid and private courses require admission confirmation by MindSparQ staff. Submit an Admission Inquiry and our team will activate your enrollment.',
        });
        return;
      }

      const existing = await db
        .select()
        .from(enrollments)
        .where(and(eq(enrollments.userId, viewer.id), eq(enrollments.courseId, course.id)))
        .limit(1);

      if (existing.length > 0) {
        res.json({ enrollment: existing[0], message: 'Already enrolled in this course.' });
        return;
      }

      const [created] = await db
        .insert(enrollments)
        .values({
          userId: viewer.id,
          courseId: course.id,
          status: 'active',
          progressPercent: 10,
        })
        .returning();

      await recordAuditLog(viewer, 'course.enroll', 'course', String(course.id), {}, {
        courseSlug: course.slug,
        accessType: course.accessType,
      });

      res.status(201).json({ enrollment: created });
    } catch (error) {
      console.error('Course enrollment error:', error);
      res.status(500).json({ error: 'Unable to enroll in course.' });
    }
  });

  // =========================================================================
  // REAL CONTACT FORM -> POSTGRESQL CRM INQUIRY (Solves Audit §3.1)
  // =========================================================================
  app.post('/api/inquiries', rateLimit(15, 60_000), async (req, res) => {
    try {
      const parsed = inquiryCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please fill in your full name and valid phone number.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const data = parsed.data;
      const [created] = await db
        .insert(inquiries)
        .values({
          fullName: data.fullName,
          phone: data.phone,
          email: data.email,
          studentAge: data.studentAge,
          programSlug: data.programSlug,
          message: data.message,
          source: data.source,
          status: 'New',
        })
        .returning();

      res.status(201).json({
        inquiry: created,
        message: 'Your inquiry has been saved to our admissions desk. Our coordinator will contact you shortly.',
      });
    } catch (error) {
      console.error('Inquiry submission failed:', error);
      res.status(500).json({ error: 'Unable to save inquiry right now. Please try again.' });
    }
  });

  // =========================================================================
  // REAL PAGE VIEW ANALYTICS TRACKER (Solves Audit §3.2 — Zero Fake Baselines)
  // =========================================================================
  app.post('/api/analytics/track', rateLimit(60, 60_000), async (req, res) => {
    try {
      const parsed = trackPageViewSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid page view payload.' });
        return;
      }
      await db.insert(pageViews).values({
        path: parsed.data.path,
        referrer: parsed.data.referrer,
        source: parsed.data.source,
        deviceType: parsed.data.deviceType,
        sessionHash: parsed.data.sessionHash,
      });
      res.status(201).json({ recorded: true });
    } catch (error) {
      console.error('Page view tracking failed:', error);
      res.status(500).json({ error: 'Analytics tracking failed.' });
    }
  });

  // =========================================================================
  // ADMIN CONTROL CENTER ROUTES (Strict Server-Side RBAC)
  // =========================================================================

  // Dashboard Real Analytics Summary (100% live PostgreSQL aggregates)
  app.get('/api/admin/analytics', requireAuth, requireRole(STAFF_ROLES), async (_req, res) => {
    try {
      await ensureSeeded();
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const [
        totalVisitsRes,
        todayVisitsRes,
        weeklyVisitsRes,
        monthlyVisitsRes,
        uniqueSessionsRes,
        topPagesRows,
        sourceRows,
        deviceRows,
        allInquiries,
        pendingArticlesRes,
        pubProgramsRes,
        pubCoursesRes,
        usersCountRes,
      ] = await Promise.all([
        db.select({ total: count() }).from(pageViews),
        db.select({ total: count() }).from(pageViews).where(gte(pageViews.createdAt, startOfToday)),
        db.select({ total: count() }).from(pageViews).where(gte(pageViews.createdAt, sevenDaysAgo)),
        db.select({ total: count() }).from(pageViews).where(gte(pageViews.createdAt, thirtyDaysAgo)),
        db.select({ total: sql<number>`count(distinct ${pageViews.sessionHash})` }).from(pageViews),
        db
          .select({ path: pageViews.path, views: count() })
          .from(pageViews)
          .groupBy(pageViews.path)
          .orderBy(desc(count()))
          .limit(8),
        db
          .select({ source: pageViews.source, views: count() })
          .from(pageViews)
          .groupBy(pageViews.source)
          .orderBy(desc(count())),
        db
          .select({ device: pageViews.deviceType, views: count() })
          .from(pageViews)
          .groupBy(pageViews.deviceType)
          .orderBy(desc(count())),
        db.select().from(inquiries),
        db.select({ total: count() }).from(articles).where(eq(articles.status, 'pending_review')),
        db.select({ total: count() }).from(programs).where(eq(programs.status, 'published')),
        db.select({ total: count() }).from(courses).where(eq(courses.status, 'published')),
        db.select({ total: count() }).from(users),
      ]);

      const totalVisits = Number(totalVisitsRes[0]?.total ?? 0);
      const totalInquiries = allInquiries.length;
      const enrolledCount = allInquiries.filter((i) => i.status === 'Enrolled').length;
      const conversionRate =
        totalVisits > 0 ? Number(((totalInquiries / totalVisits) * 100).toFixed(2)) : 0;

      const progCounts = new Map<string, number>();
      const statusCounts = new Map<string, number>();
      for (const inq of allInquiries) {
        progCounts.set(inq.programSlug, (progCounts.get(inq.programSlug) ?? 0) + 1);
        statusCounts.set(inq.status, (statusCounts.get(inq.status) ?? 0) + 1);
      }

      res.json({
        totalVisits,
        todayVisits: Number(todayVisitsRes[0]?.total ?? 0),
        weeklyVisits: Number(weeklyVisitsRes[0]?.total ?? 0),
        monthlyVisits: Number(monthlyVisitsRes[0]?.total ?? 0),
        uniqueSessions: Number(uniqueSessionsRes[0]?.total ?? 0),
        totalInquiries,
        enrolledCount,
        conversionRate,
        topPages: topPagesRows.map((r) => ({ path: r.path, views: Number(r.views) })),
        trafficSources: sourceRows.map((r) => ({ source: r.source, views: Number(r.views) })),
        deviceBreakdown: deviceRows.map((r) => ({ device: r.device, views: Number(r.views) })),
        inquiriesByProgram: Array.from(progCounts.entries()).map(([programSlug, c]) => ({
          programSlug,
          count: c,
        })),
        inquiriesByStatus: Array.from(statusCounts.entries()).map(([status, c]) => ({
          status,
          count: c,
        })),
        pendingArticles: Number(pendingArticlesRes[0]?.total ?? 0),
        publishedPrograms: Number(pubProgramsRes[0]?.total ?? 0),
        publishedCourses: Number(pubCoursesRes[0]?.total ?? 0),
        activeUsers: Number(usersCountRes[0]?.total ?? 0),
      });
    } catch (error) {
      console.error('Admin analytics fetch failed:', error);
      res.status(500).json({ error: 'Unable to compute real analytics.' });
    }
  });

  // CRM & Leads Management
  app.get('/api/admin/inquiries', requireAuth, requireRole(STAFF_ROLES), async (_req, res) => {
    try {
      const rows = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt));
      res.json({ inquiries: rows });
    } catch (error) {
      console.error('Failed to load inquiries:', error);
      res.status(500).json({ error: 'Unable to load inquiries.' });
    }
  });

  app.patch('/api/admin/inquiries/:id', requireAuth, requireRole(STAFF_ROLES), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid inquiry ID.' });
        return;
      }
      const parsed = inquiryUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid lead update fields.' });
        return;
      }

      const existing = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1);
      if (existing.length === 0) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }

      const [updated] = await db
        .update(inquiries)
        .set({
          ...parsed.data,
          updatedAt: new Date(),
        })
        .where(eq(inquiries.id, id))
        .returning();

      await recordAuditLog(req.dbUser!, 'inquiry.update', 'inquiry', String(id), existing[0], updated);
      res.json({ inquiry: updated });
    } catch (error) {
      console.error('Failed to update inquiry:', error);
      res.status(500).json({ error: 'Unable to update inquiry.' });
    }
  });

  // Programs CMS + Revisions
  app.get('/api/admin/programs', requireAuth, requireRole(STAFF_ROLES), async (_req, res) => {
    try {
      await ensureSeeded();
      const rows = await db.select().from(programs).orderBy(asc(programs.sortOrder));
      res.json({
        programs: rows.map((p) => ({
          ...p,
          outcomes: JSON.parse(p.outcomesJson || '[]') as string[],
        })),
      });
    } catch (error) {
      console.error('Failed to fetch admin programs:', error);
      res.status(500).json({ error: 'Unable to load programs.' });
    }
  });

  app.post('/api/admin/programs', requireAuth, requireRole(PUBLISH_ROLES), async (req: AuthRequest, res) => {
    try {
      const parsed = programUpsertSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid program fields.', details: parsed.error.flatten().fieldErrors });
        return;
      }
      const data = parsed.data;
      const slug = data.slug ? slugify(data.slug) : slugify(data.title);
      const [created] = await db
        .insert(programs)
        .values({
          slug,
          title: data.title,
          titleNe: data.titleNe,
          category: data.category,
          ageGroup: data.ageGroup,
          duration: data.duration,
          summary: data.summary,
          summaryNe: data.summaryNe,
          description: data.description,
          outcomesJson: JSON.stringify(data.outcomes),
          imageKey: data.imageKey,
          seoTitle: data.seoTitle || `${data.title} | MindSparQ Butwal`,
          metaDescription: data.metaDescription || data.summary.slice(0, 155),
          focusKeyword: data.focusKeyword,
          status: data.status,
          sortOrder: data.sortOrder,
        })
        .returning();

      await recordAuditLog(req.dbUser!, 'program.create', 'program', String(created.id), {}, created);
      res.status(201).json({
        program: { ...created, outcomes: JSON.parse(created.outcomesJson || '[]') },
      });
    } catch (error) {
      console.error('Create program failed:', error);
      res.status(500).json({ error: 'Unable to create program (slug may already exist).' });
    }
  });

  app.put('/api/admin/programs/:id', requireAuth, requireRole(SEO_ROLES), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid program ID.' });
        return;
      }
      const parsed = programUpsertSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid program update payload.' });
        return;
      }

      const existing = await db.select().from(programs).where(eq(programs.id, id)).limit(1);
      if (existing.length === 0) {
        res.status(404).json({ error: 'Program not found.' });
        return;
      }

      // Save revision snapshot before mutating
      await db.insert(contentRevisions).values({
        entityType: 'program',
        entityId: String(id),
        snapshotJson: JSON.stringify(existing[0]),
        changedByUid: req.dbUser!.uid,
        changedByEmail: req.dbUser!.email,
        summary: `Updated program "${existing[0].title}"`,
      });

      const d = parsed.data;
      const updatePayload: Partial<typeof programs.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (d.title !== undefined) updatePayload.title = d.title;
      if (d.titleNe !== undefined) updatePayload.titleNe = d.titleNe;
      if (d.category !== undefined) updatePayload.category = d.category;
      if (d.ageGroup !== undefined) updatePayload.ageGroup = d.ageGroup;
      if (d.duration !== undefined) updatePayload.duration = d.duration;
      if (d.summary !== undefined) updatePayload.summary = d.summary;
      if (d.summaryNe !== undefined) updatePayload.summaryNe = d.summaryNe;
      if (d.description !== undefined) updatePayload.description = d.description;
      if (d.outcomes !== undefined) updatePayload.outcomesJson = JSON.stringify(d.outcomes);
      if (d.seoTitle !== undefined) updatePayload.seoTitle = d.seoTitle;
      if (d.metaDescription !== undefined) updatePayload.metaDescription = d.metaDescription;
      if (d.focusKeyword !== undefined) updatePayload.focusKeyword = d.focusKeyword;
      if (d.status !== undefined && PUBLISH_ROLES.includes(req.dbUser!.role)) {
        updatePayload.status = d.status;
      }

      const [updated] = await db
        .update(programs)
        .set(updatePayload)
        .where(eq(programs.id, id))
        .returning();

      await recordAuditLog(req.dbUser!, 'program.update', 'program', String(id), existing[0], updated);
      res.json({
        program: { ...updated, outcomes: JSON.parse(updated.outcomesJson || '[]') },
      });
    } catch (error) {
      console.error('Update program failed:', error);
      res.status(500).json({ error: 'Unable to update program.' });
    }
  });

  // Blog / Knowledge Center CMS with Role-Based Editorial Approval (Audit §2.E)
  app.get('/api/admin/articles', requireAuth, requireRole(STAFF_ROLES), async (_req, res) => {
    try {
      const rows = await db.select().from(articles).orderBy(desc(articles.updatedAt));
      res.json({ articles: rows });
    } catch (error) {
      console.error('Failed to load admin articles:', error);
      res.status(500).json({ error: 'Unable to load articles.' });
    }
  });

  app.post('/api/admin/articles', requireAuth, requireRole(STAFF_ROLES), async (req: AuthRequest, res) => {
    try {
      const parsed = articleUpsertSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid article data.', details: parsed.error.flatten().fieldErrors });
        return;
      }
      const data = parsed.data;
      const canPublish = PUBLISH_ROLES.includes(req.dbUser!.role);
      // Content writers cannot publish directly without Owner/Admin/Editor approval
      const effectiveStatus =
        data.status === 'published' && !canPublish ? 'pending_review' : data.status;

      const slug = data.slug ? slugify(data.slug) : `${slugify(data.title)}-${Date.now().toString().slice(-4)}`;
      const [created] = await db
        .insert(articles)
        .values({
          slug,
          title: data.title,
          titleNe: data.titleNe,
          category: data.category,
          excerpt: data.excerpt,
          content: data.content,
          authorName: req.dbUser!.displayName || req.dbUser!.email,
          authorUid: req.dbUser!.uid,
          seoTitle: data.seoTitle || data.title.slice(0, 60),
          metaDescription: data.metaDescription || data.excerpt.slice(0, 155),
          focusKeyword: data.focusKeyword,
          status: effectiveStatus,
          publishedAt: effectiveStatus === 'published' ? new Date() : null,
        })
        .returning();

      await recordAuditLog(req.dbUser!, 'article.create', 'article', String(created.id), {}, {
        title: created.title,
        status: created.status,
      });

      res.status(201).json({ article: created });
    } catch (error) {
      console.error('Failed to create article:', error);
      res.status(500).json({ error: 'Unable to create article.' });
    }
  });

  app.put('/api/admin/articles/:id', requireAuth, requireRole(STAFF_ROLES), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid article ID.' });
        return;
      }
      const parsed = articleUpsertSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid article fields.' });
        return;
      }
      const existing = await db.select().from(articles).where(eq(articles.id, id)).limit(1);
      if (existing.length === 0) {
        res.status(404).json({ error: 'Article not found.' });
        return;
      }

      const d = parsed.data;
      const canPublish = PUBLISH_ROLES.includes(req.dbUser!.role);
      if (d.status === 'published' && !canPublish) {
        res.status(403).json({
          error: 'Content writers must submit articles for Owner/Editor approval before publishing.',
        });
        return;
      }

      await db.insert(contentRevisions).values({
        entityType: 'article',
        entityId: String(id),
        snapshotJson: JSON.stringify(existing[0]),
        changedByUid: req.dbUser!.uid,
        changedByEmail: req.dbUser!.email,
        summary: `Updated article "${existing[0].title}"`,
      });

      const [updated] = await db
        .update(articles)
        .set({
          ...d,
          publishedAt: d.status === 'published' ? existing[0].publishedAt ?? new Date() : existing[0].publishedAt,
          updatedAt: new Date(),
        })
        .where(eq(articles.id, id))
        .returning();

      await recordAuditLog(req.dbUser!, 'article.update', 'article', String(id), {
        status: existing[0].status,
        title: existing[0].title,
      }, {
        status: updated.status,
        title: updated.title,
      });

      res.json({ article: updated });
    } catch (error) {
      console.error('Failed to update article:', error);
      res.status(500).json({ error: 'Unable to update article.' });
    }
  });

  // Revisions & One-Click Rollback
  app.get('/api/admin/revisions', requireAuth, requireRole(STAFF_ROLES), async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(contentRevisions)
        .orderBy(desc(contentRevisions.createdAt))
        .limit(40);
      res.json({ revisions: rows });
    } catch (error) {
      console.error('Failed to load revisions:', error);
      res.status(500).json({ error: 'Unable to load revision history.' });
    }
  });

  app.post('/api/admin/revisions/:id/restore', requireAuth, requireRole(PUBLISH_ROLES), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      const rows = await db.select().from(contentRevisions).where(eq(contentRevisions.id, id)).limit(1);
      if (rows.length === 0) {
        res.status(404).json({ error: 'Revision not found.' });
        return;
      }
      const rev = rows[0];
      const snapshot = JSON.parse(rev.snapshotJson);

      if (rev.entityType === 'article') {
        await db
          .update(articles)
          .set({
            title: snapshot.title,
            titleNe: snapshot.titleNe ?? '',
            excerpt: snapshot.excerpt,
            content: snapshot.content,
            seoTitle: snapshot.seoTitle ?? '',
            metaDescription: snapshot.metaDescription ?? '',
            focusKeyword: snapshot.focusKeyword ?? '',
            updatedAt: new Date(),
          })
          .where(eq(articles.id, Number(rev.entityId)));
      } else if (rev.entityType === 'program') {
        await db
          .update(programs)
          .set({
            title: snapshot.title,
            titleNe: snapshot.titleNe ?? '',
            summary: snapshot.summary,
            summaryNe: snapshot.summaryNe ?? '',
            description: snapshot.description,
            seoTitle: snapshot.seoTitle ?? '',
            metaDescription: snapshot.metaDescription ?? '',
            focusKeyword: snapshot.focusKeyword ?? '',
            updatedAt: new Date(),
          })
          .where(eq(programs.id, Number(rev.entityId)));
      } else if (rev.entityType === 'settings') {
        await db
          .update(siteSettings)
          .set({
            valueJson: JSON.stringify(snapshot),
            updatedByEmail: req.dbUser!.email,
            updatedAt: new Date(),
          })
          .where(eq(siteSettings.key, 'site_config'));
      }

      await recordAuditLog(req.dbUser!, 'revision.restore', rev.entityType, rev.entityId, {}, { revisionId: id });
      res.json({ restored: true, entityType: rev.entityType, entityId: rev.entityId });
    } catch (error) {
      console.error('Revision restore failed:', error);
      res.status(500).json({ error: 'Unable to restore revision.' });
    }
  });

  // Site Builder / Canonical NAP / Section Visibility Settings
  app.put('/api/admin/settings', requireAuth, requireRole(ADMIN_ROLES), async (req: AuthRequest, res) => {
    try {
      const beforeConfig = await getSiteConfig();
      const incoming = req.body as Partial<SiteConfig>;
      const merged: SiteConfig = {
        ...beforeConfig,
        ...incoming,
        sections: {
          ...beforeConfig.sections,
          ...(incoming.sections ?? {}),
        },
      };

      await db.insert(contentRevisions).values({
        entityType: 'settings',
        entityId: 'site_config',
        snapshotJson: JSON.stringify(beforeConfig),
        changedByUid: req.dbUser!.uid,
        changedByEmail: req.dbUser!.email,
        summary: 'Updated Website & Institutional NAP Settings',
      });

      await db
        .insert(siteSettings)
        .values({
          key: 'site_config',
          valueJson: JSON.stringify(merged),
          updatedByEmail: req.dbUser!.email,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: {
            valueJson: JSON.stringify(merged),
            updatedByEmail: req.dbUser!.email,
            updatedAt: new Date(),
          },
        });

      await recordAuditLog(req.dbUser!, 'settings.update', 'site_config', 'site_config', beforeConfig, merged);
      res.json({ config: merged });
    } catch (error) {
      console.error('Failed to save site settings:', error);
      res.status(500).json({ error: 'Unable to save site settings.' });
    }
  });

  // Staff, Roles, Enrollments & Audit Logs Management
  app.get('/api/admin/users', requireAuth, requireRole(ADMIN_ROLES), async (_req, res) => {
    try {
      const [userRows, enrollmentRows, courseRows] = await Promise.all([
        db.select().from(users).orderBy(desc(users.createdAt)),
        db.select().from(enrollments),
        db.select({ id: courses.id, title: courses.title, slug: courses.slug, accessType: courses.accessType }).from(courses),
      ]);
      res.json({ users: userRows, enrollments: enrollmentRows, courses: courseRows });
    } catch (error) {
      console.error('Failed to list users:', error);
      res.status(500).json({ error: 'Unable to load users.' });
    }
  });

  app.patch('/api/admin/users/:id/role', requireAuth, requireRole(['super_admin', 'owner', 'admin']), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      const parsed = roleUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid role specification.' });
        return;
      }
      const existing = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (existing.length === 0) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      // Prevent accidental self-lockout for the sole owner
      if (existing[0].id === req.dbUser!.id && parsed.data.role !== req.dbUser!.role) {
        res.status(400).json({ error: 'You cannot downgrade your own active owner/admin role.' });
        return;
      }

      const [updated] = await db
        .update(users)
        .set({
          role: parsed.data.role as UserRole,
          isActive: parsed.data.isActive ?? existing[0].isActive,
        })
        .where(eq(users.id, id))
        .returning();

      await recordAuditLog(req.dbUser!, 'user.role_change', 'user', String(id), {
        role: existing[0].role,
        isActive: existing[0].isActive,
      }, {
        role: updated.role,
        isActive: updated.isActive,
      });

      res.json({ user: updated });
    } catch (error) {
      console.error('Failed to update user role:', error);
      res.status(500).json({ error: 'Unable to update user role.' });
    }
  });

  // Admin grant/revoke course enrollment (for paid/private LMS courses)
  app.post('/api/admin/enrollments', requireAuth, requireRole(['super_admin', 'owner', 'admin', 'teacher']), async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        userId: z.number().int().positive(),
        courseId: z.number().int().positive(),
        status: z.enum(['active', 'completed', 'revoked']).default('active'),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid enrollment payload.' });
        return;
      }

      const existing = await db
        .select()
        .from(enrollments)
        .where(and(eq(enrollments.userId, parsed.data.userId), eq(enrollments.courseId, parsed.data.courseId)))
        .limit(1);

      let result;
      if (existing.length > 0) {
        const [updated] = await db
          .update(enrollments)
          .set({ status: parsed.data.status })
          .where(eq(enrollments.id, existing[0].id))
          .returning();
        result = updated;
      } else {
        const [created] = await db
          .insert(enrollments)
          .values({
            userId: parsed.data.userId,
            courseId: parsed.data.courseId,
            status: parsed.data.status,
            progressPercent: 0,
          })
          .returning();
        result = created;
      }

      await recordAuditLog(req.dbUser!, 'enrollment.upsert', 'enrollment', String(result.id), {}, parsed.data);
      res.json({ enrollment: result });
    } catch (error) {
      console.error('Failed to update enrollment:', error);
      res.status(500).json({ error: 'Unable to update enrollment.' });
    }
  });

  app.get('/api/admin/audit-logs', requireAuth, requireRole(ADMIN_ROLES), async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(60);
      res.json({ logs: rows });
    } catch (error) {
      console.error('Failed to load audit logs:', error);
      res.status(500).json({ error: 'Unable to load audit logs.' });
    }
  });

  // =========================================================================
  // GEMINI AI MANAGEMENT CENTER (Server-Side Only, Human Approval Gate)
  // =========================================================================
  app.post('/api/ai/quick', requireAuth, requireRole(STAFF_ROLES), rateLimit(20, 60_000), async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        taskType: z.enum(['translate', 'grammar', 'faq', 'alt_text', 'lead_reply']),
        inputText: z.string().trim().min(3).max(4000),
        extraContext: z.string().trim().max(1000).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please provide input text for the AI assistant.' });
        return;
      }
      const result = await runLowLatencyTask(
        parsed.data.taskType,
        parsed.data.inputText,
        parsed.data.extraContext,
      );
      await recordAuditLog(req.dbUser!, `ai.quick.${parsed.data.taskType}`, 'ai_assistant', result.model, {}, {
        chars: parsed.data.inputText.length,
      });
      res.json(result);
    } catch (error: unknown) {
      console.error('Gemini quick task error:', error);
      const message = error instanceof Error ? error.message : 'AI request failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/deep-strategy', requireAuth, requireRole(STAFF_ROLES), rateLimit(10, 60_000), async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        taskType: z.enum(['seo_article', 'schema_audit', 'content_quality', 'growth_strategy']),
        promptInput: z.string().trim().min(5).max(5000),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please provide a detailed prompt for strategic analysis.' });
        return;
      }
      const config = await getSiteConfig();
      const siteContext = `Organization: ${config.organizationName}\nAddress: ${config.address}, ${config.city}, ${config.province}\nPhone: ${config.phone}\nEmail: ${config.email}\nPrograms: Abacus, Vedic Math, AI Coding for Kids, Robotics & STEM, Drone Training, DMIT Assessment, Handwriting, Public Speaking, Teacher Training.`;

      const result = await runHighThinkingStrategy(
        parsed.data.taskType,
        parsed.data.promptInput,
        siteContext,
      );
      await recordAuditLog(req.dbUser!, `ai.deep.${parsed.data.taskType}`, 'ai_assistant', result.model, {}, {
        chars: parsed.data.promptInput.length,
      });
      res.json(result);
    } catch (error: unknown) {
      console.error('Gemini deep strategy error:', error);
      const message = error instanceof Error ? error.message : 'Strategic AI analysis failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/search-visibility', requireAuth, requireRole(STAFF_ROLES), rateLimit(10, 60_000), async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        query: z.string().trim().min(3).max(300),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Enter a search query or keyword to analyze.' });
        return;
      }
      const config = await getSiteConfig();
      const siteContext = `${config.organizationName} at ${config.address}, ${config.city}, ${config.province}`;
      const result = await runSearchVisibilityResearch(parsed.data.query, siteContext);
      await recordAuditLog(req.dbUser!, 'ai.search_visibility', 'seo', parsed.data.query, {}, {
        citations: result.citations.length,
      });
      res.json(result);
    } catch (error: unknown) {
      console.error('Gemini Search Grounding error:', error);
      const message = error instanceof Error ? error.message : 'Search visibility analysis failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/local-maps', requireAuth, requireRole(STAFF_ROLES), rateLimit(10, 60_000), async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        query: z.string().trim().min(3).max(300),
        latitude: z.number().min(-90).max(90).optional(),
        longitude: z.number().min(-180).max(180).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Enter a local area query to analyze with Google Maps.' });
        return;
      }
      const config = await getSiteConfig();
      const result = await runLocalMapsAnalysis(
        parsed.data.query,
        parsed.data.latitude ?? config.latitude,
        parsed.data.longitude ?? config.longitude,
      );
      await recordAuditLog(req.dbUser!, 'ai.local_maps', 'local_seo', parsed.data.query, {}, {
        placesFound: result.citations.length,
      });
      res.json(result);
    } catch (error: unknown) {
      console.error('Gemini Maps Grounding error:', error);
      const message = error instanceof Error ? error.message : 'Google Maps grounding request failed.';
      res.status(500).json({ error: message });
    }
  });

  // =========================================================================
  // VITE DEV MIDDLEWARE / PRODUCTION STATIC HANDLER
  // =========================================================================
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MindSparQ Digital Platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MindSparQ server:', err);
  process.exit(1);
});
