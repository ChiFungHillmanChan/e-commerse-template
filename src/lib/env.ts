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
  // Skip validation during build (next build runs in a limited env)
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return {} as z.infer<typeof requiredEnvSchema>
  }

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
