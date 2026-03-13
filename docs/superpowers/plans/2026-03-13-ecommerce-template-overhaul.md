# E-Commerce Template Overhaul — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the e-commerce template fully production-ready and plug-and-play — no broken flows, no missing infrastructure.

**Architecture:** Systematic domain-by-domain overhaul. Each domain is self-contained and can be validated independently. Dependencies flow: Infrastructure (env validation, rate limiting) → Auth → Checkout fix → Email → Loading/Error states → Dark mode → Wishlist & Reviews → Admin improvements → Testing.

**Tech Stack:** Next.js 16 (App Router), React 19, Supabase (PostgreSQL + Auth), Zustand, next-intl, Tailwind CSS v4, shadcn/ui, Resend, Vitest

**Spec:** `docs/superpowers/specs/2026-03-13-ecommerce-template-overhaul-design.md`

---

## Chunk 1: Infrastructure & Security Foundation

### Task 1: Environment Variable Validation

**Files:**
- Create: `src/lib/env.ts`
- Modify: `src/app/[locale]/layout.tsx:1-42`

- [ ] **Step 1: Create env validation module**

Create `src/lib/env.ts`:

```typescript
import { z } from 'zod'

const requiredEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('NEXT_PUBLIC_SUPABASE_URL must be a valid URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'NEXT_PUBLIC_SUPABASE_ANON_KEY is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),
  NEXT_PUBLIC_SITE_URL: z.string().url('NEXT_PUBLIC_SITE_URL must be a valid URL'),
})

const optionalEnvSchema = z.object({
  // Stripe
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  // AlipayHK
  ANTOM_CLIENT_ID: z.string().optional(),
  ANTOM_MERCHANT_PRIVATE_KEY: z.string().optional(),
  ANTOM_ALIPAY_PUBLIC_KEY: z.string().optional(),
  ANTOM_WEBHOOK_SECRET: z.string().optional(),
  // PayMe
  PAYME_CLIENT_ID: z.string().optional(),
  PAYME_CLIENT_SECRET: z.string().optional(),
  PAYME_SIGNING_KEY_ID: z.string().optional(),
  PAYME_SIGNING_KEY: z.string().optional(),
  PAYME_WEBHOOK_SECRET: z.string().optional(),
  // FPS
  FPS_MERCHANT_ID: z.string().optional(),
  FPS_MERCHANT_ACCOUNT: z.string().optional(),
  FPS_BANK_CODE: z.string().optional(),
  // Email
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
})

function validateEnv() {
  // Validate required
  const requiredResult = requiredEnvSchema.safeParse(process.env)
  if (!requiredResult.success) {
    const missing = requiredResult.error.issues.map(i => `  - ${i.path.join('.')}: ${i.message}`)
    throw new Error(
      `❌ Missing required environment variables:\n${missing.join('\n')}\n\nCheck your .env.local file.`
    )
  }

  // Warn about optional
  const optionalResult = optionalEnvSchema.safeParse(process.env)
  if (optionalResult.success) {
    const data = optionalResult.data
    if (!data.STRIPE_SECRET_KEY) console.warn('⚠️  Stripe not configured — card payments disabled')
    if (!data.ANTOM_CLIENT_ID) console.warn('⚠️  AlipayHK not configured — AlipayHK payments disabled')
    if (!data.PAYME_CLIENT_ID) console.warn('⚠️  PayMe not configured — PayMe payments disabled')
    if (!data.FPS_MERCHANT_ID) console.warn('⚠️  FPS not configured — FPS payments disabled')
    if (!data.RESEND_API_KEY) console.warn('⚠️  Resend not configured — email notifications disabled')
  }

  return requiredResult.data
}

export const env = validateEnv()
```

- [ ] **Step 2: Import env validation in root layout**

In `src/app/[locale]/layout.tsx`, add at top of file after existing imports:

```typescript
import '@/lib/env'
```

This triggers validation at startup. If required vars are missing, the app crashes with a clear error listing all missing vars.

- [ ] **Step 3: Verify it works**

Run: `pnpm build`
Expected: Build succeeds if `.env.local` has required vars, or fails with clear error listing missing vars.

- [ ] **Step 4: Commit**

```bash
git add src/lib/env.ts src/app/[locale]/layout.tsx
git commit -m "feat: add environment variable validation with Zod"
```

---

### Task 2: Rate Limiting

**Files:**
- Create: `src/lib/rate-limit.ts`

- [ ] **Step 1: Create rate limiter module**

Create `src/lib/rate-limit.ts`:

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/rate-limit.ts
git commit -m "feat: add in-memory rate limiter with sliding window"
```

---

### Task 3: CSRF Protection

**Files:**
- Create: `src/lib/csrf.ts`

- [ ] **Step 1: Create CSRF module**

Create `src/lib/csrf.ts`:

```typescript
import { cookies } from 'next/headers'

const CSRF_COOKIE = 'csrf-token'
const CSRF_HEADER = 'x-csrf-token'

function generateToken(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, b => b.toString(16).padStart(2, '0')).join('')
}

export async function getCsrfToken(): Promise<string> {
  const cookieStore = await cookies()
  let token = cookieStore.get(CSRF_COOKIE)?.value

  if (!token) {
    token = generateToken()
    cookieStore.set(CSRF_COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    })
  }

  return token
}

