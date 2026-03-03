import { getRequestConfig } from 'next-intl/server'
import { routing } from './routing'
import { hasLocale } from 'next-intl'

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale
  if (!hasLocale(routing.locales, locale)) {
    locale = routing.defaultLocale
  }

  const common = (await import(`../messages/${locale}/common.json`)).default
  const storefront = (await import(`../messages/${locale}/storefront.json`)).default
  const admin = (await import(`../messages/${locale}/admin.json`)).default
  const seo = (await import(`../messages/${locale}/seo.json`)).default

  return {
    locale,
    messages: {
      common,
      storefront,
      admin,
      seo,
    },
  }
})
