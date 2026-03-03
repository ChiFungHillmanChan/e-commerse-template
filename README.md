# E-Commerce Template for Hong Kong

A SEO-optimized, lightweight yet fully-featured e-commerce template built for the Hong Kong market. Supports multiple payment methods including Stripe, AlipayHK, PayMe, and FPS.

## Features

- **Next.js 15** App Router with TypeScript
- **Bilingual** (English / 中文) with next-intl
- **SEO Optimized** - Dynamic sitemap, structured data, OG images, hreflang
- **Multiple Payment Methods**
  - Stripe (Credit Card, Apple Pay, Google Pay)
  - AlipayHK (QR Code + Deep Link)
  - PayMe (QR Code + Deep Link)
  - FPS / 轉數快 (EMVCo QR Code)
- **Admin Panel** - Full dashboard with products, orders, customers, payments management
- **Supabase Backend** - PostgreSQL, Auth, Storage, Realtime
- **Tailwind CSS v4** + shadcn/ui
- **Vercel** one-click deployment

## Quick Start

```bash
# Clone the repository
git clone <your-repo-url>
cd e-commerse-template

# Install dependencies
pnpm install

# Copy environment variables
cp .env.local.example .env.local

# Edit .env.local with your Supabase and Stripe keys

# Run development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see your store.

## Documentation

- [Setup Guide](docs/SETUP.md) - Step-by-step initial setup
- [Deployment Guide](docs/DEPLOYMENT.md) - Deploy to Vercel
- [Payment Setup](docs/PAYMENT_SETUP.md) - Configure payment methods
- [Domain Setup](docs/DOMAIN_SETUP.md) - Custom domain configuration
- [Customization](docs/CUSTOMIZATION.md) - Customize the template

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 15 (App Router) |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| UI | Tailwind CSS v4 + shadcn/ui |
| i18n | next-intl |
| Cart | Zustand (localStorage) |
| Payments | Stripe, Antom (AlipayHK), PayMe HSBC, FPS |
| Deployment | Vercel |

## Project Structure

```
src/
├── app/
│   ├── [locale]/
│   │   ├── (storefront)/    # Customer-facing pages
│   │   └── admin/           # Admin panel
│   └── api/                 # API routes
├── components/
│   ├── ui/                  # shadcn/ui primitives
│   ├── layout/              # Header, Footer, Navigation
│   ├── storefront/          # Product cards, cart, checkout
│   ├── admin/               # Admin components
│   └── seo/                 # JSON-LD structured data
├── hooks/                   # React hooks (cart store)
├── i18n/                    # Internationalization config
├── lib/
│   ├── supabase/            # Supabase clients & types
│   └── payments/            # Payment provider implementations
└── messages/                # Translation files (en/zh)
supabase/
├── migrations/              # Database migrations
└── seed.sql                 # Demo data
```

## License

MIT
