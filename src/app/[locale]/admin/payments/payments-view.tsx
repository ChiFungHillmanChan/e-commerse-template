'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { formatPrice } from '@/lib/utils'
import { DataTable, Column } from '@/components/admin/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Loader2, CheckCircle } from 'lucide-react'

interface Payment {
  id: string
  order_id: string
  order_number: string
  method: string
  status: string
  amount: number
  currency: string
  created_at: string
  [key: string]: unknown
}

const statusColor: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  expired: 'bg-gray-100 text-gray-800',
  refunded: 'bg-gray-100 text-gray-800',
}

export function PaymentsView({
  allPayments,
  pendingFps,
  locale,
}: {
  allPayments: Payment[]
  pendingFps: Payment[]
  locale: string
}) {
  const t = useTranslations('admin.payments')
  const router = useRouter()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  async function confirmFpsPayment(id: string) {
    setConfirming(true)
    try {
      const res = await fetch(`/api/admin/payments/${id}/confirm`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed to confirm')
      toast.success('Payment confirmed')
      setConfirmId(null)
      router.refresh()
    } catch {
      toast.error('Failed to confirm payment')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Payment>[] = [
    {
      key: 'order_number',
      header: 'Order #',
      sortable: true,
      cell: (row) => <span className="font-medium">{row.order_number}</span>,
    },
    {
      key: 'method',
      header: t('method'),
      sortable: true,
      cell: (row) => (
        <Badge variant="outline" className="uppercase">
          {row.method.replace('_', ' ')}
        </Badge>
      ),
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
      key: 'amount',
      header: t('amount'),
      sortable: true,
      cell: (row) => formatPrice(row.amount),
    },
    {
      key: 'created_at',
      header: 'Date',
      sortable: true,
      cell: (row) => new Date(row.created_at).toLocaleDateString(locale),
    },
  ]

  return (
    <>
      {/* Pending FPS Section */}
      {pendingFps.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-800">{t('pendingFps')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingFps.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg bg-white p-4"
                >
                  <div>
                    <p className="font-medium">Order #{p.order_number}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatPrice(p.amount)} - {new Date(p.created_at).toLocaleString(locale)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setConfirmId(p.id)}
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    {t('confirmFps')}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Payments Table */}
      <DataTable columns={columns} data={allPayments} />

      {/* Confirm Dialog */}
      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('confirmFps')}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{t('confirmMessage')}</p>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setConfirmId(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => confirmId && confirmFpsPayment(confirmId)}
              disabled={confirming}
            >
              {confirming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
