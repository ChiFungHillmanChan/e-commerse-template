'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Home, ShoppingBag, Grid3X3, ShoppingCart, User } from 'lucide-react'
import { SheetClose } from '@/components/ui/sheet'

const navItems = [
  { href: '/', labelKey: 'nav.home', icon: Home },
  { href: '/products', labelKey: 'nav.products', icon: ShoppingBag },
  { href: '/categories', labelKey: 'nav.categories', icon: Grid3X3 },
  { href: '/cart', labelKey: 'nav.cart', icon: ShoppingCart },
  { href: '/account', labelKey: 'nav.account', icon: User },
] as const

export function MobileNav() {
  const t = useTranslations('common')

  return (
    <nav className="flex flex-col gap-1 p-4">
      {navItems.map((item) => (
        <SheetClose asChild key={item.href}>
          <Link
            href={item.href}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <item.icon className="size-5" />
            {t(item.labelKey)}
          </Link>
        </SheetClose>
      ))}
    </nav>
  )
}
