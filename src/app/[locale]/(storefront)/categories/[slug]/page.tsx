import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { ProductCard } from '@/components/storefront/product-card'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { ITEMS_PER_PAGE } from '@/lib/constants'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import type { Metadata } from 'next'

export const revalidate = 3600

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const supabase = await createClient()
  const { data: category } = await supabase
    .from('categories')
    .select('name_en, name_zh, description_en, description_zh')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!category) return { title: 'Category Not Found' }

  const title = locale === 'zh' ? category.name_zh : category.name_en
  const description =
    locale === 'zh'
      ? category.description_zh || ''
      : category.description_en || ''

  return { title, description }
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const { page } = await searchParams
  const tCommon = await getTranslations('common')
  const supabase = await createClient()

  const { data: category } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!category) notFound()

  const name = locale === 'zh' ? category.name_zh : category.name_en
  const description =
    locale === 'zh' ? category.description_zh : category.description_en

  const currentPage = Math.max(1, parseInt(page || '1', 10))
  const from = (currentPage - 1) * ITEMS_PER_PAGE
  const to = from + ITEMS_PER_PAGE - 1

  const { data: products, count } = await supabase
    .from('products')
    .select('*, category:categories(name_en, name_zh, slug)', { count: 'exact' })
    .eq('is_active', true)
    .eq('category_id', category.id)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .range(from, to)

  const totalPages = count ? Math.ceil(count / ITEMS_PER_PAGE) : 1

  return (
    <div>
      {/* Category Header */}
      <section className="relative overflow-hidden border-b bg-muted/30">
        <div className="container mx-auto flex flex-col items-center gap-6 px-4 py-12 text-center lg:flex-row lg:text-left">
          {category.image_url && (
            <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-xl">
              <Image
                src={category.image_url}
                alt={name}
                fill
                className="object-cover"
                sizes="128px"
              />
            </div>
          )}
          <div>
            <nav className="mb-2 flex items-center justify-center gap-2 text-sm text-muted-foreground lg:justify-start">
              <Link href="/" className="hover:text-foreground">
                {tCommon('nav.home')}
              </Link>
              <span>/</span>
              <Link href="/products" className="hover:text-foreground">
                {tCommon('nav.products')}
              </Link>
              <span>/</span>
              <span className="text-foreground">{name}</span>
            </nav>
            <h1 className="text-3xl font-bold tracking-tight">{name}</h1>
            {description && (
              <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p>
            )}
            {count !== null && (
              <p className="mt-1 text-sm text-muted-foreground">
                {count} {count === 1 ? 'product' : 'products'}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Products Grid */}
      <section className="container mx-auto px-4 py-10">
        {products && products.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} locale={locale} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                {currentPage > 1 && (
                  <Link href={`/categories/${slug}?page=${currentPage - 1}`}>
                    <Button variant="outline" size="icon">
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Link key={p} href={`/categories/${slug}?page=${p}`}>
                    <Button
                      variant={p === currentPage ? 'default' : 'outline'}
                      size="icon"
                    >
                      {p}
                    </Button>
                  </Link>
                ))}
                {currentPage < totalPages && (
                  <Link href={`/categories/${slug}?page=${currentPage + 1}`}>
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
      </section>
    </div>
  )
}
