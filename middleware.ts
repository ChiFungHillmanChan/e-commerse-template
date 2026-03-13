import createMiddleware from 'next-intl/middleware'
import { routing } from '@/i18n/routing'
import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const intlMiddleware = createMiddleware(routing)

const protectedPaths = ['/admin', '/account']

function isProtectedPath(pathname: string): boolean {
  // Strip locale prefix (e.g., /en/admin → /admin)
  const pathWithoutLocale = pathname.replace(/^\/(en|zh)/, '')
  return protectedPaths.some(p => pathWithoutLocale.startsWith(p))
}

function getLocaleFromPath(pathname: string): string {
  const match = pathname.match(/^\/(en|zh)/)
  return match ? match[1] : 'en'
}

export default async function middleware(request: NextRequest) {
  // Run i18n middleware first
  const response = intlMiddleware(request)

  // Check if route needs auth protection
  if (isProtectedPath(request.nextUrl.pathname)) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options)
            })
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      const locale = getLocaleFromPath(request.nextUrl.pathname)
      const loginUrl = new URL(`/${locale}/auth/login`, request.url)
      loginUrl.searchParams.set('redirect', request.nextUrl.pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  return response
}

export const config = {
  matcher: ['/', '/(en|zh)/:path*'],
}
