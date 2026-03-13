import { describe, it, expect } from 'vitest'
import { orderSchema, productSchema } from './validators'

describe('orderSchema', () => {
  const validOrder = {
    customerInfo: {
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
    },
    shippingAddress: {
      line1: '123 Main St',
      city: 'Hong Kong',
      country: 'HK',
    },
    items: [{ productId: '550e8400-e29b-41d4-a716-446655440000', quantity: 2 }],
    paymentMethod: 'stripe' as const,
  }

  it('accepts valid order', () => {
    expect(orderSchema.safeParse(validOrder).success).toBe(true)
  })

  it('rejects missing email', () => {
    const bad = { ...validOrder, customerInfo: { ...validOrder.customerInfo, email: '' } }
    expect(orderSchema.safeParse(bad).success).toBe(false)
  })

  it('rejects empty items', () => {
    const bad = { ...validOrder, items: [] }
    expect(orderSchema.safeParse(bad).success).toBe(false)
  })

  it('rejects invalid payment method', () => {
    const bad = { ...validOrder, paymentMethod: 'bitcoin' }
    expect(orderSchema.safeParse(bad).success).toBe(false)
  })

  it('accepts optional variantId', () => {
    const withVariant = {
      ...validOrder,
      items: [{ productId: '550e8400-e29b-41d4-a716-446655440000', quantity: 1, variantId: 'red-xl' }],
    }
    expect(orderSchema.safeParse(withVariant).success).toBe(true)
  })

  it('rejects negative quantity', () => {
    const bad = {
      ...validOrder,
      items: [{ productId: '550e8400-e29b-41d4-a716-446655440000', quantity: -1 }],
    }
    expect(orderSchema.safeParse(bad).success).toBe(false)
  })
})

describe('productSchema', () => {
  it('accepts valid product', () => {
    const valid = {
      nameEn: 'Test Product',
      nameZh: '測試產品',
      slug: 'test-product',
      price: 100,
      stock: 10,
    }
    expect(productSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects zero price', () => {
    const bad = {
      nameEn: 'Test',
      nameZh: '測試',
      slug: 'test',
      price: 0,
      stock: 10,
    }
    expect(productSchema.safeParse(bad).success).toBe(false)
  })
})
