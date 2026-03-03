import { z } from 'zod'

export const checkoutSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(8),
  address: z.string().min(1),
  city: z.string().min(1),
  district: z.string().optional(),
  paymentMethod: z.enum(['stripe', 'alipay_hk', 'payme', 'fps']),
  notes: z.string().optional(),
})

export type CheckoutFormData = z.infer<typeof checkoutSchema>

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
