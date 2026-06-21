import { NextResponse } from 'next/server';
import dbConnect from './db';
import User, { IUser } from '@/models/User';
import { getAuthUser } from './auth';

/**
 * Validates session JWT cookie and checks if user is suspended.
 * Returns the User document if authenticated and active.
 */
export async function checkAuth(): Promise<{ error: string | null; status: number; user: IUser | null }> {
  try {
    await dbConnect();
    const payload = await getAuthUser();
    
    if (!payload) {
      return { error: 'Authentication required. Please log in.', status: 401, user: null };
    }

    const user = await User.findById(payload.userId);
    if (!user) {
      return { error: 'User account not found.', status: 404, user: null };
    }

    if (user.isSuspended) {
      return { error: 'This account has been suspended by an administrator.', status: 403, user: null };
    }

    return { error: null, status: 200, user };
  } catch (error) {
    console.error('Middleware checkAuth error:', error);
    return { error: 'Internal Server Error', status: 500, user: null };
  }
}

/**
 * Validates that the active session has administrator privileges.
 */
export async function checkAdmin(): Promise<{ error: string | null; status: number; user: IUser | null }> {
  try {
    const authResult = await checkAuth();
    if (authResult.error) {
      return authResult;
    }

    if (authResult.user?.role !== 'admin') {
      return { error: 'Forbidden. Administrator privileges required.', status: 403, user: null };
    }

    return { error: null, status: 200, user: authResult.user };
  } catch (error) {
    console.error('Middleware checkAdmin error:', error);
    return { error: 'Internal Server Error', status: 500, user: null };
  }
}

// In-memory cache for IP rate limiting
const ipCache = new Map<string, { count: number; resetTime: number }>();

// Cleanup stale IP entries periodically
if (typeof window === 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [ip, data] of ipCache.entries()) {
      if (now > data.resetTime) {
        ipCache.delete(ip);
      }
    }
  }, 5 * 60 * 1000); // every 5 minutes
}

/**
 * Simple in-memory rate limiter helper for serverless/local development.
 * @param ip Unique identifier (IP address)
 * @param limit Maximum allowed hits
 * @param durationMs Reset window duration
 */
export function rateLimiter(
  ip: string,
  limit: number = 30,
  durationMs: number = 60 * 1000
): { success: boolean; count: number; resetAfterMs: number } {
  const now = Date.now();
  const cached = ipCache.get(ip);

  if (!cached) {
    ipCache.set(ip, { count: 1, resetTime: now + durationMs });
    return { success: true, count: 1, resetAfterMs: durationMs };
  }

  if (now > cached.resetTime) {
    cached.count = 1;
    cached.resetTime = now + durationMs;
    return { success: true, count: 1, resetAfterMs: durationMs };
  }

  cached.count++;
  if (cached.count > limit) {
    return { success: false, count: cached.count, resetAfterMs: cached.resetTime - now };
  }

  return { success: true, count: cached.count, resetAfterMs: cached.resetTime - now };
}

/**
 * Extracts Client IP address from request headers
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip') || '127.0.0.1';
}
