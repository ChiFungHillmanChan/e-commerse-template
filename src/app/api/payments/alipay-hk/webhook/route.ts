import { NextResponse } from 'next/server'
import { alipayHkProvider } from '@/lib/payments/alipay-hk'

export async function POST(request: Request) {
  try {
    const result = await alipayHkProvider.handleWebhook!(request)

    return NextResponse.json({
      result: {
        resultCode: 'SUCCESS',
        resultStatus: 'S',
        resultMessage: 'success',
      },
    })
  } catch (error) {
    console.error('AlipayHK webhook error:', error)

    const message = error instanceof Error ? error.message : 'Webhook processing failed'

    if (message.includes('signature')) {
      return NextResponse.json(
        {
          result: {
            resultCode: 'INVALID_SIGNATURE',
            resultStatus: 'F',
            resultMessage: message,
          },
        },
        { status: 401 }
      )
    }

    return NextResponse.json(
      {
        result: {
          resultCode: 'SYSTEM_ERROR',
          resultStatus: 'F',
          resultMessage: 'Webhook processing failed',
        },
      },
      { status: 500 }
    )
  }
}
