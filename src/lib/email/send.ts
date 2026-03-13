import { Resend } from 'resend'
import { ReactElement } from 'react'

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null

const fromEmail = process.env.EMAIL_FROM || 'noreply@example.com'

export async function sendEmail({
  to,
  subject,
  template,
}: {
  to: string
  subject: string
  template: ReactElement
}): Promise<boolean> {
  if (!resend) {
    console.warn('⚠️  Email not configured (RESEND_API_KEY missing), skipping:', subject)
    return false
  }

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to,
      subject,
      react: template,
    })

    if (error) {
      console.error('Email send error:', error)
      return false
    }

    return true
  } catch (err) {
    console.error('Email send failed:', err)
    return false
  }
}
