import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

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

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Get the payment to verify it's FPS and pending
  const { data: payment, error: fetchError } = await supabase
    .from('payments')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !payment) {
    return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
  }

  if (payment.method !== 'fps') {
    return NextResponse.json({ error: 'Only FPS payments can be manually confirmed' }, { status: 400 })
  }

  if (payment.status !== 'pending') {
    return NextResponse.json({ error: 'Payment is not in pending status' }, { status: 400 })
  }

  // Update payment status to completed
  const { error: updateError } = await supabase
    .from('payments')
    .update({ status: 'completed' })
    .eq('id', id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  // Update order status to confirmed
  const { error: orderError } = await supabase
    .from('orders')
    .update({ status: 'confirmed' })
    .eq('id', payment.order_id)
    .eq('status', 'pending')

  if (orderError) {
    console.error('Failed to update order status:', orderError)
  }

  return NextResponse.json({ success: true })
}
