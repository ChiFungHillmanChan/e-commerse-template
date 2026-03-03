# Deployment Guide (Vercel)

## One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=<your-repo-url>)

## Manual Deployment

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-github-repo>
git push -u origin main
```

### Step 2: Import to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Framework Preset: **Next.js** (auto-detected)
4. Root Directory: `./` (default)

### Step 3: Environment Variables

Add all environment variables from `.env.local` to Vercel:

1. Go to **Settings → Environment Variables**
2. Add each variable from `.env.local.example`
3. Make sure to update `NEXT_PUBLIC_SITE_URL` to your production URL

### Step 4: Configure Stripe Webhooks (Production)

1. Go to [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/webhooks)
2. Add endpoint: `https://your-domain.com/api/payments/stripe/webhook`
3. Select events:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Copy the signing secret → `STRIPE_WEBHOOK_SECRET`

### Step 5: Configure Other Payment Webhooks

For each payment provider, add the webhook URLs:

- **AlipayHK**: `https://your-domain.com/api/payments/alipay-hk/webhook`
- **PayMe**: `https://your-domain.com/api/payments/payme/webhook`
- **FPS**: No webhook needed (manual confirmation)

### Step 6: Update Supabase Settings

1. Go to Supabase Dashboard → **Authentication → URL Configuration**
2. Add your production URL to **Site URL**
3. Add `https://your-domain.com/**` to **Redirect URLs**

## Build Configuration

The project uses the following build settings:

- **Build Command**: `pnpm build` (auto-detected)
- **Output Directory**: `.next` (auto-detected)
- **Install Command**: `pnpm install` (auto-detected)
- **Node.js Version**: 18.x or later

## Performance Tips

- Enable Vercel Analytics for monitoring
- Use Vercel Edge Config for feature flags
- Enable ISR for product pages (already configured with `revalidate`)
- Use Vercel Image Optimization (already configured with `next/image`)
