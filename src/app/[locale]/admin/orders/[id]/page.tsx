import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatPrice } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { OrderActions } from './order-actions'

const statusColor: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800',
}

const statusFlow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  setRequestLocale(locale)
  const t = await getTranslations('admin.orders')
  const supabase = await createClient()

  const { data: order } = await supabase
    .from('orders')
    .select('*, customers(first_name, last_name, email, phone), order_items(*), payments(*)')
    .eq('id', id)
    .single()

  if (!order) notFound()

  const customer = order.customers as {
    first_name: string | null
    last_name: string | null
    email: string
    phone: string | null
  } | null

  const items = (order.order_items ?? []) as Array<{
    id: string
    product_snapshot: { name_en?: string; name_zh?: string }
    quantity: number
    unit_price: number
    total: number
  }>

  const payments = (order.payments ?? []) as Array<{
    id: string
    method: string
    status: string
    amount: number
    created_at: string
  }>

  const shipping = order.shipping_address as {
    name?: string
    line1?: string
    line2?: string
    city?: string
    state?: string
    postal_code?: string
    country?: string
  } | null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            {t('orderNumber')}{order.order_number}
          </h1>
          <p className="text-sm text-muted-foreground">
            {new Date(order.created_at).toLocaleString(locale)}
          </p>
        </div>
        <Badge variant="secondary" className={statusColor[order.status] ?? ''}>
          {order.status}
        </Badge>
      </div>

      {/* Status Timeline */}
      <Card>
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            {statusFlow.map((s, idx) => {
              const currentIdx = statusFlow.indexOf(order.status)
              const done = idx <= currentIdx
              return (
                <div key={s} className="flex flex-1 items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                        done
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <span className="mt-1 text-xs capitalize">{s}</span>
                  </div>
                  {idx < statusFlow.length - 1 && (
                    <div
                      className={`mx-2 h-0.5 flex-1 ${
                        idx < currentIdx ? 'bg-primary' : 'bg-muted'
                      }`}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Customer Info */}
        <Card>
          <CardHeader>
            <CardTitle>{t('customer')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {customer ? (
              <>
                <p className="font-medium">
                  {`${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim() ||
                    customer.email}
                </p>
                <p>{customer.email}</p>
                {customer.phone && <p>{customer.phone}</p>}
              </>
            ) : (
              <p className="text-muted-foreground">Guest checkout</p>
            )}
          </CardContent>
        </Card>

        {/* Shipping Address */}
        <Card>
          <CardHeader>
            <CardTitle>{t('shippingAddress')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {shipping ? (
              <>
                {shipping.name && <p className="font-medium">{shipping.name}</p>}
                {shipping.line1 && <p>{shipping.line1}</p>}
                {shipping.line2 && <p>{shipping.line2}</p>}
                <p>
                  {[shipping.city, shipping.state, shipping.postal_code]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                {shipping.country && <p>{shipping.country}</p>}
              </>
            ) : (
              <p className="text-muted-foreground">No address provided</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Order Items */}
      <Card>
        <CardHeader>
          <CardTitle>{t('items')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="text-center">Qty</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    {locale === 'zh'
                      ? item.product_snapshot?.name_zh
                      : item.product_snapshot?.name_en ?? 'Product'}
                  </TableCell>
                  <TableCell className="text-center">{item.quantity}</TableCell>
                  <TableCell className="text-right">
                    {formatPrice(item.unit_price)}
                  </TableCell>
                  <TableCell className="text-right">{formatPrice(item.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Separator className="my-4" />
          <div className="space-y-1 text-right text-sm">
            <p>
              Subtotal: <span className="font-medium">{formatPrice(order.subtotal)}</span>
            </p>
            <p>
              Shipping: <span className="font-medium">{formatPrice(order.shipping_fee)}</span>
            </p>
            <p className="text-base font-bold">
              Total: {formatPrice(order.total)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Payment Info */}
      <Card>
        <CardHeader>
          <CardTitle>{t('paymentInfo')}</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payment records</p>
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="uppercase">
                      {p.method.replace('_', ' ')}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className={
                        p.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : p.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : ''
                      }
                    >
                      {p.status}
                    </Badge>
                  </div>
                  <span className="font-medium">{formatPrice(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <OrderActions orderId={order.id} currentStatus={order.status} />
    </div>
  )
}
