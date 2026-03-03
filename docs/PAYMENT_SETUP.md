# Payment Setup Guide

This template supports four payment methods. Stripe is recommended as the primary method. The other methods are optional and specific to the Hong Kong market.

## Stripe (Credit Card / Apple Pay / Google Pay)

### Setup

1. Create a [Stripe account](https://stripe.com)
2. Get your API keys from the [Stripe Dashboard](https://dashboard.stripe.com/apikeys)
3. Add to `.env.local`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```

### Webhooks

**Development:**
```bash
stripe listen --forward-to localhost:3000/api/payments/stripe/webhook
```

**Production:**
- Add webhook endpoint in Stripe Dashboard → Webhooks
- URL: `https://your-domain.com/api/payments/stripe/webhook`
- Events: `checkout.session.completed`

### Apple Pay / Google Pay

Apple Pay and Google Pay are automatically available through Stripe Checkout. No additional configuration needed. They will appear based on the customer's device and browser support.

### Test Cards

| Card Number | Scenario |
|---|---|
| `4242 4242 4242 4242` | Successful payment |
| `4000 0000 0000 3220` | 3D Secure required |
| `4000 0000 0000 9995` | Declined |

---

## AlipayHK 支付寶香港

### Prerequisites

- An [Antom](https://global.alipay.com/platform/site/ihome) merchant account
- Approved for AlipayHK payment acceptance

### Setup

1. Apply for merchant account at [Antom Global](https://global.alipay.com)
2. Complete KYC verification
3. Get API credentials from Antom Dashboard
4. Add to `.env.local`:
   ```
   ANTOM_CLIENT_ID=your_client_id
   ANTOM_MERCHANT_PRIVATE_KEY=your_private_key
   ANTOM_ALIPAY_PUBLIC_KEY=alipay_public_key
   ANTOM_WEBHOOK_SECRET=your_webhook_secret
   ```

### How It Works

1. Customer selects AlipayHK at checkout
2. System creates payment via Antom API
3. **Desktop**: QR code displayed for scanning with AlipayHK app
4. **Mobile**: Deep link opens AlipayHK app directly
5. QR code expires after 30 minutes
6. Payment status updates via webhook + Supabase Realtime

### Sandbox Testing

Use Antom sandbox environment for testing. Set the API endpoint to sandbox URL in the provider configuration.

---

## PayMe (HSBC)

### Prerequisites

- An HSBC Business account
- PayMe Business merchant approval

### Setup

1. Apply for PayMe Business through your HSBC Business relationship manager
2. Complete merchant onboarding
3. Get API credentials from HSBC Developer Portal
4. Add to `.env.local`:
   ```
   PAYME_CLIENT_ID=your_client_id
   PAYME_CLIENT_SECRET=your_client_secret
   PAYME_SIGNING_KEY_ID=your_key_id
   PAYME_SIGNING_KEY=your_signing_key
   PAYME_WEBHOOK_SECRET=your_webhook_secret
   ```

### How It Works

1. Customer selects PayMe at checkout
2. System creates payment request via PayMe Business API
3. **Desktop**: QR code displayed for scanning
4. **Mobile**: App link opens PayMe app directly
5. QR code expires after 5 minutes
6. Payment confirmed via webhook

### Sandbox Testing

Use `sandbox.api.payme.hsbc.com.hk` for testing.

---

## FPS 轉數快 (Faster Payment System)

### Prerequisites

- A bank account registered with FPS
- FPS ID (phone number or email registered with your bank)

### Setup

1. Register for FPS with your bank
2. Note your FPS ID and bank code
3. Add to `.env.local`:
   ```
   FPS_MERCHANT_ID=your_fps_id
   FPS_MERCHANT_ACCOUNT=your_account_number
   FPS_BANK_CODE=your_bank_code
   ```

### How It Works

1. Customer selects FPS at checkout
2. System generates EMVCo-compliant QR code with payment amount and reference
3. **Desktop**: QR code displayed for scanning with banking app
4. **Mobile**: `fps://` deep link opens banking app
5. **No automatic confirmation** - FPS payments require manual verification
6. Admin confirms payment in the admin panel → Payments page

### Manual Confirmation Flow

Since FPS doesn't provide webhooks:
1. Order is created with "pending" status
2. Customer transfers the exact amount via FPS
3. Admin checks bank account for incoming transfer
4. Admin clicks "Confirm Payment" in admin panel
5. Order status updates to "confirmed"

### Important Notes

- The QR code includes the exact amount and order reference number
- Instruct customers to transfer the **exact amount** shown
- The order reference in the QR code helps match payments to orders
- Consider setting up bank notifications for incoming FPS transfers

---

## Enabling/Disabling Payment Methods

Payment methods can be toggled in the Admin Panel → Settings → Payment Methods.

Alternatively, update directly in Supabase:
```sql
UPDATE store_settings SET value = 'true' WHERE key = 'enable_alipay_hk';
UPDATE store_settings SET value = 'true' WHERE key = 'enable_payme';
UPDATE store_settings SET value = 'true' WHERE key = 'enable_fps';
```
