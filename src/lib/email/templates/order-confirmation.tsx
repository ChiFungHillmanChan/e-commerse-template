import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Heading,
  Hr,
  Row,
  Column,
} from '@react-email/components'

interface OrderItem {
  name: string
  quantity: number
  price: number
}

interface OrderConfirmationEmailProps {
  orderNumber: string
  items: OrderItem[]
  subtotal: number
  shippingFee: number
  total: number
  shippingAddress: {
    line1?: string
    city?: string
    country?: string
  }
  locale?: string
}

export function OrderConfirmationEmail({
  orderNumber,
  items,
  subtotal,
  shippingFee,
  total,
  shippingAddress,
  locale = 'en',
}: OrderConfirmationEmailProps) {
  const isZh = locale === 'zh'

  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: 'sans-serif', backgroundColor: '#f6f9fc', padding: '20px' }}>
        <Container style={{ backgroundColor: '#ffffff', padding: '40px', borderRadius: '8px', maxWidth: '600px' }}>
          <Heading style={{ fontSize: '24px', marginBottom: '8px' }}>
            My Store
          </Heading>
          <Text style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px' }}>
            {isZh ? '感謝你的訂單' : 'Thank you for your order'}
          </Text>
          <Text style={{ color: '#666', marginBottom: '24px' }}>
            {isZh ? '訂單編號' : 'Order Number'}: <strong>{orderNumber}</strong>
          </Text>

          <Hr />

          {/* Items */}
          <Section style={{ marginTop: '16px', marginBottom: '16px' }}>
            {items.map((item, i) => (
              <Row key={i} style={{ marginBottom: '8px' }}>
                <Column style={{ width: '60%' }}>
                  <Text style={{ margin: 0 }}>{item.name} x{item.quantity}</Text>
                </Column>
                <Column style={{ width: '40%', textAlign: 'right' }}>
                  <Text style={{ margin: 0 }}>HK${item.price.toFixed(2)}</Text>
                </Column>
              </Row>
            ))}
          </Section>

          <Hr />

          {/* Totals */}
          <Section style={{ marginTop: '16px' }}>
            <Row>
              <Column><Text style={{ color: '#666', margin: '4px 0' }}>{isZh ? '小計' : 'Subtotal'}</Text></Column>
              <Column style={{ textAlign: 'right' }}><Text style={{ margin: '4px 0' }}>HK${subtotal.toFixed(2)}</Text></Column>
            </Row>
            <Row>
              <Column><Text style={{ color: '#666', margin: '4px 0' }}>{isZh ? '運費' : 'Shipping'}</Text></Column>
              <Column style={{ textAlign: 'right' }}><Text style={{ margin: '4px 0' }}>{shippingFee === 0 ? (isZh ? '免運費' : 'Free') : `HK$${shippingFee.toFixed(2)}`}</Text></Column>
            </Row>
            <Row>
              <Column><Text style={{ fontWeight: 'bold', margin: '8px 0' }}>{isZh ? '總計' : 'Total'}</Text></Column>
              <Column style={{ textAlign: 'right' }}><Text style={{ fontWeight: 'bold', fontSize: '18px', margin: '8px 0' }}>HK${total.toFixed(2)}</Text></Column>
            </Row>
          </Section>

          <Hr />

          {/* Shipping Address */}
          <Section style={{ marginTop: '16px' }}>
            <Text style={{ fontWeight: 'bold', marginBottom: '8px' }}>
              {isZh ? '送貨地址' : 'Shipping Address'}
            </Text>
            <Text style={{ color: '#666', margin: 0 }}>
              {[shippingAddress.line1, shippingAddress.city, shippingAddress.country].filter(Boolean).join(', ')}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
