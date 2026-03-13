import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { PaymentsView } from './payments-view'
import { getPaginationParams } from '@/lib/pagination'
import { Pagination } from '@/components/admin/pagination'

export default async function PaymentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { locale } = await params
  const resolvedSearchParams = await searchParams
  setRequestLocale(locale)
  const t = await getTranslations('admin.payments')
  const supabase = await createClient()

  const { page, perPage, from, to } = getPaginationParams(resolvedSearchParams)

  const { data: payments, count } = await supabase
    .from('payments')
    .select('*, orders(order_number)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  const pendingFps = (payments ?? []).filter(
    (p) => p.method === 'fps' && p.status === 'pending'
  )

  const allPayments = (payments ?? []).map((p) => ({
    ...p,
    order_number: (p.orders as { order_number: string } | null)?.order_number ?? '-',
  }))

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <PaymentsView
        allPayments={allPayments}
        pendingFps={pendingFps.map((p) => ({
          ...p,
          order_number: (p.orders as { order_number: string } | null)?.order_number ?? '-',
        }))}
        locale={locale}
      />
      <Pagination
        currentPage={page}
        totalCount={count ?? 0}
        perPage={perPage}
        basePath={`/${locale}/admin/payments`}
      />
    </div>
  )
}