export async function validateCsrfToken(request: Request): Promise<boolean> {
  const cookieStore = await cookies()
  const cookieToken = cookieStore.get(CSRF_COOKIE)?.value
  const headerToken = request.headers.get(CSRF_HEADER)

  if (!cookieToken || !headerToken) return false
  return cookieToken === headerToken
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/csrf.ts
git commit -m "feat: add CSRF token generation and validation"
```

---

## Chunk 2: Authentication System

### Task 4: Auth Translation Keys

**Files:**
- Modify: `src/messages/en/common.json`
- Modify: `src/messages/zh/common.json`

- [ ] **Step 1: Add auth translation keys to English**

Add to `src/messages/en/common.json` — new `"auth"` section after the existing `"empty"` section:

```json
"auth": {
  "login": "Log In",
  "signup": "Sign Up",
  "logout": "Log Out",
  "forgotPassword": "Forgot Password?",
  "resetPassword": "Reset Password",
  "email": "Email",
  "password": "Password",
  "confirmPassword": "Confirm Password",
  "firstName": "First Name",
  "lastName": "Last Name",
  "phone": "Phone",
  "noAccount": "Don't have an account?",
  "hasAccount": "Already have an account?",
  "resetSent": "Password reset email sent. Check your inbox.",
  "loginError": "Invalid email or password.",
  "signupError": "Could not create account. Try again.",
  "passwordMismatch": "Passwords do not match."
}
```

- [ ] **Step 2: Add auth translation keys to Chinese**

Add matching `"auth"` section to `src/messages/zh/common.json`:

```json
"auth": {
  "login": "登入",
  "signup": "註冊",
  "logout": "登出",
  "forgotPassword": "忘記密碼？",
  "resetPassword": "重設密碼",
  "email": "電郵",
  "password": "密碼",
  "confirmPassword": "確認密碼",
  "firstName": "名",
  "lastName": "姓",
  "phone": "電話",
  "noAccount": "還沒有帳戶？",
  "hasAccount": "已經有帳戶？",
  "resetSent": "重設密碼電郵已發送，請檢查你的收件箱。",
  "loginError": "電郵或密碼不正確。",
  "signupError": "無法建立帳戶，請再試一次。",
  "passwordMismatch": "密碼不一致。"
}
```

- [ ] **Step 3: Add error/not-found/loading translation keys to English**

Also add to `src/messages/en/common.json`:

```json
"errors": {
  "somethingWentWrong": "Something went wrong",
  "tryAgain": "Try Again",
  "goHome": "Go Home",
  "goToDashboard": "Go to Dashboard",
  "unexpectedError": "An unexpected error occurred. Please try again.",
  "cartPreserved": "Your cart items are preserved.",
  "pageNotFound": "Page Not Found",
  "pageNotFoundDescription": "The page you're looking for doesn't exist.",
  "productNotFound": "Product Not Found",
  "productNotFoundDescription": "This product may have been removed or is no longer available.",
  "browseProducts": "Browse Products"
}
```

- [ ] **Step 4: Add matching error/not-found keys to Chinese**

```json
"errors": {
  "somethingWentWrong": "發生錯誤",
  "tryAgain": "重試",
  "goHome": "返回首頁",
  "goToDashboard": "返回控制台",
  "unexpectedError": "發生意外錯誤，請重試。",
  "cartPreserved": "你的購物車商品已保留。",
  "pageNotFound": "找不到頁面",
  "pageNotFoundDescription": "你正在尋找的頁面不存在。",
  "productNotFound": "找不到產品",
  "productNotFoundDescription": "此產品可能已被移除或不再可用。",
  "browseProducts": "瀏覽產品"
}
```

- [ ] **Step 5: Commit**

```bash
git add src/messages/en/common.json src/messages/zh/common.json
git commit -m "feat: add auth, error, and not-found translation keys (EN/ZH)"
```

---

### Task 5: Auth Provider

**Files:**
- Create: `src/components/auth/auth-provider.tsx`

- [ ] **Step 1: Create AuthProvider context**

Create `src/components/auth/auth-provider.tsx`:

```tsx
'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { User, Session } from '@supabase/supabase-js'

interface AuthContextType {
  user: User | null
  session: Session | null
  isLoading: boolean
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  isAdmin: false,
})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)

        if (session?.user) {
          const { data } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', session.user.id)
            .single()
          setIsAdmin(data?.role === 'admin')
        } else {
          setIsAdmin(false)
        }

        setIsLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [supabase])

  return (
    <AuthContext.Provider value={{ user, session, isLoading, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}
```

- [ ] **Step 2: Wrap app with AuthProvider**

In `src/app/[locale]/layout.tsx`, import and wrap children:

```typescript
import { AuthProvider } from '@/components/auth/auth-provider'
```

Wrap the body content with `<AuthProvider>`:

```tsx
<body>
  <AuthProvider>
    {children}
  </AuthProvider>
  <Toaster />
</body>
```

- [ ] **Step 3: Commit**

```bash
git add src/components/auth/auth-provider.tsx src/app/[locale]/layout.tsx
git commit -m "feat: add AuthProvider context with Supabase session management"
```

---

### Task 6: Auth Middleware

**Files:**
- Modify: `middleware.ts` (at project root — NOT in src/)

- [ ] **Step 1: Extend middleware with auth protection**

The existing middleware at project root `middleware.ts` handles i18n only. Update it to also check auth for protected routes. The key change: after i18n handling, check if the route is protected (`/admin/*` or `/account/*`) and redirect to login if no Supabase session exists.

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add middleware.ts
git commit -m "feat: extend middleware with auth protection for /admin and /account"
```

---

### Task 7: Login Page

**Files:**
- Create: `src/app/[locale]/auth/login/page.tsx`

- [ ] **Step 1: Create login page**

Create `src/app/[locale]/auth/login/page.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'

export default function LoginPage() {
  const t = useTranslations('common.auth')
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') || '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const supabase = createClient()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      toast.error(t('loginError'))
      setIsLoading(false)
      return
    }

    router.push(redirect)
    router.refresh()
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t('login')}</CardTitle>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t('email')}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t('password')}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? t('loading') : t('login')}
            </Button>
            <div className="flex justify-between w-full text-sm">
              <Link href="/auth/forgot-password" className="text-muted-foreground hover:underline">
                {t('forgotPassword')}
              </Link>
              <Link href="/auth/signup" className="text-muted-foreground hover:underline">
                {t('noAccount')}
              </Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/auth/login/page.tsx
git commit -m "feat: add login page with Supabase auth"
```

---

### Task 8: Signup Page with First-User-Is-Admin

**Files:**
- Create: `src/app/[locale]/auth/signup/page.tsx`

- [ ] **Step 1: Create signup page**

Create `src/app/[locale]/auth/signup/page.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'

export default function SignupPage() {
  const t = useTranslations('common.auth')
  const tActions = useTranslations('common.actions')
  const router = useRouter()
  const [form, setForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    phone: '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const supabase = createClient()

  function updateField(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()

    if (form.password !== form.confirmPassword) {
      toast.error(t('passwordMismatch'))
      return
    }

    setIsLoading(true)

    // Sign up with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          first_name: form.firstName,
          last_name: form.lastName,
          phone: form.phone,
        },
      },
    })

    if (authError || !authData.user) {
      toast.error(t('signupError'))
      setIsLoading(false)
      return
    }

    // Upsert customer record (id = auth user UUID, NOT email)
    await supabase.from('customers').upsert({
      id: authData.user.id,
      email: form.email,
      first_name: form.firstName,
      last_name: form.lastName,
      phone: form.phone,
    })

    // Check if this is the first user — if so, assign admin role
    const { count } = await supabase
      .from('user_roles')
      .select('*', { count: 'exact', head: true })

    if (count === 0) {
      await supabase.from('user_roles').insert({
        user_id: authData.user.id,
        role: 'admin',
      })
    }

    router.push('/')
    router.refresh()
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t('signup')}</CardTitle>
        </CardHeader>
        <form onSubmit={handleSignup}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">{t('firstName')}</Label>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={e => updateField('firstName', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">{t('lastName')}</Label>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={e => updateField('lastName', e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t('email')}</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={e => updateField('email', e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">{t('phone')}</Label>
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={e => updateField('phone', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t('password')}</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={e => updateField('password', e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">{t('confirmPassword')}</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={form.confirmPassword}
                onChange={e => updateField('confirmPassword', e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? tActions('loading') : t('signup')}
            </Button>
            <p className="text-sm text-muted-foreground">
              {t('hasAccount')}{' '}
              <Link href="/auth/login" className="hover:underline text-foreground">
                {t('login')}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/auth/signup/page.tsx
git commit -m "feat: add signup page with first-user-is-admin logic"
```

---

### Task 9: Forgot Password Page

**Files:**
- Create: `src/app/[locale]/auth/forgot-password/page.tsx`

- [ ] **Step 1: Create forgot password page**

Create `src/app/[locale]/auth/forgot-password/page.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'

export default function ForgotPasswordPage() {
  const t = useTranslations('common.auth')
  const tActions = useTranslations('common.actions')
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSent, setIsSent] = useState(false)
  const supabase = createClient()

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
    })

    setIsLoading(false)
    if (error) {
      toast.error(error.message)
      return
    }

    setIsSent(true)
    toast.success(t('resetSent'))
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t('resetPassword')}</CardTitle>
        </CardHeader>
        {isSent ? (
          <CardContent>
            <p className="text-muted-foreground">{t('resetSent')}</p>
          </CardContent>
        ) : (
          <form onSubmit={handleReset}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">{t('email')}</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? tActions('loading') : t('resetPassword')}
              </Button>
              <Link href="/auth/login" className="text-sm text-muted-foreground hover:underline">
                {t('hasAccount')}
              </Link>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/auth/forgot-password/page.tsx
git commit -m "feat: add forgot password page"
```

---

### Task 10: Auth Callback Route

**Files:**
- Create: `src/app/[locale]/auth/callback/route.ts`

- [ ] **Step 1: Create auth callback handler**

Create `src/app/[locale]/auth/callback/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const locale = request.nextUrl.pathname.split('/')[1] || 'en'

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          },
        },
      }
    )

    await supabase.auth.exchangeCodeForSession(code)
  }

  return NextResponse.redirect(new URL(`/${locale}`, request.url))
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/auth/callback/route.ts
git commit -m "feat: add auth callback route for Supabase redirects"
```

---

### Task 11: Update Header with Auth State

**Files:**
- Modify: `src/components/layout/header.tsx`

- [ ] **Step 1: Update header to show auth state**

Modify `src/components/layout/header.tsx` to:
1. Import and use `useAuth` hook
2. Replace hardcoded `cartItemCount = 0` with actual cart count from `useCart`
3. Show Login link when unauthenticated
4. Show user menu (Account, Admin link if admin, Logout) when authenticated

Key changes:
- Add imports: `useAuth` from `@/components/auth/auth-provider`, `useCart` from `@/hooks/use-cart`
- Replace `const cartItemCount = 0` with `const { itemCount } = useCart()`
- Add auth-conditional rendering: unauthenticated shows Login/Signup links, authenticated shows dropdown with Account, Admin (if `isAdmin`), and Logout button
- Logout calls `supabase.auth.signOut()` then `router.refresh()`

- [ ] **Step 2: Commit**

```bash
git add src/components/layout/header.tsx
git commit -m "feat: update header with auth state, cart count, and user menu"
```

---

### Task 11b: Account Overview Page

**Files:**
- Modify: `src/app/[locale]/(storefront)/account/page.tsx`

- [ ] **Step 1: Update account overview page**

The existing account page already shows profile info and quick links. Update it to:
1. Use `useAuth` to get user session (if not already)
2. Add quick link to `/account/profile` for editing
3. Add quick link to `/account/wishlist`
4. Ensure all text uses translation keys
5. Add logout functionality using `supabase.auth.signOut()`

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/(storefront)/account/page.tsx
git commit -m "feat: update account overview with profile/wishlist links"
```

---

### Task 12: Account Profile Page

**Files:**
- Create: `src/app/[locale]/(storefront)/account/profile/page.tsx`

- [ ] **Step 1: Create profile edit page**

Create `src/app/[locale]/(storefront)/account/profile/page.tsx`:

A client component form that:
1. Loads current user data from `customers` table (by email)
2. Allows editing: first name, last name, phone, address fields
3. Saves via `supabase.from('customers').update(...)`
4. Shows toast on success/error
5. Uses translation keys from `common.auth` and `common.actions`

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/(storefront)/account/profile/page.tsx
git commit -m "feat: add account profile edit page"
```

---

### Task 12b: Wire CSRF into Checkout Flow

**Files:**
- Modify: `src/app/[locale]/(storefront)/checkout/page.tsx` (or its server wrapper)
- Modify: `src/app/api/orders/route.ts`

- [ ] **Step 1: Generate CSRF token in checkout server component**

The checkout page needs a server component wrapper that generates the CSRF token and passes it as a prop to the client form. If checkout is currently a client component only, create a server wrapper `src/app/[locale]/(storefront)/checkout/page.tsx` that calls `getCsrfToken()` and passes token to a `<CheckoutForm csrfToken={token} />` client component.

- [ ] **Step 2: Add CSRF token as hidden field and request header**

In the checkout form client component, include the CSRF token as a hidden field and add it to the fetch headers as `x-csrf-token` when submitting to `/api/orders`.

- [ ] **Step 3: Validate CSRF token in /api/orders**

At the top of the POST handler in `/api/orders`, before other validation:

```typescript
import { validateCsrfToken } from '@/lib/csrf'

// Only validate CSRF for non-authenticated requests (guest checkout)
const { data: { user } } = await supabase.auth.getUser()
if (!user) {
  const csrfValid = await validateCsrfToken(request)
  if (!csrfValid) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 })
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/[locale]/(storefront)/checkout/ src/app/api/orders/route.ts
git commit -m "feat: wire CSRF protection into guest checkout flow"
```

---

## Chunk 3: Checkout & Order Flow Fix

### Task 13: Database Migration — Stock Functions & Order user_id

**Files:**
- Create: `supabase/migrations/00010_stock_functions.sql`
- Create: `supabase/migrations/00011_orders_user_id.sql`

- [ ] **Step 1: Create stock validation RPC and trigger**

Create `supabase/migrations/00010_stock_functions.sql`:

```sql
-- Function: Atomic order creation with stock validation
-- Called via supabase.rpc('create_order_with_stock_check', {...})
CREATE OR REPLACE FUNCTION create_order_with_stock_check(
  p_order_number TEXT,
  p_customer_id UUID DEFAULT NULL, -- references customers.id (= auth.users.id UUID)
  p_user_id UUID DEFAULT NULL, -- same as p_customer_id for authenticated users, kept separate for clarity
  p_shipping_address JSONB DEFAULT '{}'::jsonb,
  p_billing_address JSONB DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb -- [{productId, quantity, variantId?}]
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_item JSONB;
  v_product RECORD;
  v_subtotal NUMERIC := 0;
  v_shipping_fee NUMERIC := 0;
  v_free_shipping_threshold NUMERIC := 500;
  v_order_id UUID;
  v_order_items JSONB := '[]'::jsonb;
  v_out_of_stock JSONB := '[]'::jsonb;
BEGIN
  -- Get shipping settings
  SELECT value::numeric INTO v_shipping_fee
  FROM store_settings WHERE key = 'shippingFee';

  SELECT value::numeric INTO v_free_shipping_threshold
  FROM store_settings WHERE key = 'freeShippingThreshold';

  -- Validate stock for all items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_product FROM products
    WHERE id = (v_item->>'productId')::uuid
    FOR UPDATE; -- Lock row to prevent race conditions

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found', v_item->>'productId';
    END IF;

    IF v_product.stock < (v_item->>'quantity')::int THEN
      v_out_of_stock := v_out_of_stock || jsonb_build_object(
        'productId', v_item->>'productId',
        'name', v_product.name_en,
        'requested', (v_item->>'quantity')::int,
        'available', v_product.stock
      );
    END IF;
  END LOOP;

  -- If any items out of stock, return error
  IF jsonb_array_length(v_out_of_stock) > 0 THEN
    RETURN jsonb_build_object('error', 'out_of_stock', 'items', v_out_of_stock);
  END IF;

  -- Calculate subtotal and create order items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_product FROM products WHERE id = (v_item->>'productId')::uuid;

    v_subtotal := v_subtotal + (v_product.price * (v_item->>'quantity')::int);
  END LOOP;

  -- Apply free shipping
  IF v_subtotal >= v_free_shipping_threshold THEN
    v_shipping_fee := 0;
  END IF;

  -- Create order
  INSERT INTO orders (order_number, customer_id, user_id, status, subtotal, shipping_fee, total, shipping_address, billing_address, notes)
  VALUES (
    p_order_number,
    p_customer_id,
    p_user_id,
    'pending',
    v_subtotal,
    v_shipping_fee,
    v_subtotal + v_shipping_fee,
    p_shipping_address,
    p_billing_address,
    p_notes
  )
  RETURNING id INTO v_order_id;

  -- Create order items + decrement stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_product FROM products WHERE id = (v_item->>'productId')::uuid;

    INSERT INTO order_items (order_id, product_id, product_snapshot, quantity, unit_price, total)
    VALUES (
      v_order_id,
      v_product.id,
      jsonb_build_object(
        'name_en', v_product.name_en,
        'name_zh', v_product.name_zh,
        'price', v_product.price,
        'sku', v_product.sku,
        'image', v_product.images->0
      ),
      (v_item->>'quantity')::int,
      v_product.price,
      v_product.price * (v_item->>'quantity')::int
    );

    -- Decrement stock
    UPDATE products
    SET stock = stock - (v_item->>'quantity')::int
    WHERE id = v_product.id AND stock >= (v_item->>'quantity')::int;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient stock for product %', v_product.name_en;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'orderId', v_order_id,
    'orderNumber', p_order_number,
    'subtotal', v_subtotal,
    'shippingFee', v_shipping_fee,
    'total', v_subtotal + v_shipping_fee
  );
END;
$$;
```

- [ ] **Step 2: Create orders user_id migration**

Create `supabase/migrations/00011_orders_user_id.sql`:

```sql
-- Add user_id to orders for linking authenticated users
ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
```

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/00010_stock_functions.sql supabase/migrations/00011_orders_user_id.sql
git commit -m "feat: add stock validation RPC function and orders.user_id column"
```

---

### Task 14: Fix Validators — Replace checkoutSchema with orderSchema

**Files:**
- Modify: `src/lib/validators.ts:1-13`

- [ ] **Step 1: Replace checkoutSchema with orderSchema**

In `src/lib/validators.ts`, replace the existing `checkoutSchema` (lines 3-13) with:

```typescript
export const orderSchema = z.object({
  customerInfo: z.object({
    email: z.string().email(),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    phone: z.string().optional(),
  }),
  shippingAddress: z.object({
    line1: z.string().min(1),
    line2: z.string().optional(),
    city: z.string().min(1),
    state: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().min(1).default('HK'),
  }),
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().positive(),
    variantId: z.string().optional(),
  })).min(1),
  paymentMethod: z.enum(['stripe', 'alipay_hk', 'payme', 'fps']),
  notes: z.string().optional(),
})

export type OrderInput = z.infer<typeof orderSchema>
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/validators.ts
git commit -m "feat: replace checkoutSchema with orderSchema matching API structure"
```

---

### Task 15: Rewrite /api/orders to Use RPC

**Files:**
- Modify: `src/app/api/orders/route.ts`

- [ ] **Step 1: Rewrite the orders API route**

Replace the entire POST handler in `src/app/api/orders/route.ts` with:

```typescript
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { orderSchema } from '@/lib/validators'
import { getRateLimitResponse } from '@/lib/rate-limit'

export async function POST(request: Request) {
  // Rate limit
  const rateLimited = getRateLimitResponse(request, 'orders')
  if (rateLimited) return rateLimited

  const body = await request.json()

  // Validate with shared schema
  const parsed = orderSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 }
    )
  }

  const { customerInfo, shippingAddress, items, paymentMethod, notes } = parsed.data
  const supabase = await createClient()

  // Get authenticated user (optional — guest checkout allowed)
  const { data: { user } } = await supabase.auth.getUser()

  // Upsert customer record if authenticated (id = auth user UUID)
  if (user) {
    const { error: customerError } = await supabase.from('customers').upsert({
      id: user.id,
      email: customerInfo.email,
      first_name: customerInfo.firstName,
      last_name: customerInfo.lastName,
      phone: customerInfo.phone || null,
    })

    if (customerError) {
      return NextResponse.json({ error: 'Failed to save customer' }, { status: 500 })
    }
  }

  // Generate order number
  const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`

  // Atomic order creation with stock validation
  const { data: result, error: rpcError } = await supabase.rpc('create_order_with_stock_check', {
    p_order_number: orderNumber,
    p_customer_id: user?.id || null,
    p_user_id: user?.id || null,
    p_shipping_address: shippingAddress,
    p_billing_address: null,
    p_notes: notes || null,
    p_items: items,
  })

  if (rpcError) {
    console.error('Order creation RPC error:', rpcError)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }

  // Check if RPC returned an error (out of stock)
  if (result.error === 'out_of_stock') {
    return NextResponse.json(
      { error: 'Some items are out of stock', outOfStockItems: result.items },
      { status: 400 }
    )
  }

  return NextResponse.json({
    orderId: result.orderId,
    orderNumber: result.orderNumber,
    total: result.total,
  })
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/orders/route.ts
git commit -m "feat: rewrite orders API with RPC stock validation and server-side pricing"
```

---

### Task 16: Rewrite Checkout Form

**Files:**
- Modify: `src/app/[locale]/(storefront)/checkout/page.tsx`

- [ ] **Step 1: Rewrite checkout page with react-hook-form + Zod**

Rewrite `src/app/[locale]/(storefront)/checkout/page.tsx` to:
1. Use `react-hook-form` with `@hookform/resolvers/zod` and the shared `orderSchema`
2. Map cart items to `{productId, quantity, variantId}` format (no prices sent)
3. Show field-level error messages below each input
4. Nest fields properly: `customerInfo.email`, `shippingAddress.line1`, etc.
5. Keep existing payment method selection and QR code display logic
6. Handle out-of-stock errors from API — show which items and available qty
7. Disable submit while form is invalid or submitting
8. Add `@hookform/resolvers` to dependencies

- [ ] **Step 2: Install hookform resolver**

Run: `pnpm add @hookform/resolvers`

- [ ] **Step 3: Verify checkout flow works end-to-end**

Run: `pnpm build`
Expected: Build succeeds with no type errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/[locale]/(storefront)/checkout/page.tsx package.json pnpm-lock.yaml
git commit -m "feat: rewrite checkout form with react-hook-form + Zod validation"
```

---

### Task 16b: Improve Order Confirmation Page

**Files:**
- Modify: `src/app/[locale]/(storefront)/order/confirmation/page.tsx`

- [ ] **Step 1: Enhance order confirmation page**

Update the existing confirmation page to ensure it shows:
1. Order number prominently
2. Full items summary (product names, quantities, prices from product_snapshot)
3. Shipping address
4. Estimated timeline text (e.g., "Your order is being processed. We'll email you when it ships.")
5. Clear link to order detail page: `/order/{orderId}`
6. "Continue Shopping" button
7. All text uses translation keys (bilingual)

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/(storefront)/order/confirmation/page.tsx
git commit -m "feat: enhance order confirmation page with full summary and timeline"
```

---

## Chunk 4: Email Notifications

### Task 17: Install Email Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install Resend and React Email**

Run: `pnpm add resend @react-email/components`

- [ ] **Step 2: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: add resend and react-email dependencies"
```

---

### Task 18: Email Infrastructure

**Files:**
- Create: `src/lib/email/send.ts`
- Create: `src/lib/email/templates/order-confirmation.tsx`
- Create: `src/lib/email/templates/order-status-update.tsx`
- Create: `src/lib/email/templates/payment-confirmed.tsx`

- [ ] **Step 1: Create email send helper**

Create `src/lib/email/send.ts`:

```typescript
import { Resend } from 'resend'
import { ReactElement } from 'react'

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null

const fromEmail = process.env.EMAIL_FROM || 'noreply@example.com'

export async function sendEmail({
  to,
  subject,
  template,
}: {
  to: string
  subject: string
  template: ReactElement
}): Promise<boolean> {
  if (!resend) {
    console.warn('⚠️  Email not configured (RESEND_API_KEY missing), skipping:', subject)
    return false
  }

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to,
      subject,
      react: template,
    })

    if (error) {
      console.error('Email send error:', error)
      return false
    }

    return true
  } catch (err) {
    console.error('Email send failed:', err)
    return false
  }
}
```

- [ ] **Step 2: Create order confirmation email template**

Create `src/lib/email/templates/order-confirmation.tsx`:

A React Email component that receives `{ orderNumber, items, subtotal, shippingFee, total, shippingAddress, locale }` and renders:
- Store name header
- "Thank you for your order" / "感謝你的訂單" (locale-based)
- Order number
- Items table (name, qty, price)
- Subtotal, shipping, total
- Shipping address

- [ ] **Step 3: Create order status update template**

Create `src/lib/email/templates/order-status-update.tsx`:

Receives `{ orderNumber, status, locale }` and renders status update message with order link.

- [ ] **Step 4: Create payment confirmed template**

Create `src/lib/email/templates/payment-confirmed.tsx`:

Receives `{ orderNumber, paymentMethod, amount, locale }` and renders payment confirmation.

- [ ] **Step 5: Commit**

```bash
git add src/lib/email/
git commit -m "feat: add email infrastructure with Resend and 3 bilingual templates"
```

---

### Task 19: Wire Emails into Order and Payment Flows

**Files:**
- Modify: `src/app/api/orders/route.ts` (add email after order creation)
- Modify: `src/app/api/admin/orders/[id]/status/route.ts` (send status update email)
- Modify: `src/app/api/payments/stripe/webhook/route.ts` (send payment confirmed email)

- [ ] **Step 1: Add order confirmation email to /api/orders**

After successful order creation in `src/app/api/orders/route.ts`, add:

```typescript
import { sendEmail } from '@/lib/email/send'
import { OrderConfirmationEmail } from '@/lib/email/templates/order-confirmation'

// After successful RPC call, before returning response:
sendEmail({
  to: customerInfo.email,
  subject: `Order Confirmed: ${orderNumber}`,
  template: OrderConfirmationEmail({
    orderNumber: result.orderNumber,
    items, // will need to fetch product names for display
    subtotal: result.subtotal,
    shippingFee: result.shippingFee,
    total: result.total,
    shippingAddress,
    locale: 'en', // derive from request headers or body
  }),
})
// Don't await — fire and forget so order response isn't delayed
```

- [ ] **Step 2: Add status update email to admin order status route**

In `src/app/api/admin/orders/[id]/status/route.ts`, after status update, send email to customer.

- [ ] **Step 3: Add payment confirmed email to Stripe webhook**

In Stripe webhook handler, after payment success, send payment confirmed email.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/orders/route.ts src/app/api/admin/orders/[id]/status/route.ts src/app/api/payments/stripe/webhook/route.ts
git commit -m "feat: wire email notifications into order and payment flows"
```

---

## Chunk 5: Loading, Error & Not-Found States

### Task 20: Skeleton Primitives

**Files:**
- Create: `src/components/ui/skeleton-card.tsx`
- Create: `src/components/ui/skeleton-table.tsx`
- Create: `src/components/ui/skeleton-form.tsx`

- [ ] **Step 1: Create SkeletonCard**

Create `src/components/ui/skeleton-card.tsx` — a product card shaped skeleton using shadcn's existing `Skeleton` component. Includes: image placeholder (aspect-ratio), title line, price line.

- [ ] **Step 2: Create SkeletonTable**

Create `src/components/ui/skeleton-table.tsx` — admin table skeleton with configurable rows/columns. Header row + N body rows of animated bars.

- [ ] **Step 3: Create SkeletonForm**

Create `src/components/ui/skeleton-form.tsx` — form skeleton with label + input placeholders. Configurable field count.

- [ ] **Step 4: Commit**

```bash
git add src/components/ui/skeleton-card.tsx src/components/ui/skeleton-table.tsx src/components/ui/skeleton-form.tsx
git commit -m "feat: add skeleton primitives (card, table, form)"
```

---

### Task 21: Storefront Loading States

**Files:**
- Create: `src/app/[locale]/(storefront)/loading.tsx`
- Create: `src/app/[locale]/(storefront)/products/loading.tsx`
- Create: `src/app/[locale]/(storefront)/products/[slug]/loading.tsx`
- Create: `src/app/[locale]/(storefront)/cart/loading.tsx`
- Create: `src/app/[locale]/(storefront)/checkout/loading.tsx`
- Create: `src/app/[locale]/(storefront)/search/loading.tsx`
- Create: `src/app/[locale]/(storefront)/account/loading.tsx`
- Create: `src/app/[locale]/(storefront)/account/orders/loading.tsx`

- [ ] **Step 1: Create all storefront loading files**

Each `loading.tsx` uses the skeleton primitives to match its page layout:
- Home: hero skeleton + grid of 4 SkeletonCards
- Products: grid of 12 SkeletonCards
- Product detail: image skeleton + info skeleton
- Cart: SkeletonTable with 3 rows
- Checkout: SkeletonForm with 8 fields
- Search: search bar + grid of SkeletonCards
- Account: SkeletonForm with 4 fields
- Account/orders: SkeletonTable with 5 rows
- Account/wishlist: grid of 4 SkeletonCards

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/(storefront)/**/loading.tsx
git commit -m "feat: add loading skeletons for all storefront routes"
```

---

### Task 22: Admin Loading States

**Files:**
- Create: `src/app/[locale]/admin/loading.tsx`
- Create: `src/app/[locale]/admin/products/loading.tsx`
- Create: `src/app/[locale]/admin/orders/loading.tsx`
- Create: `src/app/[locale]/admin/customers/loading.tsx`
- Create: `src/app/[locale]/admin/payments/loading.tsx`
- Create: `src/app/[locale]/admin/settings/loading.tsx`

- [ ] **Step 1: Create all admin loading files**

Each uses SkeletonTable or SkeletonForm as appropriate:
- Dashboard: 4 stat card skeletons + SkeletonTable
- Products/orders/customers/payments: SkeletonTable with 10 rows
- Settings: SkeletonForm with 6 fields
- Reviews: SkeletonTable with 10 rows (also create `src/app/[locale]/admin/reviews/loading.tsx`)

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/admin/**/loading.tsx
git commit -m "feat: add loading skeletons for all admin routes"
```

---

### Task 23: Error Boundaries

**Files:**
- Create: `src/app/[locale]/(storefront)/error.tsx`
- Create: `src/app/[locale]/admin/error.tsx`
- Create: `src/app/[locale]/(storefront)/checkout/error.tsx`

- [ ] **Step 1: Create storefront error boundary**

Create `src/app/[locale]/(storefront)/error.tsx`:

```tsx
'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'

export default function StorefrontError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('common.errors')

  useEffect(() => {
    console.error('Storefront error:', error)
  }, [error])

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
      <h2 className="text-2xl font-semibold">{t('somethingWentWrong')}</h2>
      <p className="text-muted-foreground">{t('unexpectedError')}</p>
      <div className="flex gap-2">
        <Button onClick={reset}>{t('tryAgain')}</Button>
        <Button variant="outline" asChild>
          <Link href="/">{t('goHome')}</Link>
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create admin error boundary**

Similar to storefront but uses `t('goToDashboard')` and links to `/admin` dashboard.

- [ ] **Step 3: Create checkout error boundary**

Similar but adds `<p>{t('cartPreserved')}</p>` to reassure users their cart is safe.

- [ ] **Step 4: Commit**

```bash
git add src/app/[locale]/(storefront)/error.tsx src/app/[locale]/admin/error.tsx src/app/[locale]/(storefront)/checkout/error.tsx
git commit -m "feat: add error boundaries for storefront, admin, and checkout"
```

---

### Task 24: Not-Found Pages

**Files:**
- Create: `src/app/[locale]/not-found.tsx`
- Create: `src/app/[locale]/(storefront)/products/[slug]/not-found.tsx`

- [ ] **Step 1: Create global not-found page (bilingual)**

Create `src/app/[locale]/not-found.tsx`:

```tsx
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  const t = useTranslations('common.errors')

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
      <h1 className="text-6xl font-bold text-muted-foreground">404</h1>
      <h2 className="text-2xl font-semibold">{t('pageNotFound')}</h2>
      <p className="text-muted-foreground">{t('pageNotFoundDescription')}</p>
      <div className="flex gap-2">
        <Button asChild>
          <Link href="/">{t('goHome')}</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/products">{t('browseProducts')}</Link>
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create product not-found page (bilingual)**

Create `src/app/[locale]/(storefront)/products/[slug]/not-found.tsx`:

```tsx
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'

export default function ProductNotFound() {
  const t = useTranslations('common.errors')

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
      <h1 className="text-4xl font-bold text-muted-foreground">404</h1>
      <h2 className="text-2xl font-semibold">{t('productNotFound')}</h2>
      <p className="text-muted-foreground">{t('productNotFoundDescription')}</p>
      <Button asChild>
        <Link href="/products">{t('browseProducts')}</Link>
      </Button>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/[locale]/not-found.tsx src/app/[locale]/(storefront)/products/[slug]/not-found.tsx
git commit -m "feat: add bilingual 404 not-found pages (global and product)"
```

---

## Chunk 6: Dark Mode & Theme System

### Task 25: Theme Provider and Toggle

**Files:**
- Create: `src/components/theme/theme-provider.tsx`
- Create: `src/components/theme/theme-toggle.tsx`
- Modify: `src/app/[locale]/layout.tsx`
- Modify: `src/components/layout/header.tsx`

- [ ] **Step 1: Create ThemeProvider wrapper**

Create `src/components/theme/theme-provider.tsx`:

```tsx
'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem>
      {children}
    </NextThemesProvider>
  )
}
```

- [ ] **Step 2: Create ThemeToggle component**

Create `src/components/theme/theme-toggle.tsx`:

```tsx
'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sun, Moon, Monitor } from 'lucide-react'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])
  if (!mounted) return <Button variant="ghost" size="icon" className="h-9 w-9" />

  const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light'
  const Icon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor

  return (
    <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setTheme(next)}>
      <Icon className="h-4 w-4" />
    </Button>
  )
}
```

- [ ] **Step 3: Add ThemeProvider to layout**

In `src/app/[locale]/layout.tsx`, wrap content with `ThemeProvider` (inside `AuthProvider`):

```tsx
import { ThemeProvider } from '@/components/theme/theme-provider'

// In body:
<AuthProvider>
  <ThemeProvider>
    {children}
  </ThemeProvider>
</AuthProvider>
```

- [ ] **Step 4: Add ThemeToggle to header**

In `src/components/layout/header.tsx`, import `ThemeToggle` and add it next to the locale switcher.

- [ ] **Step 5: Audit for hardcoded colors**

Search for hardcoded color values (`bg-white`, `text-black`, `bg-gray-*`, etc.) that should use CSS variable classes instead. Fix any found.

Run: `grep -r "bg-white\|bg-black\|text-white\|text-black" src/components/ src/app/ --include="*.tsx" -l`

- [ ] **Step 6: Commit**

```bash
git add src/components/theme/ src/app/[locale]/layout.tsx src/components/layout/header.tsx
git commit -m "feat: add dark mode with ThemeProvider and toggle"
```

---

## Chunk 7: Wishlist & Reviews

### Task 26a: Regenerate Supabase Types (after all migrations)

**Files:**
- Modify: `src/lib/supabase/types.ts`

**Note:** This must run after ALL migration tasks (Tasks 13 and 26b) are applied, and BEFORE any UI code that references `wishlists`, `reviews`, or `orders.user_id`.

- [ ] **Step 1: Apply all migrations to Supabase**

Run: `pnpm supabase db push` (or apply migrations via Supabase dashboard)

- [ ] **Step 2: Regenerate types**

Run: `./scripts/generate-types.sh`
Or: `pnpm supabase gen types typescript --local > src/lib/supabase/types.ts`

- [ ] **Step 3: Verify build**

Run: `pnpm build`
Expected: Build succeeds with no type errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/supabase/types.ts
git commit -m "chore: regenerate Supabase types with new tables and columns"
```

---

### Task 26b: Database Migrations — Wishlists & Reviews

**Files:**
- Create: `supabase/migrations/00012_wishlists.sql`
- Create: `supabase/migrations/00013_reviews.sql`

- [ ] **Step 1: Create wishlists migration**

Create `supabase/migrations/00012_wishlists.sql`:

```sql
CREATE TABLE IF NOT EXISTS wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX idx_wishlists_user_id ON wishlists(user_id);

-- RLS
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own wishlists" ON wishlists
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own wishlists" ON wishlists
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own wishlists" ON wishlists
  FOR DELETE USING (auth.uid() = user_id);
```

- [ ] **Step 2: Create reviews migration**

Create `supabase/migrations/00013_reviews.sql`:

```sql
CREATE TYPE review_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  content TEXT,
  status review_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_status ON reviews(status);

-- RLS
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Anyone can read approved reviews
CREATE POLICY "Anyone can read approved reviews" ON reviews
  FOR SELECT USING (status = 'approved');

-- Admin can read all reviews
CREATE POLICY "Admin can read all reviews" ON reviews
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Users can insert reviews for products they purchased
CREATE POLICY "Users can insert reviews for purchased products" ON reviews
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM orders o
      JOIN order_items oi ON o.id = oi.order_id
      WHERE o.user_id = auth.uid()
        AND oi.product_id = reviews.product_id
        AND o.status = 'delivered'
    )
  );

