'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

const allStatuses = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const

export function OrderActions({
  orderId,
  currentStatus,
}: {
  orderId: string
  currentStatus: string
}) {
  const t = useTranslations('admin.orders')
  const router = useRouter()
  const [status, setStatus] = useState(currentStatus)
  const [saving, setSaving] = useState(false)

  async function updateStatus() {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error('Failed to update')
      toast.success('Order status updated')
      router.refresh()
    } catch {
      toast.error('Failed to update order status')
    } finally {
      setSaving(false)
    }
  }

  async function processRefund() {
    if (!confirm('Process refund for this order?')) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'refunded' }),
      })
      if (!res.ok) throw new Error('Failed to refund')
      toast.success('Order refunded')
      router.refresh()
    } catch {
      toast.error('Failed to process refund')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end gap-4">
        <div className="flex-1 space-y-2">
          <p className="text-sm font-medium">{t('updateStatus')}</p>
          <div className="flex gap-2">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {allStatuses.map((s) => (
                  <SelectItem key={s} value={s}>
                    <span className="capitalize">{s}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={updateStatus}
              disabled={saving || status === currentStatus}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('updateStatus')}
            </Button>
          </div>
        </div>
        {currentStatus !== 'refunded' && currentStatus !== 'cancelled' && (
          <Button variant="destructive" onClick={processRefund} disabled={saving}>
            {t('refund')}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
