import type { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const locales = ['en', 'zh']

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // Return static pages only when Supabase is not configured
    return locales.flatMap((locale) =>
      ['', '/products', '/search'].map((page) => ({
        url: `${siteUrl}/${locale}${page}`,
        lastModified: new Date(),
      }))
    )
  }

  const supabase = createAdminClient()

  // Static pages
  const staticPages = ['', '/products', '/search']
  const staticEntries: MetadataRoute.Sitemap = staticPages.flatMap((page) =>
    locales.map((locale) => ({
      url: `${siteUrl}/${locale}${page}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: page === '' ? 1 : 0.8,
      alternates: {
        languages: Object.fromEntries(
          locales.map((l) => [l, `${siteUrl}/${l}${page}`])
        ),
      },
    }))
  )

  // Product pages
  const { data: products } = await supabase
    .from('products')
    .select('slug, updated_at')
    .eq('is_active', true)

  const productEntries: MetadataRoute.Sitemap = (products || []).flatMap(
    (product) =>
      locales.map((locale) => ({
        url: `${siteUrl}/${locale}/products/${product.slug}`,
        lastModified: new Date(product.updated_at),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
        alternates: {
          languages: Object.fromEntries(
            locales.map((l) => [
              l,
              `${siteUrl}/${l}/products/${product.slug}`,
            ])
          ),
        },
      }))
  )

  // Category pages
  const { data: categories } = await supabase
    .from('categories')
    .select('slug, updated_at')
    .eq('is_active', true)

  const categoryEntries: MetadataRoute.Sitemap = (categories || []).flatMap(
    (category) =>
      locales.map((locale) => ({
        url: `${siteUrl}/${locale}/categories/${category.slug}`,
        lastModified: new Date(category.updated_at),
        changeFrequency: 'weekly' as const,
        priority: 0.6,
        alternates: {
          languages: Object.fromEntries(
            locales.map((l) => [
              l,
              `${siteUrl}/${l}/categories/${category.slug}`,
            ])
          ),
        },
      }))
  )

  return [...staticEntries, ...productEntries, ...categoryEntries]
}
