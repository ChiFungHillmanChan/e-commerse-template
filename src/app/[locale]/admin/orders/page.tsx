import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { OrdersTable } from './orders-table'
import { getPaginationParams } from '@/lib/pagination'
import { Pagination } from '@/components/admin/pagination'

export default async function OrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { locale } = await params
  const resolvedSearchParams = await searchParams
  setRequestLocale(locale)
  const t = await getTranslations('admin.orders')
  const supabase = await createClient()

  const { page, perPage, from, to } = getPaginationParams(resolvedSearchParams)

  const { data: orders, count } = await supabase
    .from('orders')
    .select('*, customers(first_name, last_name, email), payments(method, status)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <OrdersTable orders={orders ?? []} locale={locale} />
      <Pagination
        currentPage={page}
        totalCount={count ?? 0}
        perPage={perPage}
        basePath={`/${locale}/admin/orders`}
      />
    </div>
  )
}
