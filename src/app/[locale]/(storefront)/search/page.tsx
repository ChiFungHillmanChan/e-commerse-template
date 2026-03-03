import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { ProductCard } from '@/components/storefront/product-card'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Search } from 'lucide-react'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'seo.search' })
  return { title: t('title') }
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const { q } = await searchParams
  const t = await getTranslations('storefront.search')
  const tCommon = await getTranslations('common')
  const supabase = await createClient()

  const query = q?.trim() || ''

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let products: any[] | null = []

  if (query) {
    const { data } = await supabase
      .from('products')
      .select('*, category:categories(name_en, name_zh, slug)')
      .eq('is_active', true)
      .or(`name_en.ilike.%${query}%,name_zh.ilike.%${query}%`)
      .order('is_featured', { ascending: false })
      .limit(24)

    products = data
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        {query && (
          <p className="mt-2 text-muted-foreground">
            {products && products.length > 0
              ? t('resultsFor', { query })
              : t('noResults', { query })}
          </p>
        )}
      </div>

      {!query ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Search className="mb-4 h-16 w-16 text-muted-foreground" />
          <p className="text-lg text-muted-foreground">{t('placeholder')}</p>
        </div>
      ) : products && products.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} locale={locale} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Search className="mb-4 h-12 w-12 text-muted-foreground" />
          <p className="text-lg text-muted-foreground">
            {t('noResults', { query })}
          </p>
          <Link href="/products" className="mt-4">
            <Button variant="outline">{tCommon('actions.continueShopping')}</Button>
          </Link>
        </div>
      )}
    </div>
  )
}
