import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendEmail } from '@/lib/email/send'
import { OrderStatusUpdateEmail } from '@/lib/email/templates/order-status-update'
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

const validStatuses = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await checkAdmin()
  if (!supabase) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const rateLimited = getRateLimitResponse(request, 'admin')
  if (rateLimited) return rateLimited

  try {
    const body = await request.json()
    const { status } = body

    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const { data: order, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // If refunded, also update payment status
    if (status === 'refunded') {
      await supabase
        .from('payments')
        .update({ status: 'refunded' })
        .eq('order_id', id)
    }

    // Send status update email to customer
    if (order.customer_id) {
      const { data: customer } = await supabase
        .from('customers')
        .select('email')
        .eq('id', order.customer_id)
        .single()

      if (customer?.email) {
        sendEmail({
          to: customer.email,
          subject: `Order ${order.order_number} - Status Update`,
          template: OrderStatusUpdateEmail({
            orderNumber: order.order_number,
            status,
          }),
        })
      }
    }

    return NextResponse.json({ order })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
