'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { formatPrice } from '@/lib/utils'
import { DataTable, Column, RowAction } from '@/components/admin/data-table'
import { Badge } from '@/components/ui/badge'

interface Order {
  id: string
  order_number: string
  status: string
  total: number
  created_at: string
  customers: { first_name: string | null; last_name: string | null; email: string } | null
  payments: { method: string; status: string }[] | null
  [key: string]: unknown
}

const statusColor: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800',
}

export function OrdersTable({ orders, locale }: { orders: Order[]; locale: string }) {
  const t = useTranslations('admin.orders')
  const router = useRouter()

  const columns: Column<Order>[] = [
    {
      key: 'order_number',
      header: t('orderNumber'),
      sortable: true,
      cell: (row) => <span className="font-medium">{row.order_number}</span>,
    },
    {
      key: 'customer',
      header: t('customer'),
      cell: (row) => {
        const c = row.customers
        if (!c) return '-'
        return `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim() || c.email
      },
    },
    {
      key: 'status',
      header: t('status'),
      sortable: true,
      cell: (row) => (
        <Badge variant="secondary" className={statusColor[row.status] ?? ''}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'total',
      header: t('total'),
      sortable: true,
      cell: (row) => formatPrice(row.total),
    },
    {
      key: 'created_at',
      header: t('date'),
      sortable: true,
      cell: (row) => new Date(row.created_at).toLocaleDateString(locale),
    },
  ]

  const actions: RowAction<Order>[] = [
    {
      label: 'View Details',
      onClick: (row) => router.push(`/admin/orders/${row.id}`),
    },
  ]

  return <DataTable columns={columns} data={orders} actions={actions} />
}
