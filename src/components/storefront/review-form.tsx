'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth/auth-provider'
import { createClient } from '@/lib/supabase/client'
import { StarRatingInput } from '@/components/storefront/star-rating-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

export function ReviewForm({ productId }: { productId: string }) {
  const { user } = useAuth()
  const supabase = createClient()
  const [canReview, setCanReview] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [rating, setRating] = useState(0)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')

  useEffect(() => {
    if (!user) return
    // Check if user has a delivered order with this product
    supabase
      .from('orders')
      .select('id, order_items!inner(product_id)')
      .eq('user_id', user.id)
      .eq('status', 'delivered')
      .eq('order_items.product_id', productId)
      .limit(1)
      .then(({ data }) => setCanReview((data?.length ?? 0) > 0))
  }, [user, productId, supabase])

  if (!user || !canReview) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (rating === 0) {
      toast.error('Please select a rating')
      return
    }

    setIsLoading(true)
    const { error } = await supabase.from('reviews').insert({
      product_id: productId,
      user_id: user!.id,
      rating,
      title: title || null,
      content: content || null,
    })

    setIsLoading(false)
    if (error) {
      toast.error('Failed to submit review')
      return
    }

    toast.success('Review submitted! It will be visible after moderation.')
    setRating(0)
    setTitle('')
    setContent('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border p-6">
      <h3 className="font-semibold">Write a Review</h3>
      <div className="space-y-2">
        <Label>Rating</Label>
        <StarRatingInput value={rating} onChange={setRating} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="review-title">Title</Label>
        <Input
          id="review-title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Summary of your review"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="review-content">Review</Label>
        <Textarea
          id="review-content"
          value={content}
          onChange={e => setContent(e.target.value)}
          rows={3}
          placeholder="Tell others about your experience"
        />
      </div>
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Submitting...' : 'Submit Review'}
      </Button>
    </form>
  )
}
