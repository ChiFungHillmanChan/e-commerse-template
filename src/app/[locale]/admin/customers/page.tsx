import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { CustomersTable } from './customers-table'

export default async function CustomersPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('admin.customers')
  const supabase = await createClient()

  const { data: customers } = await supabase
    .from('customers')
    .select('*, orders(id)')
    .order('created_at', { ascending: false })

  const customersWithCounts = (customers ?? []).map((c) => ({
    ...c,
    order_count: Array.isArray(c.orders) ? c.orders.length : 0,
    orders: undefined,
  }))

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <CustomersTable customers={customersWithCounts} locale={locale} />
    </div>
  )
}
