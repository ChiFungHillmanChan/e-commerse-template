'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'

export function ReviewActions({
  reviewId,
  currentStatus,
}: {
  reviewId: string
  currentStatus: string
}) {
  const router = useRouter()
  const supabase = createClient()

  async function updateStatus(status: string) {
    const { error } = await supabase
      .from('reviews')
      .update({ status })
      .eq('id', reviewId)

    if (error) {
      toast.error('Failed to update review')
      return
    }

    toast.success(`Review ${status}`)
    router.refresh()
  }

  if (currentStatus === 'approved') {
    return (
      <Button size="sm" variant="outline" onClick={() => updateStatus('rejected')}>
        <X className="mr-1 h-3 w-3" />
        Reject
      </Button>
    )
  }

  if (currentStatus === 'rejected') {
    return (
      <Button size="sm" variant="outline" onClick={() => updateStatus('approved')}>
        <Check className="mr-1 h-3 w-3" />
        Approve
      </Button>
    )
  }

  return (
    <div className="flex gap-1">
      <Button size="sm" variant="default" onClick={() => updateStatus('approved')}>
        <Check className="mr-1 h-3 w-3" />
        Approve
      </Button>
      <Button size="sm" variant="destructive" onClick={() => updateStatus('rejected')}>
        <X className="mr-1 h-3 w-3" />
        Reject
      </Button>
    </div>
  )
}
