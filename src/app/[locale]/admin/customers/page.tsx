import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { CustomersTable } from './customers-table'
import { getPaginationParams } from '@/lib/pagination'
import { Pagination } from '@/components/admin/pagination'

export default async function CustomersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { locale } = await params
  const resolvedSearchParams = await searchParams
  setRequestLocale(locale)
  const t = await getTranslations('admin.customers')
  const supabase = await createClient()

  const { page, perPage, from, to } = getPaginationParams(resolvedSearchParams)

  const { data: customers, count } = await supabase
    .from('customers')
    .select('*, orders(id)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  const customersWithCounts = (customers ?? []).map((c) => ({
    ...c,
    order_count: Array.isArray(c.orders) ? c.orders.length : 0,
    orders: undefined,
  }))

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <CustomersTable customers={customersWithCounts} locale={locale} />
      <Pagination
        currentPage={page}
        totalCount={count ?? 0}
        perPage={perPage}
        basePath={`/${locale}/admin/customers`}
      />
    </div>
  )
}
