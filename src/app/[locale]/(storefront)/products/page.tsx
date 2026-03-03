import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { ProductCard } from '@/components/storefront/product-card'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { ITEMS_PER_PAGE } from '@/lib/constants'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'seo.products' })
  return { title: t('title'), description: t('description') }
}

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ category?: string; sort?: string; page?: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const { category, sort, page } = await searchParams
  const t = await getTranslations('storefront')
  const tCommon = await getTranslations('common')
  const supabase = await createClient()

  const currentPage = Math.max(1, parseInt(page || '1', 10))
  const from = (currentPage - 1) * ITEMS_PER_PAGE
  const to = from + ITEMS_PER_PAGE - 1

  let query = supabase
    .from('products')
    .select('*, category:categories(name_en, name_zh, slug)', { count: 'exact' })
    .eq('is_active', true)

  if (category) {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', category)
      .single()
    if (cat) {
      query = query.eq('category_id', cat.id)
    }
  }

  switch (sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true })
      break
    case 'price_desc':
      query = query.order('price', { ascending: false })
      break
    case 'newest':
      query = query.order('created_at', { ascending: false })
      break
    default:
      query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false })
  }

  const { data: products, count } = await query.range(from, to)

  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .is('parent_id', null)
    .order('sort_order')

  const totalPages = count ? Math.ceil(count / ITEMS_PER_PAGE) : 1

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    if (category) p.set('category', category)
    if (sort) p.set('sort', sort)
    if (page && page !== '1') p.set('page', page)
    for (const [k, v] of Object.entries(overrides)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    const qs = p.toString()
    return `/products${qs ? `?${qs}` : ''}`
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{t('home.featured')}</h1>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Sidebar Filters */}
        <aside className="w-full shrink-0 lg:w-56">
          <div className="sticky top-24 space-y-6">
            {/* Categories */}
            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {tCommon('nav.categories')}
              </h3>
              <div className="space-y-1">
                <Link href="/products">
                  <Button
                    variant={!category ? 'secondary' : 'ghost'}
                    size="sm"
                    className="w-full justify-start"
                  >
                    {tCommon('nav.products')}
                  </Button>
                </Link>
                {categories?.map((cat) => {
                  const name = locale === 'zh' ? cat.name_zh : cat.name_en
                  return (
                    <Link key={cat.id} href={buildUrl({ category: cat.slug, page: undefined })}>
                      <Button
                        variant={category === cat.slug ? 'secondary' : 'ghost'}
                        size="sm"
                        className="w-full justify-start"
                      >
                        {name}
                      </Button>
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* Sort */}
            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Sort
              </h3>
              <div className="space-y-1">
                {[
                  { value: undefined, label: 'Default' },
                  { value: 'newest', label: 'Newest' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                ].map((option) => (
                  <Link
                    key={option.value || 'default'}
                    href={buildUrl({ sort: option.value, page: undefined })}
                  >
                    <Button
                      variant={sort === option.value || (!sort && !option.value) ? 'secondary' : 'ghost'}
                      size="sm"
                      className="w-full justify-start"
                    >
                      {option.label}
                    </Button>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Products Grid */}
        <div className="flex-1">
          {products && products.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} locale={locale} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {currentPage > 1 && (
                    <Link href={buildUrl({ page: String(currentPage - 1) })}>
                      <Button variant="outline" size="icon">
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <Link key={p} href={buildUrl({ page: String(p) })}>
                      <Button
                        variant={p === currentPage ? 'default' : 'outline'}
                        size="icon"
                      >
                        {p}
                      </Button>
                    </Link>
                  ))}
                  {currentPage < totalPages && (
                    <Link href={buildUrl({ page: String(currentPage + 1) })}>
                      <Button variant="outline" size="icon">
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-lg text-muted-foreground">{tCommon('empty.products')}</p>
              <Link href="/products" className="mt-4">
                <Button variant="outline">{tCommon('actions.continueShopping')}</Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
