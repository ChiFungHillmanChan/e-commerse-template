import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { PaymentsView } from './payments-view'

export default async function PaymentsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('admin.payments')
  const supabase = await createClient()

  const { data: payments } = await supabase
    .from('payments')
    .select('*, orders(order_number)')
    .order('created_at', { ascending: false })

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
    </div>
  )
}
