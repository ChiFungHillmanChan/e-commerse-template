import {
  Html,
  Head,
  Body,
  Container,
  Text,
  Heading,
  Button,
} from '@react-email/components'

interface OrderStatusUpdateEmailProps {
  orderNumber: string
  status: string
  locale?: string
}

const statusMessages: Record<string, { en: string; zh: string }> = {
  confirmed: { en: 'Your order has been confirmed.', zh: '你的訂單已確認。' },
  processing: { en: 'Your order is being prepared.', zh: '你的訂單正在處理中。' },
  shipped: { en: 'Your order has been shipped!', zh: '你的訂單已發貨！' },
  delivered: { en: 'Your order has been delivered.', zh: '你的訂單已送達。' },
  cancelled: { en: 'Your order has been cancelled.', zh: '你的訂單已取消。' },
}

export function OrderStatusUpdateEmail({
  orderNumber,
  status,
  locale = 'en',
}: OrderStatusUpdateEmailProps) {
  const isZh = locale === 'zh'
  const message = statusMessages[status]

  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: 'sans-serif', backgroundColor: '#f6f9fc', padding: '20px' }}>
        <Container style={{ backgroundColor: '#ffffff', padding: '40px', borderRadius: '8px', maxWidth: '600px' }}>
          <Heading style={{ fontSize: '24px', marginBottom: '8px' }}>
            My Store
          </Heading>
          <Text style={{ fontSize: '16px', marginBottom: '8px' }}>
            {isZh ? '訂單狀態更新' : 'Order Status Update'}
          </Text>
          <Text style={{ color: '#666', marginBottom: '16px' }}>
            {isZh ? '訂單編號' : 'Order'}: <strong>{orderNumber}</strong>
          </Text>
          <Text style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '24px' }}>
            {message ? (isZh ? message.zh : message.en) : `Status: ${status}`}
          </Text>
          <Button
            href={`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/account/orders`}
            style={{
              backgroundColor: '#000',
              color: '#fff',
              padding: '12px 24px',
              borderRadius: '6px',
              textDecoration: 'none',
            }}
          >
            {isZh ? '查看訂單' : 'View Order'}
          </Button>
        </Container>
      </Body>
    </Html>
  )
}
