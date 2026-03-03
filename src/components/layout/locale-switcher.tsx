'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRouter, usePathname } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'

export function LocaleSwitcher() {
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const t = useTranslations('common')

  const nextLocale = locale === 'en' ? 'zh' : 'en'

  function handleSwitch() {
    router.replace(pathname, { locale: nextLocale })
  }

  return (
    <Button variant="ghost" size="sm" onClick={handleSwitch}>
      {t(`language.${nextLocale}`)}
    </Button>
  )
}
