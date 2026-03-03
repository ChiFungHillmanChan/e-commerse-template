# Customization Guide

## Changing the Store Name

1. Update in Admin Panel → Settings → Store Name
2. Update `src/lib/constants.ts`:
   ```typescript
   export const SITE_NAME = 'Your Store Name'
   ```
3. Update `src/app/[locale]/layout.tsx` metadata
4. Update `src/app/manifest.ts`

## Changing the Theme / Colors

This template uses Tailwind CSS v4 with CSS custom properties. Edit `src/app/globals.css`:

```css
:root {
  --primary: 220 90% 56%;     /* Change primary color */
  --primary-foreground: 0 0% 100%;
  /* ... other variables */
}
```

## Adding a New Page

1. Create the page file:
   ```
   src/app/[locale]/(storefront)/your-page/page.tsx
   ```

2. Add translations in `src/messages/en/storefront.json` and `src/messages/zh/storefront.json`

3. Add the route to navigation if needed in `src/components/layout/header.tsx`

Example page:
```tsx
import { getTranslations, setRequestLocale } from 'next-intl/server'

export default async function YourPage({
  params
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('storefront')

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold">Your Page</h1>
    </div>
  )
}
```

## Adding a New Language

1. Add the locale to `src/i18n/routing.ts`:
   ```typescript
   export const routing = defineRouting({
     locales: ['en', 'zh', 'ja'],  // Add new locale
     defaultLocale: 'en',
   })
   ```

2. Create translation files:
   ```
   src/messages/ja/common.json
   src/messages/ja/storefront.json
   src/messages/ja/admin.json
   src/messages/ja/seo.json
   ```

3. Update middleware matcher in `middleware.ts`:
   ```typescript
   export const config = {
     matcher: ['/', '/(en|zh|ja)/:path*'],
   }
   ```

4. Update `src/lib/constants.ts`:
   ```typescript
   export const SUPPORTED_LOCALES = ['en', 'zh', 'ja'] as const
   ```

## Modifying Product Fields

1. Create a new Supabase migration:
   ```sql
   ALTER TABLE products ADD COLUMN your_field TEXT;
   ```

2. Run the migration:
   ```bash
   supabase db push
   ```

3. Regenerate TypeScript types:
   ```bash
   ./scripts/generate-types.sh
   ```

4. Update the product form in admin panel
5. Update the product display in storefront

## Changing Currency

1. Update in Admin Panel → Settings → Currency
2. Update `src/lib/constants.ts`:
   ```typescript
   export const DEFAULT_CURRENCY = 'USD'
   ```
3. Update `formatPrice()` in `src/lib/utils.ts` if needed

## Adding Custom Shipping Logic

Edit the checkout flow in `src/app/[locale]/(storefront)/checkout/page.tsx` and the order creation API in `src/app/api/orders/route.ts`.

For complex shipping rules, consider:
- Weight-based shipping
- Zone-based shipping
- Free shipping thresholds (configurable in admin settings)

## Custom Email Notifications

This template doesn't include email notifications by default. To add them:

1. Choose an email service (Resend, SendGrid, etc.)
2. Install the SDK
3. Add email sending to webhook handlers (after payment confirmation)
4. Create email templates for: order confirmation, shipping notification, etc.
