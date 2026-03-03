# Setup Guide

## Prerequisites

- Node.js 18+
- pnpm (recommended) or npm
- A [Supabase](https://supabase.com) account (free tier works)
- A [Stripe](https://stripe.com) account (for card payments)

## Step 1: Clone & Install

```bash
git clone <your-repo-url>
cd e-commerse-template
pnpm install
```

## Step 2: Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Anon key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Service role key → `SUPABASE_SERVICE_ROLE_KEY`

3. Run the database migrations:

```bash
# Install Supabase CLI
npm install -g supabase

# Link to your project
supabase link --project-ref <your-project-ref>

# Run migrations
supabase db push

# (Optional) Load demo data
supabase db seed
```

4. Set up Storage buckets:
   - The migration creates `product-images`, `category-images`, and `store-assets` buckets automatically

5. Set up Auth:
   - Go to **Authentication → Settings**
   - Enable Email/Password sign-up
   - (Optional) Set up the custom JWT claims hook by going to **Authentication → Hooks** and adding the `custom_access_token_hook` function

6. Create your first admin user:
   - Sign up through the app or create a user in Supabase dashboard
   - In the SQL editor, run:
   ```sql
   INSERT INTO user_roles (user_id, role)
   VALUES ('<your-user-id>', 'admin');
   ```

## Step 3: Environment Variables

Copy the example file:

```bash
cp .env.local.example .env.local
```

Fill in the required values:

```env
# Required
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Required for Stripe payments
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

See [Payment Setup](PAYMENT_SETUP.md) for optional payment methods.

## Step 4: Run Development Server

```bash
pnpm dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Step 5: Set Up Stripe Webhooks (Development)

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local
stripe listen --forward-to localhost:3000/api/payments/stripe/webhook
```

Copy the webhook signing secret and add it to `.env.local` as `STRIPE_WEBHOOK_SECRET`.

## Generate TypeScript Types

After modifying the database schema:

```bash
chmod +x scripts/generate-types.sh
./scripts/generate-types.sh
```

## Next Steps

- [Deploy to Vercel](DEPLOYMENT.md)
- [Configure payment methods](PAYMENT_SETUP.md)
- [Set up custom domain](DOMAIN_SETUP.md)
- [Customize the template](CUSTOMIZATION.md)
