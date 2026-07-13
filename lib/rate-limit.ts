/**
 * Rate Limiter for API Routes
 * @module lib/rate-limit
 */

import { NextResponse } from 'next/server';

const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;

/**
 * Checks if a given IP address has exceeded the rate limit.
 * @param ip The IP address of the client
 * @returns A NextResponse with a 429 status code if the limit is exceeded, or null if allowed.
 */
export function checkRateLimit(ip: string): NextResponse | null {
  if (ip === 'unknown') {
    return null;
  }

  const now = Date.now();
  const timestamps = rateLimitMap.get(ip) ?? [];
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recentTimestamps = timestamps.filter((ts) => ts > windowStart);

  if (recentTimestamps.length >= RATE_LIMIT) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down operational queries.' },
      { status: 429 },
    );
  }

  recentTimestamps.push(now);
  rateLimitMap.set(ip, recentTimestamps);
  return null;
}
