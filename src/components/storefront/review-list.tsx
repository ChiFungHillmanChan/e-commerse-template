import { createClient } from '@/lib/supabase/server'
import { StarRating } from '@/components/storefront/star-rating'

export async function ReviewList({ productId }: { productId: string }) {
  const supabase = await createClient()

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, rating, title, content, created_at, user_id')
    .eq('product_id', productId)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })

  if (!reviews || reviews.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        No reviews yet
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {reviews.map(review => (
        <div key={review.id} className="rounded-lg border p-4 space-y-2">
          <div className="flex items-center gap-2">
            <StarRating rating={review.rating} />
            <span className="text-sm text-muted-foreground">
              {new Date(review.created_at).toLocaleDateString()}
            </span>
          </div>
          {review.title && (
            <h4 className="font-semibold">{review.title}</h4>
          )}
          {review.content && (
            <p className="text-sm text-muted-foreground">{review.content}</p>
          )}
        </div>
      ))}
    </div>
  )
}
