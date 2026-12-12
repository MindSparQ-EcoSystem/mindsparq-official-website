import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { count, eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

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

export const STAFF_ROLES: UserRole[] = [
  'super_admin',
  'owner',
  'admin',
  'editor',
  'content_writer',
  'seo_manager',
  'teacher',
];

export const ADMIN_ROLES: UserRole[] = ['super_admin', 'owner', 'admin'];
export const PUBLISH_ROLES: UserRole[] = ['super_admin', 'owner', 'admin', 'editor'];
export const SEO_ROLES: UserRole[] = ['super_admin', 'owner', 'admin', 'seo_manager', 'editor'];

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  role: UserRole;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUser;
}

export async function syncFirebaseUser(decoded: DecodedIdToken): Promise<DbUser> {
  const uid = decoded.uid;
  const email = (decoded.email ?? '').toLowerCase();
  const displayName = decoded.name ?? (email ? email.split('@')[0] : 'MindSparQ Member');
  const photoUrl = decoded.picture ?? '';

  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email,
          displayName,
          photoUrl,
          lastLoginAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      const row = updated[0];
      return {
        id: row.id,
        uid: row.uid,
        email: row.email,
        displayName: row.displayName,
        photoUrl: row.photoUrl,
        role: row.role as UserRole,
        isActive: row.isActive,
      };
    }

    // Bootstrap first-ever authenticated user as owner in the database (no hardcoded frontend email list)
    const [{ total }] = await db.select({ total: count() }).from(users);
    const assignedRole: UserRole = Number(total) === 0 ? 'owner' : 'student';

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName,
        photoUrl,
        role: assignedRole,
        isActive: true,
        lastLoginAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName,
          photoUrl,
          lastLoginAt: new Date(),
        },
      })
      .returning();

    const row = inserted[0];
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      displayName: row.displayName,
      photoUrl: row.photoUrl,
      role: row.role as UserRole,
      isActive: row.isActive,
    };
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const dbUser = await syncFirebaseUser(decoded);
    if (!dbUser.isActive) {
      res.status(403).json({ error: 'This account has been deactivated by an administrator.' });
      return;
    }
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        req.user = decoded;
        const dbUser = await syncFirebaseUser(decoded);
        if (dbUser.isActive) {
          req.dbUser = dbUser;
        }
      } catch {
        // Proceed as unauthenticated guest for public/preview endpoints
      }
    }
  }
  next();
};

export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.dbUser.role)) {
      res.status(403).json({
        error: `Access restricted. Required role: ${allowedRoles.join(', ')}.`,
      });
      return;
    }
    next();
  };
};
