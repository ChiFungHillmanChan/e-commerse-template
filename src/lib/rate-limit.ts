import { NextResponse } from 'next/server'

interface RateLimitEntry {
  count: number
  resetAt: number
}

const store = new Map<string, RateLimitEntry>()

// Clean expired entries lazily on each call (no setInterval — safe for serverless)
function cleanExpired() {
  const now = Date.now()
  for (const [key, entry] of store) {
    if (now > entry.resetAt) store.delete(key)
  }
}

export function rateLimit(
  ip: string,
  route: string,
  limit: number,
  windowMs: number = 60_000
): NextResponse | null {
  cleanExpired()
  const key = `${ip}:${route}`
  const now = Date.now()
  const entry = store.get(key)

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return null
  }

  if (entry.count >= limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000)
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      {
        status: 429,
        headers: { 'Retry-After': String(retryAfter) },
      }
    )
  }

  entry.count++
  return null
}

// Pre-configured limiters for common routes
export const RATE_LIMITS = {
  orders: { limit: 10, windowMs: 60_000 },
  payments: { limit: 20, windowMs: 60_000 },
  admin: { limit: 60, windowMs: 60_000 },
  auth: { limit: 5, windowMs: 60_000 },
} as const

export function getRateLimitResponse(
  request: Request,
  routeType: keyof typeof RATE_LIMITS
): NextResponse | null {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const config = RATE_LIMITS[routeType]
  return rateLimit(ip, routeType, config.limit, config.windowMs)
}