-- Admin can update review status
CREATE POLICY "Admin can update reviews" ON reviews
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Updated_at trigger
CREATE TRIGGER update_reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/00012_wishlists.sql supabase/migrations/00013_reviews.sql
git commit -m "feat: add wishlists and reviews tables with RLS policies"
```

---

### Task 27: Wishlist UI

**Files:**
- Create: `src/components/storefront/wishlist-button.tsx`
- Create: `src/app/[locale]/(storefront)/account/wishlist/page.tsx`
- Modify: `src/components/storefront/product-card.tsx`
- Modify: `src/app/[locale]/(storefront)/products/[slug]/page.tsx`
- Modify: `src/components/layout/header.tsx`

- [ ] **Step 1: Create WishlistButton component**

Create `src/components/storefront/wishlist-button.tsx`:

```tsx
'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth/auth-provider'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Heart } from 'lucide-react'
import { toast } from 'sonner'

export function WishlistButton({ productId }: { productId: string }) {
  const { user } = useAuth()
  const router = useRouter()
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    if (!user) return
    supabase
      .from('wishlists')
      .select('id')
      .eq('user_id', user.id)
      .eq('product_id', productId)
      .single()
      .then(({ data }) => setIsWishlisted(!!data))
  }, [user, productId, supabase])

  async function toggle() {
    if (!user) {
      router.push('/auth/login')
      return
    }

    setIsLoading(true)
    if (isWishlisted) {
      await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', productId)
      setIsWishlisted(false)
      toast.success('Removed from wishlist')
    } else {
      await supabase
        .from('wishlists')
        .insert({ user_id: user.id, product_id: productId })
      setIsWishlisted(true)
      toast.success('Added to wishlist')
    }
    setIsLoading(false)
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      disabled={isLoading}
      aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
    </Button>
  )
}
```

- [ ] **Step 2: Add WishlistButton to product card and product detail page**

In `src/components/storefront/product-card.tsx`: add `<WishlistButton productId={product.id} />` in the card's top-right corner (absolute positioned).

In `src/app/[locale]/(storefront)/products/[slug]/page.tsx`: add `<WishlistButton productId={product.id} />` next to the AddToCartButton.

- [ ] **Step 3: Create wishlist page**

Create `src/app/[locale]/(storefront)/account/wishlist/page.tsx`:

Server component that fetches wishlisted products for the current user and displays as a grid of product cards with "Add to Cart" buttons.

- [ ] **Step 4: Add wishlist count to header**

In header, next to cart icon, add a heart icon with count badge. Fetch count from Supabase when user is authenticated.

- [ ] **Step 5: Commit**

```bash
git add src/components/storefront/wishlist-button.tsx src/app/[locale]/(storefront)/account/wishlist/page.tsx src/components/storefront/product-card.tsx src/app/[locale]/(storefront)/products/[slug]/page.tsx src/components/layout/header.tsx
git commit -m "feat: add wishlist with heart toggle, wishlist page, and header count"
```

---

### Task 28: Reviews UI — Storefront

**Files:**
- Create: `src/components/storefront/star-rating.tsx`
- Create: `src/components/storefront/review-form.tsx`
- Create: `src/components/storefront/review-list.tsx`
- Modify: `src/app/[locale]/(storefront)/products/[slug]/page.tsx`
- Modify: `src/components/storefront/product-card.tsx`

- [ ] **Step 1: Create StarRating display component**

Create `src/components/storefront/star-rating.tsx`:

```tsx
import { Star } from 'lucide-react'

