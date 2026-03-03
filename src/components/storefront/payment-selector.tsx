'use client'

import { useTranslations } from 'next-intl'
import { CreditCard, QrCode, Smartphone } from 'lucide-react'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { PAYMENT_METHODS } from '@/lib/constants'

type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS]

interface PaymentSelectorProps {
  value: PaymentMethod
  onChange: (value: PaymentMethod) => void
  enabledMethods: PaymentMethod[]
}

const methodIcons: Record<PaymentMethod, React.ReactNode> = {
  stripe: <CreditCard className="h-5 w-5" />,
  alipay_hk: <Smartphone className="h-5 w-5" />,
  payme: <Smartphone className="h-5 w-5" />,
  fps: <QrCode className="h-5 w-5" />,
}

const methodColors: Record<PaymentMethod, string> = {
  stripe: 'border-blue-500/50 bg-blue-50 dark:bg-blue-950/20',
  alipay_hk: 'border-sky-500/50 bg-sky-50 dark:bg-sky-950/20',
  payme: 'border-red-500/50 bg-red-50 dark:bg-red-950/20',
  fps: 'border-green-500/50 bg-green-50 dark:bg-green-950/20',
}

export function PaymentSelector({
  value,
  onChange,
  enabledMethods,
}: PaymentSelectorProps) {
  const t = useTranslations('storefront.payment')

  const methodLabels: Record<PaymentMethod, string> = {
    stripe: t('stripe'),
    alipay_hk: t('alipayHk'),
    payme: t('payme'),
    fps: t('fps'),
  }

  return (
    <RadioGroup
      value={value}
      onValueChange={(v) => onChange(v as PaymentMethod)}
      className="grid gap-3"
    >
      {enabledMethods.map((method) => (
        <div key={method}>
          <RadioGroupItem
            value={method}
            id={`payment-${method}`}
            className="peer sr-only"
          />
          <Label
            htmlFor={`payment-${method}`}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors',
              'hover:bg-accent peer-data-[state=checked]:border-primary',
              value === method && methodColors[method]
            )}
          >
            {methodIcons[method]}
            <span className="font-medium">{methodLabels[method]}</span>
          </Label>
        </div>
      ))}
    </RadioGroup>
  )
}
