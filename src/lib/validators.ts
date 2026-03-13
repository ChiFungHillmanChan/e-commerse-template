import { z } from 'zod'

export const orderSchema = z.object({
  customerInfo: z.object({
    email: z.string().email(),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    phone: z.string().optional(),
  }),
  shippingAddress: z.object({
    line1: z.string().min(1),
    line2: z.string().optional(),
    city: z.string().min(1),
    state: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().min(1).default('HK'),
  }),
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().positive(),
    variantId: z.string().optional(),
  })).min(1),
  paymentMethod: z.enum(['stripe', 'alipay_hk', 'payme', 'fps']),
  notes: z.string().optional(),
})

export type OrderInput = z.infer<typeof orderSchema>

export const productSchema = z.object({
  nameEn: z.string().min(1),
  nameZh: z.string().min(1),
  descriptionEn: z.string().optional(),
  descriptionZh: z.string().optional(),
  slug: z.string().min(1),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  sku: z.string().optional(),
  stock: z.number().int().min(0),
  categoryId: z.string().uuid().optional(),
  isActive: z.boolean().default(true),
  images: z.array(z.string().url()).default([]),
  variants: z
    .array(
      z.object({
        name: z.string(),
        price: z.number().positive().optional(),
        stock: z.number().int().min(0).optional(),
        sku: z.string().optional(),
      })
    )
    .default([]),
  seoTitleEn: z.string().optional(),
  seoTitleZh: z.string().optional(),
  seoDescriptionEn: z.string().optional(),
  seoDescriptionZh: z.string().optional(),
})

export type ProductFormData = z.infer<typeof productSchema>

export const categorySchema = z.object({
  nameEn: z.string().min(1),
  nameZh: z.string().min(1),
  slug: z.string().min(1),
  descriptionEn: z.string().optional(),
  descriptionZh: z.string().optional(),
  parentId: z.string().uuid().optional(),
  imageUrl: z.string().url().optional(),
  sortOrder: z.number().int().default(0),
})

export type CategoryFormData = z.infer<typeof categorySchema>

export const storeSettingsSchema = z.object({
  storeName: z.string().min(1),
  currency: z.string().default('HKD'),
  shippingFee: z.number().min(0).default(0),
  freeShippingThreshold: z.number().min(0).optional(),
  enableStripe: z.boolean().default(true),
  enableAlipayHk: z.boolean().default(false),
  enablePayme: z.boolean().default(false),
  enableFps: z.boolean().default(false),
})

export type StoreSettingsData = z.infer<typeof storeSettingsSchema>
