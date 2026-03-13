import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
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

const settingsKeys = [
  'store_name',
  'currency',
  'shipping_fee',
  'free_shipping_threshold',
  'payment_stripe',
  'payment_alipay_hk',
  'payment_payme',
  'payment_fps',
]

export async function GET() {
  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('store_settings')
    .select('key, value')
    .in('key', settingsKeys)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const settings: Record<string, unknown> = {}
  for (const row of data ?? []) {
    settings[row.key] = row.value
  }

  return NextResponse.json({ settings })
}

export async function PUT(request: NextRequest) {
  const rateLimited = getRateLimitResponse(request, 'admin')
  if (rateLimited) return rateLimited

  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()

    // Upsert each setting
    for (const key of settingsKeys) {
      if (body[key] !== undefined) {
        const { error } = await supabase
          .from('store_settings')
          .upsert(
            { key, value: body[key] },
            { onConflict: 'key' }
          )

        if (error) {
          console.error(`Failed to save setting ${key}:`, error)
        }
      }
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
