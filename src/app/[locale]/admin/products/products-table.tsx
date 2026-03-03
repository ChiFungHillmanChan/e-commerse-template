'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { formatPrice } from '@/lib/utils'
import { DataTable, Column, RowAction } from '@/components/admin/data-table'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

interface Product {
  id: string
  name_en: string
  name_zh: string
  price: number
  stock: number
  is_active: boolean
  is_featured: boolean
  images: string[]
  categories: { name_en: string; name_zh: string } | null
  [key: string]: unknown
}

export function ProductsTable({
  products,
  locale,
}: {
  products: Product[]
  locale: string
}) {
  const t = useTranslations('admin.products')
  const router = useRouter()

  const columns: Column<Product>[] = [
    {
      key: 'images',
      header: '',
      sortable: false,
      searchable: false,
      className: 'w-12',
      cell: (row) =>
        row.images?.[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={row.images[0]}
            alt=""
            className="h-10 w-10 rounded object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded bg-muted text-xs text-muted-foreground">
            N/A
          </div>
        ),
    },
    {
      key: locale === 'zh' ? 'name_zh' : 'name_en',
      header: t('productName'),
      sortable: true,
      cell: (row) => (
        <span className="font-medium">
          {locale === 'zh' ? row.name_zh : row.name_en}
        </span>
      ),
    },
    {
      key: 'price',
      header: t('price'),
      sortable: true,
      cell: (row) => formatPrice(row.price),
    },
    {
      key: 'stock',
      header: t('stock'),
      sortable: true,
      cell: (row) => (
        <span className={row.stock < 5 ? 'font-medium text-red-600' : ''}>
          {row.stock}
        </span>
      ),
    },
    {
      key: 'category',
      header: t('category'),
      searchable: false,
      cell: (row) =>
        row.categories
          ? locale === 'zh'
            ? row.categories.name_zh
            : row.categories.name_en
          : '-',
    },
    {
      key: 'is_active',
      header: t('status'),
      sortable: true,
      cell: (row) => (
        <Badge variant={row.is_active ? 'default' : 'secondary'}>
          {row.is_active ? t('active') : t('inactive')}
        </Badge>
      ),
    },
  ]

  const actions: RowAction<Product>[] = [
    {
      label: t('editProduct'),
      onClick: (row) => router.push(`/admin/products/${row.id}`),
    },
    {
      label: t('confirmDelete').replace('Are you sure you want to delete this product?', 'Delete'),
      variant: 'destructive',
      onClick: async (row) => {
        if (!confirm(t('confirmDelete'))) return
        try {
          const res = await fetch(`/api/admin/products/${row.id}`, { method: 'DELETE' })
          if (!res.ok) throw new Error('Failed to delete')
          toast.success(t('deleted'))
          router.refresh()
        } catch {
          toast.error('Failed to delete product')
        }
      },
    },
  ]

  return <DataTable columns={columns} data={products} actions={actions} />
}
