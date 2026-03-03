'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface CartItem {
  id: string
  name: string
  nameZh: string
  price: number
  image: string
  quantity: number
  variant?: string
  slug: string
}

interface CartStore {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void
  removeItem: (id: string, variant?: string) => void
  updateQuantity: (id: string, quantity: number, variant?: string) => void
  clearCart: () => void
  itemCount: () => number
  subtotal: () => number
}

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item, quantity = 1) => {
        set((state) => {
          const key = item.variant ? `${item.id}-${item.variant}` : item.id
          const existing = state.items.find(
            (i) =>
              (i.variant ? `${i.id}-${i.variant}` : i.id) === key
          )

          if (existing) {
            return {
              items: state.items.map((i) =>
                (i.variant ? `${i.id}-${i.variant}` : i.id) === key
                  ? { ...i, quantity: i.quantity + quantity }
                  : i
              ),
            }
          }

          return { items: [...state.items, { ...item, quantity }] }
        })
      },

      removeItem: (id, variant) => {
        set((state) => ({
          items: state.items.filter(
            (i) =>
              (i.variant ? `${i.id}-${i.variant}` : i.id) !==
              (variant ? `${id}-${variant}` : id)
          ),
        }))
      },

      updateQuantity: (id, quantity, variant) => {
        if (quantity <= 0) {
          get().removeItem(id, variant)
          return
        }
        set((state) => ({
          items: state.items.map((i) =>
            (i.variant ? `${i.id}-${i.variant}` : i.id) ===
            (variant ? `${id}-${variant}` : id)
              ? { ...i, quantity }
              : i
          ),
        }))
      },

      clearCart: () => set({ items: [] }),

      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    {
      name: 'cart-storage',
    }
  )
)
