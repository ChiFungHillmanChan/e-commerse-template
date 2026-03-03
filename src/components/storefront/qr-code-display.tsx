'use client'

import { useEffect, useState, useCallback } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Loader2, CheckCircle2, XCircle, RefreshCw } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { isMobile } from '@/lib/utils'

interface QrCodeDisplayProps {
  paymentId: string
  qrCodeDataUrl: string
  method: 'alipay_hk' | 'payme' | 'fps'
  expiresAt: Date
  deepLink?: string
  onSuccess?: () => void
  onExpired?: () => void
  onRegenerate?: () => void
}

export function QrCodeDisplay({
  paymentId,
  qrCodeDataUrl,
  method,
  expiresAt,
  deepLink,
  onSuccess,
  onExpired,
  onRegenerate,
}: QrCodeDisplayProps) {
  const t = useTranslations('storefront.payment')
  const [status, setStatus] = useState<'pending' | 'success' | 'failed' | 'expired'>('pending')
  const [timeLeft, setTimeLeft] = useState<{ minutes: number; seconds: number }>({
    minutes: 0,
    seconds: 0,
  })

  const calculateTimeLeft = useCallback(() => {
    const diff = expiresAt.getTime() - Date.now()
    if (diff <= 0) {
      setStatus('expired')
      onExpired?.()
      return { minutes: 0, seconds: 0 }
    }
    return {
      minutes: Math.floor(diff / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    }
  }, [expiresAt, onExpired])

  // Countdown timer
  useEffect(() => {
    setTimeLeft(calculateTimeLeft())
    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft())
    }, 1000)
    return () => clearInterval(interval)
  }, [calculateTimeLeft])

  // Supabase Realtime subscription for payment status
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`payment-${paymentId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'payments',
          filter: `id=eq.${paymentId}`,
        },
        (payload) => {
          const newStatus = payload.new.status
          if (newStatus === 'completed') {
            setStatus('success')
            onSuccess?.()
          } else if (newStatus === 'failed') {
            setStatus('failed')
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [paymentId, onSuccess])

  const mobile = isMobile()

  if (status === 'success') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8">
          <CheckCircle2 className="h-16 w-16 text-green-500" />
          <p className="text-lg font-medium">{t('paymentSuccess')}</p>
        </CardContent>
      </Card>
    )
  }

  if (status === 'failed') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8">
          <XCircle className="h-16 w-16 text-red-500" />
          <p className="text-lg font-medium">{t('paymentFailed')}</p>
        </CardContent>
      </Card>
    )
  }

  if (status === 'expired') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8">
          <p className="text-lg font-medium text-muted-foreground">
            {t('expired')}
          </p>
          {onRegenerate && (
            <Button onClick={onRegenerate}>
              <RefreshCw className="mr-2 h-4 w-4" />
              {t('regenerate')}
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-6">
        {mobile && deepLink ? (
          <>
            <a href={deepLink} className="w-full">
              <Button className="w-full" size="lg">
                {t('openApp')}
              </Button>
            </a>
            <p className="text-sm text-muted-foreground">
              {t('expiresIn', {
                minutes: String(timeLeft.minutes).padStart(2, '0'),
                seconds: String(timeLeft.seconds).padStart(2, '0'),
              })}
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium">{t('scanQr')}</p>
            <div className="relative h-64 w-64">
              <Image
                src={qrCodeDataUrl}
                alt="Payment QR Code"
                fill
                className="object-contain"
                unoptimized
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {t('expiresIn', {
                minutes: String(timeLeft.minutes).padStart(2, '0'),
                seconds: String(timeLeft.seconds).padStart(2, '0'),
              })}
            </p>
          </>
        )}

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('waitingConfirmation')}
        </div>

        {method === 'fps' && (
          <p className="mt-2 max-w-sm text-center text-xs text-muted-foreground whitespace-pre-line">
            {t('fpsInstructions')}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
