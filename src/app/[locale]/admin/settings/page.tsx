'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

interface Settings {
  store_name: string
  currency: string
  shipping_fee: number
  free_shipping_threshold: number
  payment_stripe: boolean
  payment_alipay_hk: boolean
  payment_payme: boolean
  payment_fps: boolean
}

const defaultSettings: Settings = {
  store_name: 'My Store',
  currency: 'HKD',
  shipping_fee: 50,
  free_shipping_threshold: 500,
  payment_stripe: true,
  payment_alipay_hk: true,
  payment_payme: true,
  payment_fps: true,
}

export default function SettingsPage() {
  const t = useTranslations('admin.settings')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState<Settings>(defaultSettings)

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) {
          setSettings({ ...defaultSettings, ...data.settings })
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSave() {
    setSaving(true)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      if (!res.ok) throw new Error('Failed to save')
      toast.success(t('saved'))
    } catch {
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>

      {/* General */}
      <Card>
        <CardHeader>
          <CardTitle>{t('general')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>{t('storeName')}</Label>
            <Input
              value={settings.store_name}
              onChange={(e) => update('store_name', e.target.value)}
            />
          </div>
          <div>
            <Label>{t('currency')}</Label>
            <Input
              value={settings.currency}
              onChange={(e) => update('currency', e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Shipping */}
      <Card>
        <CardHeader>
          <CardTitle>{t('shipping')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>{t('shippingFee')}</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={settings.shipping_fee}
              onChange={(e) => update('shipping_fee', parseFloat(e.target.value) || 0)}
            />
          </div>
          <div>
            <Label>{t('freeShippingThreshold')}</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={settings.free_shipping_threshold}
              onChange={(e) =>
                update('free_shipping_threshold', parseFloat(e.target.value) || 0)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Payment Methods */}
      <Card>
        <CardHeader>
          <CardTitle>{t('paymentMethods')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Stripe</Label>
            <Switch
              checked={settings.payment_stripe}
              onCheckedChange={(v) => update('payment_stripe', v)}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <Label>AlipayHK</Label>
            <Switch
              checked={settings.payment_alipay_hk}
              onCheckedChange={(v) => update('payment_alipay_hk', v)}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <Label>PayMe</Label>
            <Switch
              checked={settings.payment_payme}
              onCheckedChange={(v) => update('payment_payme', v)}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <Label>FPS</Label>
            <Switch
              checked={settings.payment_fps}
              onCheckedChange={(v) => update('payment_fps', v)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Settings
        </Button>
      </div>
    </div>
  )
}
