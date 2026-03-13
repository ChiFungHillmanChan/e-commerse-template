import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { slugify } from '@/lib/utils'
import { getRateLimitResponse } from '@/lib/rate-limit'

async function checkAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: role } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .single()

  if (!role) return null
  return supabase
}

export async function GET() {
  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: products, error } = await supabase
    .from('products')
    .select('*, categories(name_en, name_zh)')
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ products })
}

export async function POST(request: NextRequest) {
  const rateLimited = getRateLimitResponse(request, 'admin')
  if (rateLimited) return rateLimited

  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const slug = slugify(body.name_en || 'product')

    const { data: product, error } = await supabase
      .from('products')
      .insert({
        name_en: body.name_en,
        name_zh: body.name_zh,
        slug,
        description_en: body.description_en,
        description_zh: body.description_zh,
        price: body.price,
        compare_at_price: body.compare_at_price,
        sku: body.sku,
        stock: body.stock ?? 0,
        category_id: body.category_id,
        images: body.images ?? [],
        is_active: body.is_active ?? true,
        is_featured: body.is_featured ?? false,
        variants: body.variants ?? [],
        seo_title_en: body.seo_title_en,
        seo_title_zh: body.seo_title_zh,
        seo_description_en: body.seo_description_en,
        seo_description_zh: body.seo_description_zh,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ product }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