export function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`}
        />
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Create StarRatingInput (interactive picker)**

Add to the same file or create `src/components/storefront/star-rating-input.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'

export function StarRatingInput({
  value,
  onChange,
}: {
  value: number
  onChange: (rating: number) => void
}) {
  const [hover, setHover] = useState(0)

  return (
    <div className="flex gap-1">
      {Array.from({ length: 5 }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i + 1)}
          onMouseEnter={() => setHover(i + 1)}
          onMouseLeave={() => setHover(0)}
          aria-label={`Rate ${i + 1} star${i > 0 ? 's' : ''}`}
        >
          <Star
            className={`h-6 w-6 cursor-pointer ${
              (hover || value) > i ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
            }`}
          />
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Create ReviewForm component**

Create `src/components/storefront/review-form.tsx`:

Client component that:
1. Checks if user is authenticated and has a delivered order with this product
2. If not eligible, shows nothing or "Purchase this product to leave a review"
3. If eligible, shows: StarRatingInput, title input, content textarea, submit button
4. Submits to Supabase `reviews` table directly (RLS handles authorization)
5. Shows toast on success

- [ ] **Step 4: Create ReviewList component**

Create `src/components/storefront/review-list.tsx`:

Server component that:
1. Fetches approved reviews for a product with customer names
2. Shows each review: stars, title, content, "by FirstName" + date
3. Shows "No reviews yet" if empty

- [ ] **Step 5: Add reviews to product detail page**

In `src/app/[locale]/(storefront)/products/[slug]/page.tsx`:
1. Add average rating + review count below product name (query `reviews` table with `avg(rating)` and `count`)
2. Add `<ReviewList productId={product.id} />` section below product details
3. Add `<ReviewForm productId={product.id} />` below the review list

- [ ] **Step 6: Add average rating to product card**

In `src/components/storefront/product-card.tsx`:
Add `<StarRating rating={product.avgRating} />` and review count below price. This requires the product query to include a reviews aggregate — modify the products list query to join with a `reviews` count/avg subquery.

- [ ] **Step 7: Commit**

```bash
git add src/components/storefront/star-rating.tsx src/components/storefront/star-rating-input.tsx src/components/storefront/review-form.tsx src/components/storefront/review-list.tsx src/app/[locale]/(storefront)/products/[slug]/page.tsx src/components/storefront/product-card.tsx
git commit -m "feat: add product reviews with star ratings, review form, and review list"
```

---

### Task 29: Reviews Admin — Moderation Page

**Files:**
- Create: `src/app/[locale]/admin/reviews/page.tsx`
- Modify: Admin sidebar to include reviews link

- [ ] **Step 1: Create admin reviews page**

Create `src/app/[locale]/admin/reviews/page.tsx`:

Server component that:
1. Fetches all reviews (any status) with product name and customer info
2. Table columns: product name, customer name, rating (star display), title, status badge, date
3. Status filter tabs: All / Pending / Approved / Rejected
4. URL-based: `?status=pending&page=1`
5. Actions per row: Approve button (green), Reject button (red)
6. Bulk select checkboxes + bulk approve/reject buttons
7. Actions call Supabase update on `reviews.status`

- [ ] **Step 2: Add reviews link to admin sidebar**

Add "Reviews" link with star icon to the admin sidebar navigation.

- [ ] **Step 3: Commit**

```bash
git add src/app/[locale]/admin/reviews/page.tsx src/components/admin/admin-sidebar.tsx
git commit -m "feat: add admin reviews moderation page with bulk actions"
```

---

## Chunk 8: Admin Improvements

### Task 30: Admin Pagination Utility

**Files:**
- Create: `src/lib/pagination.ts`
- Create: `src/components/admin/pagination.tsx`

- [ ] **Step 1: Create pagination utility**

Create `src/lib/pagination.ts`:

```typescript
export function getPaginationParams(searchParams: Record<string, string | undefined>) {
  const page = Math.max(1, parseInt(searchParams.page || '1', 10))
  const perPage = 20
  const from = (page - 1) * perPage
  const to = from + perPage - 1
  return { page, perPage, from, to }
}
```

- [ ] **Step 2: Create Pagination component**

Create `src/components/admin/pagination.tsx`:

```tsx
import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  currentPage: number
  totalCount: number
  perPage: number
  basePath: string
  searchParams?: Record<string, string>
}

export function Pagination({ currentPage, totalCount, perPage, basePath, searchParams = {} }: PaginationProps) {
  const totalPages = Math.ceil(totalCount / perPage)
  if (totalPages <= 1) return null

  const from = (currentPage - 1) * perPage + 1
  const to = Math.min(currentPage * perPage, totalCount)

  function pageUrl(page: number) {
    const params = new URLSearchParams({ ...searchParams, page: String(page) })
    return `${basePath}?${params.toString()}`
  }

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Showing {from}-{to} of {totalCount}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={currentPage <= 1} asChild={currentPage > 1}>
          {currentPage > 1 ? (
            <Link href={pageUrl(currentPage - 1)}><ChevronLeft className="h-4 w-4" /></Link>
          ) : (
            <span><ChevronLeft className="h-4 w-4" /></span>
          )}
        </Button>
        <Button variant="outline" size="sm" disabled={currentPage >= totalPages} asChild={currentPage < totalPages}>
          {currentPage < totalPages ? (
            <Link href={pageUrl(currentPage + 1)}><ChevronRight className="h-4 w-4" /></Link>
          ) : (
            <span><ChevronRight className="h-4 w-4" /></span>
          )}
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/pagination.ts src/components/admin/pagination.tsx
git commit -m "feat: add pagination utility and reusable Pagination component"
```

---

### Task 31: Add Pagination to Admin Views

**Files:**
- Modify: `src/app/[locale]/admin/products/page.tsx`
- Modify: `src/app/[locale]/admin/orders/page.tsx`
- Modify: `src/app/[locale]/admin/customers/page.tsx`
- Modify: `src/app/[locale]/admin/payments/page.tsx`
- Already paginated: `src/app/[locale]/admin/reviews/page.tsx` (done in Task 29)

- [ ] **Step 1: Add pagination to each admin page**

For each page:
1. Import `getPaginationParams` and `Pagination` component
2. Extract `page` from searchParams
3. Use `.range(from, to)` in Supabase queries
4. Get total count via `.select('*', { count: 'exact', head: true })`
5. Render `<Pagination>` below the table

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/admin/products/page.tsx src/app/[locale]/admin/orders/page.tsx src/app/[locale]/admin/customers/page.tsx src/app/[locale]/admin/payments/page.tsx
git commit -m "feat: add server-side pagination to all admin list views"
```

---

### Task 32: Dashboard Enhancements

**Files:**
- Modify: `src/app/[locale]/admin/page.tsx`

- [ ] **Step 1: Enhance admin dashboard**

Modify `src/app/[locale]/admin/page.tsx` to add:
1. **Low stock alert count** — already exists, make it a clickable link to `/admin/products?stock=low`
2. **Pending reviews count** — query `reviews` table where `status = 'pending'`, display as stat card, link to `/admin/reviews?status=pending`
3. **Recent customer signups** — query `customers` table ordered by `created_at` desc, limit 5, display below recent orders

- [ ] **Step 2: Commit**

```bash
git add src/app/[locale]/admin/page.tsx
git commit -m "feat: enhance admin dashboard with pending reviews and recent signups"
```

---

## Chunk 9: Testing

### Task 33: Test Setup

**Files:**
- Create: `vitest.config.ts`
- Modify: `package.json` (add test scripts)

- [ ] **Step 1: Install test dependencies**

Run: `pnpm add -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event @vitejs/plugin-react jsdom`

- [ ] **Step 2: Create vitest config**

Create `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

- [ ] **Step 3: Create test setup file**

Create `vitest.setup.ts`:

```typescript
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 4: Add test scripts to package.json**

Add to `"scripts"` in `package.json`:

```json
"test": "vitest",
"test:run": "vitest run",
"test:coverage": "vitest run --coverage"
```

- [ ] **Step 5: Commit**

```bash
git add vitest.config.ts vitest.setup.ts package.json pnpm-lock.yaml
git commit -m "chore: set up Vitest with React Testing Library"
```

---

### Task 34: Unit Tests — Validators

**Files:**
- Create: `src/lib/validators.test.ts`

- [ ] **Step 1: Write validator tests**

Create `src/lib/validators.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { orderSchema, productSchema } from './validators'

describe('orderSchema', () => {
  const validOrder = {
    customerInfo: {
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
    },
    shippingAddress: {
      line1: '123 Main St',
      city: 'Hong Kong',
      country: 'HK',
    },
    items: [{ productId: '550e8400-e29b-41d4-a716-446655440000', quantity: 2 }],
    paymentMethod: 'stripe' as const,
  }

  it('accepts valid order', () => {
    expect(orderSchema.safeParse(validOrder).success).toBe(true)
  })

  it('rejects missing email', () => {
    const bad = { ...validOrder, customerInfo: { ...validOrder.customerInfo, email: '' } }
    expect(orderSchema.safeParse(bad).success).toBe(false)
  })

  it('rejects empty items', () => {
    const bad = { ...validOrder, items: [] }
    expect(orderSchema.safeParse(bad).success).toBe(false)
  })

  it('rejects invalid payment method', () => {
    const bad = { ...validOrder, paymentMethod: 'bitcoin' }
    expect(orderSchema.safeParse(bad).success).toBe(false)
  })

  it('accepts optional variantId', () => {
    const withVariant = {
      ...validOrder,
      items: [{ productId: '550e8400-e29b-41d4-a716-446655440000', quantity: 1, variantId: 'red-xl' }],
    }
    expect(orderSchema.safeParse(withVariant).success).toBe(true)
  })

  it('rejects negative quantity', () => {
    const bad = {
      ...validOrder,
      items: [{ productId: '550e8400-e29b-41d4-a716-446655440000', quantity: -1 }],
    }
    expect(orderSchema.safeParse(bad).success).toBe(false)
  })
})
```

- [ ] **Step 2: Run tests**

Run: `pnpm test:run`
Expected: All tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/lib/validators.test.ts
git commit -m "test: add unit tests for order and product validators"
```

---

### Task 35: Unit Tests — Cart Store

**Files:**
- Create: `src/hooks/use-cart.test.ts`

- [ ] **Step 1: Write cart store tests**

Create `src/hooks/use-cart.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { useCart } from './use-cart'

describe('cart store', () => {
  beforeEach(() => {
    const { clearCart } = useCart.getState()
    clearCart()
  })

  it('adds item to cart', () => {
    const { addItem } = useCart.getState()
    addItem({
      id: '1',
      name: 'Test Product',
      nameZh: '測試產品',
      price: 100,
      image: '/test.jpg',
      slug: 'test',
      quantity: 1,
    })
    expect(useCart.getState().items).toHaveLength(1)
    expect(useCart.getState().itemCount()).toBe(1)
  })

  it('increments quantity for duplicate items', () => {
    const { addItem } = useCart.getState()
    const item = {
      id: '1',
      name: 'Test',
      nameZh: '測試',
      price: 50,
      image: '/test.jpg',
      slug: 'test',
      quantity: 1,
    }
    addItem(item)
    addItem(item)
    expect(useCart.getState().items).toHaveLength(1)
    expect(useCart.getState().items[0].quantity).toBe(2)
  })

  it('removes item from cart', () => {
    const { addItem, removeItem } = useCart.getState()
    addItem({ id: '1', name: 'Test', nameZh: '測試', price: 50, image: '/t.jpg', slug: 'test', quantity: 1 })
    removeItem('1')
    expect(useCart.getState().items).toHaveLength(0)
  })

  it('updates item quantity', () => {
    const { addItem, updateQuantity } = useCart.getState()
    addItem({ id: '1', name: 'Test', nameZh: '測試', price: 50, image: '/t.jpg', slug: 'test', quantity: 1 })
    updateQuantity('1', 5)
    expect(useCart.getState().items[0].quantity).toBe(5)
  })

  it('calculates subtotal correctly', () => {
    const { addItem } = useCart.getState()
    addItem({ id: '1', name: 'A', nameZh: 'A', price: 100, image: '/a.jpg', slug: 'a', quantity: 2 })
    addItem({ id: '2', name: 'B', nameZh: 'B', price: 50, image: '/b.jpg', slug: 'b', quantity: 3 })
    expect(useCart.getState().subtotal()).toBe(350)
  })

  it('clears all items', () => {
    const { addItem, clearCart } = useCart.getState()
    addItem({ id: '1', name: 'A', nameZh: 'A', price: 100, image: '/a.jpg', slug: 'a', quantity: 1 })
    clearCart()
    expect(useCart.getState().items).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run tests**

Run: `pnpm test:run`
Expected: All tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/hooks/use-cart.test.ts
git commit -m "test: add unit tests for cart Zustand store"
```

---

### Task 36: Unit Tests — Rate Limiter & Env Validation

**Files:**
- Create: `src/lib/rate-limit.test.ts`
- Create: `src/lib/env.test.ts`

- [ ] **Step 1: Write rate limiter tests**

Create `src/lib/rate-limit.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { rateLimit } from './rate-limit'

describe('rateLimit', () => {
  it('allows requests under limit', () => {
    const result = rateLimit('1.2.3.4', 'test-allow', 5, 60000)
    expect(result).toBeNull()
  })

  it('blocks requests over limit', () => {
    const ip = '5.6.7.8'
    for (let i = 0; i < 3; i++) {
      rateLimit(ip, 'test-block', 3, 60000)
    }
    const result = rateLimit(ip, 'test-block', 3, 60000)
    expect(result).not.toBeNull()
    expect(result?.status).toBe(429)
  })

  it('different IPs have separate limits', () => {
    for (let i = 0; i < 3; i++) {
      rateLimit('ip-a', 'test-sep', 3, 60000)
    }
    const result = rateLimit('ip-b', 'test-sep', 3, 60000)
    expect(result).toBeNull()
  })
})
```

- [ ] **Step 2: Write env validation tests**

Create `src/lib/env.test.ts`:

Test that missing required env vars throw an error with all missing var names in the message. Test that optional vars don't throw.

Note: These tests need to mock `process.env` — use `vi.stubEnv()` or similar.

- [ ] **Step 3: Run tests**

Run: `pnpm test:run`
Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/lib/rate-limit.test.ts src/lib/env.test.ts
git commit -m "test: add unit tests for rate limiter and env validation"
```

---

### Task 37: Component Tests

**Files:**
- Create: `src/components/storefront/add-to-cart-button.test.tsx`
- Create: `src/components/theme/theme-toggle.test.tsx`

- [ ] **Step 1: Write AddToCartButton tests**

Create `src/components/storefront/add-to-cart-button.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
// Tests: button disabled when stock=0, quantity controls work, adds to cart
```

- [ ] **Step 2: Write ThemeToggle tests**

Create `src/components/theme/theme-toggle.test.tsx`:

Test that clicking cycles through light → dark → system themes. Mock `next-themes` useTheme hook.

- [ ] **Step 3: Run all tests**

Run: `pnpm test:run`
Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/components/storefront/add-to-cart-button.test.tsx src/components/theme/theme-toggle.test.tsx
git commit -m "test: add component tests for AddToCartButton and ThemeToggle"
```

---

### Task 38: Add Rate Limiting to Existing API Routes

**Files:**
- Modify: `src/app/api/payments/stripe/create-session/route.ts`
- Modify: `src/app/api/payments/alipay-hk/create-order/route.ts`
- Modify: `src/app/api/payments/payme/create-order/route.ts`
- Modify: `src/app/api/payments/fps/create-qr/route.ts`
- Modify: `src/app/api/admin/products/route.ts`
- Modify: `src/app/api/admin/categories/route.ts`
- Modify: `src/app/api/admin/orders/[id]/status/route.ts`
- Modify: `src/app/api/admin/settings/route.ts`

- [ ] **Step 1: Add rate limiting to each API route**

At the top of each POST/PUT handler, add:

```typescript
import { getRateLimitResponse } from '@/lib/rate-limit'

// First line in handler:
const rateLimited = getRateLimitResponse(request, 'payments') // or 'admin'
if (rateLimited) return rateLimited
```

Use `'payments'` for payment routes, `'admin'` for admin routes.

- [ ] **Step 2: Commit**

```bash
git add src/app/api/
git commit -m "feat: add rate limiting to all payment and admin API routes"
```

---

### Task 39: Integration Tests — API Routes

**Files:**
- Create: `src/app/api/orders/route.test.ts`

- [ ] **Step 1: Write integration tests for orders API**

Create `src/app/api/orders/route.test.ts`:

Test cases (mock Supabase client using `vi.mock`):
- Valid order with all required fields → returns 200 with orderId and orderNumber
- Missing required fields (no items, no email) → returns 400 with validation errors
- Out-of-stock items (RPC returns `error: 'out_of_stock'`) → returns 400 with outOfStockItems
- RPC failure → returns 500
- Rate limiting triggered → returns 429

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
// Mock Supabase, then test the POST handler
// These tests validate the request/response contract
```

- [ ] **Step 2: Run tests**

Run: `pnpm test:run`
Expected: All tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/orders/route.test.ts
git commit -m "test: add integration tests for orders API route"
```

---

### Task 39b: Component Tests — Checkout, Wishlist, Reviews

**Files:**
- Create: `src/app/[locale]/(storefront)/checkout/checkout-form.test.tsx`
- Create: `src/components/storefront/wishlist-button.test.tsx`
- Create: `src/components/storefront/review-form.test.tsx`

- [ ] **Step 1: Write checkout form tests**

Test cases:
- Shows validation errors for missing required fields
- Submits correct nested field structure (`customerInfo.email`, `shippingAddress.line1`)
- Disables submit button while submitting

- [ ] **Step 2: Write wishlist toggle tests**

Test cases:
- Redirects to login when unauthenticated
- Toggles heart state on click when authenticated
- Calls correct Supabase insert/delete

- [ ] **Step 3: Write review form tests**

Test cases:
- Star rating picker updates value on click
- Validates required fields (rating must be selected)
- Submit button disabled while loading

- [ ] **Step 4: Run all tests**

Run: `pnpm test:run`
Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/[locale]/(storefront)/checkout/checkout-form.test.tsx src/components/storefront/wishlist-button.test.tsx src/components/storefront/review-form.test.tsx
git commit -m "test: add component tests for checkout form, wishlist, and review form"
```

---

### Task 40: Final Verification

- [ ] **Step 1: Run full test suite**

Run: `pnpm test:run`
Expected: All tests pass.

- [ ] **Step 2: Run build**

Run: `pnpm build`
Expected: Build succeeds with no errors.

- [ ] **Step 3: Run linter**

Run: `pnpm lint`
Expected: No lint errors.

- [ ] **Step 4: Manual smoke test checklist**

Run: `pnpm dev` and verify:
- [ ] Homepage loads with skeletons during load
- [ ] Products page shows product cards with star ratings
- [ ] Product detail page shows reviews section
- [ ] Signup creates account and sets first user as admin
- [ ] Login works and redirects correctly
- [ ] Admin panel accessible after login
- [ ] Cart works (add, remove, update quantity)
- [ ] Checkout form validates and shows errors
- [ ] Dark mode toggle works in header
- [ ] 404 page shows for invalid routes
- [ ] Error boundary shows for thrown errors
- [ ] Wishlist toggle works (requires auth)
- [ ] Admin reviews page shows reviews with moderation actions

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete e-commerce template overhaul — all 9 domains implemented"
```
