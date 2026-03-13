import { describe, it, expect, beforeEach } from 'vitest'
import { useCart } from './use-cart'

describe('cart store', () => {
  beforeEach(() => {
    const { clearCart } = useCart.getState()
    clearCart()
  })

  it('adds item to cart', () => {
    const { addItem } = useCart.getState()
    addItem({
      id: '1',
      name: 'Test Product',
      nameZh: '測試產品',
      price: 100,
      image: '/test.jpg',
      slug: 'test',
    })
    expect(useCart.getState().items).toHaveLength(1)
    expect(useCart.getState().itemCount()).toBe(1)
  })

  it('increments quantity for duplicate items', () => {
    const { addItem } = useCart.getState()
    const item = {
      id: '1',
      name: 'Test',
      nameZh: '測試',
      price: 50,
      image: '/test.jpg',
      slug: 'test',
    }
    addItem(item)
    addItem(item)
    expect(useCart.getState().items).toHaveLength(1)
    expect(useCart.getState().items[0].quantity).toBe(2)
  })

  it('removes item from cart', () => {
    const { addItem, removeItem } = useCart.getState()
    addItem({ id: '1', name: 'Test', nameZh: '測試', price: 50, image: '/t.jpg', slug: 'test' })
    removeItem('1')
    expect(useCart.getState().items).toHaveLength(0)
  })

  it('updates item quantity', () => {
    const { addItem, updateQuantity } = useCart.getState()
    addItem({ id: '1', name: 'Test', nameZh: '測試', price: 50, image: '/t.jpg', slug: 'test' })
    updateQuantity('1', 5)
    expect(useCart.getState().items[0].quantity).toBe(5)
  })

  it('calculates subtotal correctly', () => {
    const { addItem } = useCart.getState()
    addItem({ id: '1', name: 'A', nameZh: 'A', price: 100, image: '/a.jpg', slug: 'a' }, 2)
    addItem({ id: '2', name: 'B', nameZh: 'B', price: 50, image: '/b.jpg', slug: 'b' }, 3)
    expect(useCart.getState().subtotal()).toBe(350)
  })

  it('clears all items', () => {
    const { addItem, clearCart } = useCart.getState()
    addItem({ id: '1', name: 'A', nameZh: 'A', price: 100, image: '/a.jpg', slug: 'a' })
    clearCart()
    expect(useCart.getState().items).toHaveLength(0)
  })
})
