import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { formatPrice } from '@/lib/utils'
import { StatsCard } from '@/components/admin/stats-card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DollarSign, ShoppingCart, Package, AlertTriangle } from 'lucide-react'

export default async function AdminDashboard({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('admin.dashboard')
  const supabase = await createClient()

  // Total revenue from completed orders
  const { data: revenueData } = await supabase
    .from('orders')
    .select('total')
    .in('status', ['confirmed', 'processing', 'shipped', 'delivered'])

  const totalRevenue = revenueData?.reduce((sum, o) => sum + o.total, 0) ?? 0

  // Today's orders
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const { count: todayOrders } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', todayStart.toISOString())

  // Active products count
  const { count: activeProducts } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true)

  // Low stock items
  const { count: lowStockCount } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .lt('stock', 5)
    .eq('is_active', true)

  // Recent 10 orders
  const { data: recentOrders } = await supabase
    .from('orders')
    .select('*, customers(first_name, last_name, email)')
    .order('created_at', { ascending: false })
    .limit(10)

  const statusColor: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-blue-100 text-blue-800',
    processing: 'bg-indigo-100 text-indigo-800',
    shipped: 'bg-purple-100 text-purple-800',
    delivered: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    refunded: 'bg-gray-100 text-gray-800',
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">{t('title')}</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          icon={DollarSign}
          label={t('totalRevenue')}
          value={formatPrice(totalRevenue)}
        />
        <StatsCard
          icon={ShoppingCart}
          label={t('todayOrders')}
          value={todayOrders ?? 0}
        />
        <StatsCard
          icon={Package}
          label={t('totalProducts')}
          value={activeProducts ?? 0}
        />
        <StatsCard
          icon={AlertTriangle}
          label={t('lowStock')}
          value={lowStockCount ?? 0}
        />
      </div>

      <div>
        <h2 className="mb-4 text-xl font-semibold">{t('recentOrders')}</h2>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(!recentOrders || recentOrders.length === 0) ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No orders yet
                  </TableCell>
                </TableRow>
              ) : (
                recentOrders.map((order) => {
                  const customer = order.customers as {
                    first_name: string | null
                    last_name: string | null
                    email: string
                  } | null
                  return (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.order_number}</TableCell>
                      <TableCell>
                        {customer
                          ? `${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim() ||
                            customer.email
                          : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={statusColor[order.status] ?? ''}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatPrice(order.total)}</TableCell>
                      <TableCell>
                        {new Date(order.created_at).toLocaleDateString(locale)}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
