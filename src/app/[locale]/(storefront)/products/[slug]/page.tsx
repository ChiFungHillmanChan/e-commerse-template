import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { ProductGallery } from '@/components/storefront/product-gallery'
import { ProductCard } from '@/components/storefront/product-card'
import { AddToCartButton } from '@/components/storefront/add-to-cart-button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Link } from '@/i18n/navigation'
import { formatPrice } from '@/lib/utils'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { WishlistButton } from '@/components/storefront/wishlist-button'
import { StarRating } from '@/components/storefront/star-rating'
import { ReviewList } from '@/components/storefront/review-list'
import { ReviewForm } from '@/components/storefront/review-form'

export const revalidate = 1800

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const supabase = await createClient()
  const { data: product } = await supabase
    .from('products')
    .select('name_en, name_zh, seo_title_en, seo_title_zh, seo_description_en, seo_description_zh')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!product) return { title: 'Product Not Found' }

  const title =
    locale === 'zh'
      ? product.seo_title_zh || product.name_zh
      : product.seo_title_en || product.name_en
  const description =
    locale === 'zh'
      ? product.seo_description_zh || ''
      : product.seo_description_en || ''

  return { title, description }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const t = await getTranslations('storefront.product')
  const tCommon = await getTranslations('common')
  const supabase = await createClient()

  const { data: product } = await supabase
    .from('products')
    .select('*, category:categories(name_en, name_zh, slug)')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!product) notFound()

  // Fetch review stats
  const { data: reviewStats } = await supabase
    .from('reviews')
    .select('rating')
    .eq('product_id', product.id)
    .eq('status', 'approved')

  const reviewCount = reviewStats?.length ?? 0
  const avgRating = reviewCount > 0
    ? reviewStats!.reduce((sum, r) => sum + r.rating, 0) / reviewCount
    : 0

  const name = locale === 'zh' ? product.name_zh : product.name_en
  const description = locale === 'zh' ? product.description_zh : product.description_en
  const categoryName = product.category
    ? locale === 'zh'
      ? product.category.name_zh
      : product.category.name_en
    : null

  const hasDiscount =
    product.compare_at_price && product.compare_at_price > product.price
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.compare_at_price! - product.price) / product.compare_at_price!) * 100
      )
    : 0

  // Fetch related products from same category
  let related: typeof product[] = []
  if (product.category_id) {
    const { data } = await supabase
      .from('products')
      .select('*, category:categories(name_en, name_zh, slug)')
      .eq('is_active', true)
      .eq('category_id', product.category_id)
      .neq('id', product.id)
      .limit(4)
    related = data || []
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {tCommon('nav.home')}
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-foreground">
          {tCommon('nav.products')}
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/categories/${product.category.slug}`}
              className="hover:text-foreground"
            >
              {categoryName}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-foreground">{name}</span>
      </nav>

      {/* Product Section */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <ProductGallery images={product.images} productName={name} />

        {/* Product Info */}
        <div className="flex flex-col">
          {categoryName && (
            <Link
              href={`/categories/${product.category!.slug}`}
              className="mb-2 text-sm text-muted-foreground hover:text-primary"
            >
              {categoryName}
            </Link>
          )}

          <div className="flex items-start justify-between">
            <h1 className="text-3xl font-bold tracking-tight">{name}</h1>
            <WishlistButton productId={product.id} />
          </div>

          {reviewCount > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <StarRating rating={Math.round(avgRating)} />
              <span className="text-sm text-muted-foreground">({reviewCount} reviews)</span>
            </div>
          )}

          {/* Price */}
          <div className="mt-4 flex items-center gap-3">
            <span className="text-3xl font-bold">{formatPrice(product.price)}</span>
            {hasDiscount && (
              <>
                <span className="text-lg text-muted-foreground line-through">
                  {formatPrice(product.compare_at_price!)}
                </span>
                <Badge className="bg-red-500 text-white">-{discountPercent}%</Badge>
              </>
            )}
          </div>

          {/* Stock */}
          <div className="mt-3">
            {product.stock > 0 ? (
              <span className="text-sm text-green-600">
                {t('stock', { count: product.stock })}
              </span>
            ) : (
              <span className="text-sm font-medium text-red-500">{t('outOfStock')}</span>
            )}
          </div>

          {/* SKU */}
          {product.sku && (
            <p className="mt-2 text-sm text-muted-foreground">
              {t('sku')}: {product.sku}
            </p>
          )}

          <Separator className="my-6" />

          {/* Add to Cart */}
          <AddToCartButton
            product={{
              id: product.id,
              name: product.name_en,
              nameZh: product.name_zh,
              price: product.price,
              image: product.images[0] || '/placeholder.svg',
              slug: product.slug,
              stock: product.stock,
            }}
          />

          <Separator className="my-6" />

          {/* Description */}
          {description && (
            <div>
              <h2 className="mb-3 text-lg font-semibold">{t('description')}</h2>
              <div className="prose prose-sm max-w-none text-muted-foreground">
                <p className="whitespace-pre-line">{description}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16">
        <h2 className="mb-6 text-2xl font-bold tracking-tight">Reviews</h2>
        <ReviewList productId={product.id} />
        <div className="mt-8">
          <ReviewForm productId={product.id} />
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold tracking-tight">
            {t('relatedProducts')}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
