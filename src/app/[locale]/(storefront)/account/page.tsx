import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { redirect } from '@/i18n/navigation'
import { User, Package, Settings, Mail, Phone, MapPin, Heart, UserCog } from 'lucide-react'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'seo.account' })
  return { title: t('title') }
}

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('storefront.account')
  const tCommon = await getTranslations('common')
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect({ href: '/', locale })
    return
  }

  const { data: customer } = await supabase
    .from('customers')
    .select('*')
    .eq('id', user.id)
    .single()

  const address = customer?.address as {
    address?: string
    city?: string
    district?: string
  } | null

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-bold">{t('title')}</h1>

      <div className="mt-8 space-y-6">
        {/* Profile Card */}
        <div className="rounded-lg border bg-card p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <User className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">
                {customer?.first_name && customer?.last_name
                  ? `${customer.first_name} ${customer.last_name}`
                  : user.email}
              </h2>
              <p className="text-sm text-muted-foreground">{t('profile')}</p>
            </div>
          </div>

          <Separator className="my-6" />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">Email</p>
                <p className="font-medium">{user.email}</p>
              </div>
            </div>
            {customer?.phone && (
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p className="font-medium">{customer.phone}</p>
                </div>
              </div>
            )}
            {address?.address && (
              <div className="flex items-start gap-3 text-sm sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Address</p>
                  <p className="font-medium">
                    {[address.address, address.district, address.city]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/account/orders"
            className="flex items-center gap-4 rounded-lg border bg-card p-6 transition-shadow hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">{t('orders')}</h3>
              <p className="text-sm text-muted-foreground">
                View your order history
              </p>
            </div>
          </Link>

          <Link
            href="/account/profile"
            className="flex items-center gap-4 rounded-lg border bg-card p-6 transition-shadow hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <UserCog className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">{t('profile')}</h3>
              <p className="text-sm text-muted-foreground">
                Edit your profile
              </p>
            </div>
          </Link>

          <Link
            href="/account/wishlist"
            className="flex items-center gap-4 rounded-lg border bg-card p-6 transition-shadow hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Heart className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Wishlist</h3>
              <p className="text-sm text-muted-foreground">
                Your saved items
              </p>
            </div>
          </Link>
        </div>

        {/* Logout */}
        <div className="flex justify-end">
          <form action="/api/auth/logout" method="POST">
            <Button variant="outline" type="submit">
              {tCommon('nav.logout')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
