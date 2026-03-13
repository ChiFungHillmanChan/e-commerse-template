import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { formatPrice } from '@/lib/utils'
import { WishlistButton } from '@/components/storefront/wishlist-button'
import { StarRating } from '@/components/storefront/star-rating'

interface ProductCardProps {
  product: {
    id: string
    slug: string
    name_en: string
    name_zh: string
    price: number
    compare_at_price: number | null
    images: string[]
    is_featured: boolean
    stock: number
    category?: {
      name_en: string
      name_zh: string
      slug: string
    } | null
    avgRating?: number
    reviewCount?: number
  }
  locale: string
}

export function ProductCard({ product, locale }: ProductCardProps) {
  const name = locale === 'zh' ? product.name_zh : product.name_en
  const categoryName = product.category
    ? locale === 'zh'
      ? product.category.name_zh
      : product.category.name_en
    : null
  const image = product.images[0] || '/placeholder.svg'
  const hasDiscount =
    product.compare_at_price && product.compare_at_price > product.price
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.compare_at_price! - product.price) /
          product.compare_at_price!) *
          100
      )
    : 0

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <Image
          src={image}
          alt={name}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        {hasDiscount && (
          <Badge className="absolute left-2 top-2 bg-red-500 text-white">
            -{discountPercent}%
          </Badge>
        )}
        {product.is_featured && (
          <Badge className="absolute right-2 top-2" variant="secondary">
            Featured
          </Badge>
        )}
        <div className="absolute right-2 bottom-2 z-10" onClick={e => e.preventDefault()}>
          <WishlistButton productId={product.id} />
        </div>
        {product.stock === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <span className="rounded bg-white px-3 py-1 text-sm font-medium text-black">
              Out of Stock
            </span>
          </div>
        )}
      </div>
      <div className="p-4">
        {categoryName && (
          <p className="mb-1 text-xs text-muted-foreground">{categoryName}</p>
        )}
        <h3 className="line-clamp-2 text-sm font-medium group-hover:text-primary">
          {name}
        </h3>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-lg font-bold">{formatPrice(product.price)}</span>
          {hasDiscount && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(product.compare_at_price!)}
            </span>
          )}
        </div>
        {product.avgRating != null && product.avgRating > 0 && (
          <div className="mt-1 flex items-center gap-1">
            <StarRating rating={Math.round(product.avgRating)} />
            {product.reviewCount != null && (
              <span className="text-xs text-muted-foreground">({product.reviewCount})</span>
            )}
          </div>
        )}
      </div>
    </Link>
  )
}
