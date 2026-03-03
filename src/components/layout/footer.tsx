import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'

export async function Footer() {
  const t = await getTranslations('common')
  const currentYear = new Date().getFullYear()

  const footerLinks = [
    { href: '/about', label: t('footer.about') },
    { href: '/contact', label: t('footer.contact') },
    { href: '/terms', label: t('footer.terms') },
    { href: '/privacy', label: t('footer.privacy') },
    { href: '/shipping', label: t('footer.shipping') },
    { href: '/returns', label: t('footer.returns') },
  ]

  return (
    <footer className="border-t bg-muted/40">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-4">
          {/* Store info */}
          <div className="col-span-2 sm:col-span-3 md:col-span-1">
            <h3 className="text-lg font-bold">My Store</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Your one-stop online shop in Hong Kong
            </p>
          </div>

          {/* Footer links */}
          <div className="col-span-2 sm:col-span-3 md:col-span-3">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {footerLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 border-t pt-4 text-center text-sm text-muted-foreground">
          {t('footer.copyright', {
            year: currentYear,
            storeName: 'My Store',
          })}
        </div>
      </div>
    </footer>
  )
}
