import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'

export default function ProductNotFound() {
  const t = useTranslations('common.errors')

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
      <h1 className="text-4xl font-bold text-muted-foreground">404</h1>
      <h2 className="text-2xl font-semibold">{t('productNotFound')}</h2>
      <p className="text-muted-foreground">{t('productNotFoundDescription')}</p>
      <Button asChild>
        <Link href="/products">{t('browseProducts')}</Link>
      </Button>
    </div>
  )
}
