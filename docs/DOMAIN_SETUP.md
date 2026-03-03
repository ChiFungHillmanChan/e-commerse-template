# Custom Domain Setup

## Step 1: Add Domain in Vercel

1. Go to your Vercel project → **Settings → Domains**
2. Add your domain (e.g., `mystore.com`)
3. Vercel will provide DNS records to configure

## Step 2: Configure DNS

Add the following DNS records at your domain registrar:

### For apex domain (mystore.com):
| Type | Name | Value |
|------|------|-------|
| A | @ | 76.76.21.21 |

### For www subdomain:
| Type | Name | Value |
|------|------|-------|
| CNAME | www | cname.vercel-dns.com |

## Step 3: Update Environment Variables

Update these in Vercel:

```
NEXT_PUBLIC_SITE_URL=https://mystore.com
```

## Step 4: Update Supabase

1. Go to Supabase Dashboard → **Authentication → URL Configuration**
2. Set **Site URL** to `https://mystore.com`
3. Add `https://mystore.com/**` to **Redirect URLs**

## Step 5: Update Payment Provider URLs

### Stripe
- Update webhook endpoint URL in Stripe Dashboard

### AlipayHK (Antom)
- Update callback URL in Antom Dashboard

### PayMe
- Update webhook URL in HSBC PayMe settings

## Step 6: SSL Certificate

Vercel automatically provisions and renews SSL certificates for your domain. No manual action needed.

## Step 7: Verify

1. Visit `https://mystore.com` - should load your store
2. Visit `https://www.mystore.com` - should redirect to apex domain
3. Check that all payment webhooks are working with the new domain
4. Verify sitemap at `https://mystore.com/sitemap.xml`
5. Submit sitemap to Google Search Console
