import type { NextFunction, Request, Response } from 'express';
import { getTodayUtcDate, PLAN_LIMITS } from './db.ts';
import type { AuthenticatedRequest } from './auth.ts';

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function createRateLimiter(options: { keyPrefix: string; windowMs: number; maxRequests: number }) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;
    const identity = authReq.authUser?.id ?? req.ip ?? 'anonymous';
    const key = `${options.keyPrefix}:${identity}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retrySeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.status(429).json({
        error: `Too many requests. Please wait ${retrySeconds} seconds before trying again.`,
      });
      return;
    }

    existing.count += 1;
    next();
  };
}

export function enforceDailyAiQuota(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const today = getTodayUtcDate();
  const used = user.daily_ai_date === today ? user.daily_ai_count : 0;
  const limits = PLAN_LIMITS[user.plan] ?? PLAN_LIMITS.free;

  if (used >= limits.dailyAiGenerations) {
    res.status(429).json({
      error: `Daily AI generation limit reached (${used}/${limits.dailyAiGenerations} on ${limits.label}). Limits reset daily at 00:00 UTC.`,
      usage: { used, limit: limits.dailyAiGenerations, plan: user.plan },
    });
    return;
  }

  next();
}
