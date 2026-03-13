'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth/auth-provider'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Heart } from 'lucide-react'
import { toast } from 'sonner'

export function WishlistButton({ productId }: { productId: string }) {
  const { user } = useAuth()
  const router = useRouter()
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    if (!user) return
    supabase
      .from('wishlists')
      .select('id')
      .eq('user_id', user.id)
      .eq('product_id', productId)
      .single()
      .then(({ data }) => setIsWishlisted(!!data))
  }, [user, productId, supabase])

  async function toggle() {
    if (!user) {
      router.push('/auth/login')
      return
    }

    setIsLoading(true)
    if (isWishlisted) {
      await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', productId)
      setIsWishlisted(false)
      toast.success('Removed from wishlist')
    } else {
      await supabase
        .from('wishlists')
        .insert({ user_id: user.id, product_id: productId })
      setIsWishlisted(true)
      toast.success('Added to wishlist')
    }
    setIsLoading(false)
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      disabled={isLoading}
      aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
    </Button>
  )
}
