import {
  Html,
  Head,
  Body,
  Container,
  Text,
  Heading,
  Hr,
} from '@react-email/components'

interface PaymentConfirmedEmailProps {
  orderNumber: string
  paymentMethod: string
  amount: number
  locale?: string
}

const methodNames: Record<string, { en: string; zh: string }> = {
  stripe: { en: 'Credit Card', zh: '信用卡' },
  alipay_hk: { en: 'AlipayHK', zh: 'AlipayHK' },
  payme: { en: 'PayMe', zh: 'PayMe' },
  fps: { en: 'FPS', zh: '轉數快' },
}

export function PaymentConfirmedEmail({
  orderNumber,
  paymentMethod,
  amount,
  locale = 'en',
}: PaymentConfirmedEmailProps) {
  const isZh = locale === 'zh'
  const method = methodNames[paymentMethod] || { en: paymentMethod, zh: paymentMethod }

  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: 'sans-serif', backgroundColor: '#f6f9fc', padding: '20px' }}>
        <Container style={{ backgroundColor: '#ffffff', padding: '40px', borderRadius: '8px', maxWidth: '600px' }}>
          <Heading style={{ fontSize: '24px', marginBottom: '8px' }}>
            My Store
          </Heading>
          <Text style={{ fontSize: '18px', fontWeight: 'bold', color: '#22c55e', marginBottom: '16px' }}>
            {isZh ? '付款確認' : 'Payment Confirmed'}
          </Text>

          <Hr />

          <Text style={{ color: '#666', marginTop: '16px' }}>
            {isZh ? '訂單編號' : 'Order'}: <strong>{orderNumber}</strong>
          </Text>
          <Text style={{ color: '#666' }}>
            {isZh ? '付款方式' : 'Payment Method'}: <strong>{isZh ? method.zh : method.en}</strong>
          </Text>
          <Text style={{ fontSize: '20px', fontWeight: 'bold', marginTop: '16px' }}>
            HK${amount.toFixed(2)}
          </Text>

          <Hr style={{ marginTop: '24px' }} />

          <Text style={{ color: '#999', fontSize: '14px', marginTop: '16px' }}>
            {isZh
              ? '感謝你的付款。我們會盡快處理你的訂單。'
              : 'Thank you for your payment. We will process your order shortly.'}
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
