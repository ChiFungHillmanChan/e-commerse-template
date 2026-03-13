import { setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { Link } from '@/i18n/navigation'
import { StarRating } from '@/components/storefront/star-rating'
import { ReviewActions } from './review-actions'

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'outline',
  approved: 'default',
  rejected: 'destructive',
}

export default async function AdminReviewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ status?: string; page?: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const { status: filterStatus, page: pageStr } = await searchParams
  const supabase = await createClient()

  const page = Math.max(1, parseInt(pageStr || '1', 10))
  const perPage = 20
  const from = (page - 1) * perPage
  const to = from + perPage - 1

  let query = supabase
    .from('reviews')
    .select('*, products(name_en, name_zh)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  if (filterStatus && ['pending', 'approved', 'rejected'].includes(filterStatus)) {
    query = query.eq('status', filterStatus)
  }

  const { data: reviews, count } = await query

  const tabs = [
    { label: 'All', value: '' },
    { label: 'Pending', value: 'pending' },
    { label: 'Approved', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reviews</h1>

      {/* Status tabs */}
      <div className="flex gap-2">
        {tabs.map(tab => (
          <Link
            key={tab.value}
            href={tab.value ? `/admin/reviews?status=${tab.value}` : '/admin/reviews'}
          >
            <Badge
              variant={filterStatus === tab.value || (!filterStatus && !tab.value) ? 'default' : 'outline'}
              className="cursor-pointer"
            >
              {tab.label}
            </Badge>
          </Link>
        ))}
      </div>

      {/* Reviews table */}
      <div className="rounded-lg border">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left text-sm font-medium">Product</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Rating</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Title</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Date</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reviews?.map(review => {
              const product = review.products as { name_en: string; name_zh: string } | null
              const productName = product
                ? locale === 'zh' ? product.name_zh : product.name_en
                : 'Unknown'

              return (
                <tr key={review.id} className="border-b">
                  <td className="px-4 py-3 text-sm">{productName}</td>
                  <td className="px-4 py-3">
                    <StarRating rating={review.rating} />
                  </td>
                  <td className="px-4 py-3 text-sm">{review.title || '-'}</td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant[review.status] || 'outline'}>
                      {review.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {new Date(review.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <ReviewActions reviewId={review.id} currentStatus={review.status} />
                  </td>
                </tr>
              )
            })}
            {(!reviews || reviews.length === 0) && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No reviews found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Page info */}
      {count != null && count > perPage && (
        <p className="text-sm text-muted-foreground">
          Showing {from + 1}-{Math.min(to + 1, count)} of {count}
        </p>
      )}
    </div>
  )
}
