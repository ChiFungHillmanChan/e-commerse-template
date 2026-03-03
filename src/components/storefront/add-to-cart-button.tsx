'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ShoppingCart, Check, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCart } from '@/hooks/use-cart'
import { toast } from 'sonner'

interface AddToCartButtonProps {
  product: {
    id: string
    name: string
    nameZh: string
    price: number
    image: string
    slug: string
    stock: number
  }
  variant?: string
}

export function AddToCartButton({ product, variant }: AddToCartButtonProps) {
  const t = useTranslations('common.actions')
  const { addItem } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  const handleAdd = () => {
    addItem(
      {
        id: product.id,
        name: product.name,
        nameZh: product.nameZh,
        price: product.price,
        image: product.image,
        slug: product.slug,
        variant,
      },
      quantity
    )
    setAdded(true)
    toast.success(t('addToCart'))
    setTimeout(() => setAdded(false), 2000)
  }

  const disabled = product.stock === 0

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="h-10 w-10"
          onClick={() => setQuantity(Math.max(1, quantity - 1))}
          disabled={disabled}
        >
          <Minus className="h-4 w-4" />
        </Button>
        <span className="w-12 text-center text-lg font-medium">{quantity}</span>
        <Button
          variant="outline"
          size="icon"
          className="h-10 w-10"
          onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
          disabled={disabled}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <Button
        size="lg"
        className="w-full"
        onClick={handleAdd}
        disabled={disabled}
      >
        {added ? (
          <>
            <Check className="mr-2 h-5 w-5" />
            {t('addToCart')}
          </>
        ) : (
          <>
            <ShoppingCart className="mr-2 h-5 w-5" />
            {disabled ? 'Out of Stock' : t('addToCart')}
          </>
        )}
      </Button>
    </div>
  )
}
