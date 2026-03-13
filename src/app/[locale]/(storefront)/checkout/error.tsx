'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'

export default function CheckoutError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('common.errors')

  useEffect(() => {
    console.error('Checkout error:', error)
  }, [error])

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
      <h2 className="text-2xl font-semibold">{t('somethingWentWrong')}</h2>
      <p className="text-muted-foreground">{t('unexpectedError')}</p>
      <p className="text-sm text-muted-foreground">{t('cartPreserved')}</p>
      <div className="flex gap-2">
        <Button onClick={reset}>{t('tryAgain')}</Button>
        <Button variant="outline" asChild>
          <Link href="/">{t('goHome')}</Link>
        </Button>
      </div>
    </div>
  )
}
