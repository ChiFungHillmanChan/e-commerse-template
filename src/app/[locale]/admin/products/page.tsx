import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { ProductsTable } from './products-table'
import { getPaginationParams } from '@/lib/pagination'
import { Pagination } from '@/components/admin/pagination'

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { locale } = await params
  const resolvedSearchParams = await searchParams
  setRequestLocale(locale)
  const t = await getTranslations('admin.products')
  const supabase = await createClient()

  const { page, perPage, from, to } = getPaginationParams(resolvedSearchParams)

  const { data: products, count } = await supabase
    .from('products')
    .select('*, categories(name_en, name_zh)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <Link href="/admin/products/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            {t('addProduct')}
          </Button>
        </Link>
      </div>
      <ProductsTable products={products ?? []} locale={locale} />
      <Pagination
        currentPage={page}
        totalCount={count ?? 0}
        perPage={perPage}
        basePath={`/${locale}/admin/products`}
      />
    </div>
  )
}
