'use client'

import { useTranslations } from 'next-intl'
import { DataTable, Column } from '@/components/admin/data-table'

interface Customer {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  order_count: number
  created_at: string
  [key: string]: unknown
}

export function CustomersTable({
  customers,
  locale,
}: {
  customers: Customer[]
  locale: string
}) {
  const t = useTranslations('admin.customers')

  const columns: Column<Customer>[] = [
    {
      key: 'name',
      header: t('name'),
      cell: (row) => {
        const name = `${row.first_name ?? ''} ${row.last_name ?? ''}`.trim()
        return <span className="font-medium">{name || '-'}</span>
      },
    },
    {
      key: 'email',
      header: t('email'),
      sortable: true,
    },
    {
      key: 'phone',
      header: t('phone'),
      cell: (row) => row.phone ?? '-',
    },
    {
      key: 'order_count',
      header: t('totalOrders'),
      sortable: true,
      cell: (row) => row.order_count,
    },
    {
      key: 'created_at',
      header: t('joinDate'),
      sortable: true,
      cell: (row) => new Date(row.created_at).toLocaleDateString(locale),
    },
  ]

  return <DataTable columns={columns} data={customers} />
}
