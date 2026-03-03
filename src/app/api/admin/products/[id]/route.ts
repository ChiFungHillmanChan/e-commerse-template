import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { slugify } from '@/lib/utils'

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

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: product, error } = await supabase
    .from('products')
    .select('*, categories(name_en, name_zh)')
    .eq('id', id)
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  return NextResponse.json({ product })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.name_en !== undefined) {
      updateData.name_en = body.name_en
      updateData.slug = slugify(body.name_en)
    }
    if (body.name_zh !== undefined) updateData.name_zh = body.name_zh
    if (body.description_en !== undefined) updateData.description_en = body.description_en
    if (body.description_zh !== undefined) updateData.description_zh = body.description_zh
    if (body.price !== undefined) updateData.price = body.price
    if (body.compare_at_price !== undefined) updateData.compare_at_price = body.compare_at_price
    if (body.sku !== undefined) updateData.sku = body.sku
    if (body.stock !== undefined) updateData.stock = body.stock
    if (body.category_id !== undefined) updateData.category_id = body.category_id
    if (body.images !== undefined) updateData.images = body.images
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.is_featured !== undefined) updateData.is_featured = body.is_featured
    if (body.variants !== undefined) updateData.variants = body.variants
    if (body.seo_title_en !== undefined) updateData.seo_title_en = body.seo_title_en
    if (body.seo_title_zh !== undefined) updateData.seo_title_zh = body.seo_title_zh
    if (body.seo_description_en !== undefined) updateData.seo_description_en = body.seo_description_en
    if (body.seo_description_zh !== undefined) updateData.seo_description_zh = body.seo_description_zh

    const { data: product, error } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ product })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { error } = await supabase.from('products').delete().eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
