import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

interface PageContent {
  titleEn: string
  titleZh: string
  contentEn: string
  contentZh: string
}

const staticPages: Record<string, PageContent> = {
  about: {
    titleEn: 'About Us',
    titleZh: '關於我們',
    contentEn:
      'Welcome to our store. We are dedicated to providing high-quality products at competitive prices with excellent customer service. Based in Hong Kong, we ship locally and internationally.\n\nOur mission is to make online shopping simple, enjoyable, and reliable. We carefully curate our product selection to ensure every item meets our quality standards.\n\nIf you have any questions, please do not hesitate to reach out to our customer support team.',
    contentZh:
      '歡迎來到我們的商店。我們致力於以具競爭力的價格提供優質產品和卓越的客戶服務。我們位於香港，提供本地及國際配送服務。\n\n我們的使命是讓網上購物變得簡單、愉快和可靠。我們精心策劃產品選擇，確保每件商品都符合我們的品質標準。\n\n如有任何問題，請隨時聯繫我們的客戶服務團隊。',
  },
  contact: {
    titleEn: 'Contact Us',
    titleZh: '聯絡我們',
    contentEn:
      'We would love to hear from you! Here is how you can reach us:\n\nEmail: support@mystore.com\nPhone: +852 1234 5678\nAddress: 123 Example Street, Central, Hong Kong\n\nBusiness Hours:\nMonday - Friday: 9:00 AM - 6:00 PM (HKT)\nSaturday: 10:00 AM - 4:00 PM (HKT)\nSunday: Closed\n\nFor order inquiries, please include your order number in the message so we can assist you more quickly.',
    contentZh:
      '我們很樂意聽取您的意見！以下是聯絡方式：\n\n電郵：support@mystore.com\n電話：+852 1234 5678\n地址：香港中環範例街123號\n\n營業時間：\n星期一至五：上午9:00 - 下午6:00（香港時間）\n星期六：上午10:00 - 下午4:00（香港時間）\n星期日：休息\n\n如有訂單查詢，請在訊息中附上訂單編號，以便我們更快地為您提供協助。',
  },
  terms: {
    titleEn: 'Terms of Service',
    titleZh: '服務條款',
    contentEn:
      'By using our website and services, you agree to the following terms and conditions.\n\n1. General\nThese terms apply to all users of our website. By accessing or using our services, you agree to be bound by these terms.\n\n2. Products\nAll products are subject to availability. Prices are listed in HKD and may change without prior notice.\n\n3. Orders\nWe reserve the right to refuse or cancel any order for any reason. Once an order is confirmed, it will be processed and shipped accordingly.\n\n4. Payment\nWe accept credit cards, AlipayHK, PayMe, and FPS. All payments are processed securely.\n\n5. Shipping\nDelivery times may vary depending on location. We are not responsible for delays caused by third-party carriers.\n\n6. Returns\nPlease refer to our Returns & Refunds policy for details on our return process.',
    contentZh:
      '使用我們的網站和服務，即表示您同意以下條款和條件。\n\n1. 一般條款\n這些條款適用於我們網站的所有用戶。使用我們的服務即表示您同意受這些條款約束。\n\n2. 產品\n所有產品視供應情況而定。價格以港幣列出，可能會在不另行通知的情況下更改。\n\n3. 訂單\n我們保留以任何理由拒絕或取消訂單的權利。訂單確認後將被處理和發貨。\n\n4. 付款\n我們接受信用卡、支付寶香港、PayMe和轉數快。所有付款均安全處理。\n\n5. 配送\n配送時間可能因地點而異。我們不對第三方承運商造成的延誤負責。\n\n6. 退貨\n有關退貨流程的詳情，請參閱我們的退貨退款政策。',
  },
  privacy: {
    titleEn: 'Privacy Policy',
    titleZh: '私隱政策',
    contentEn:
      'Your privacy is important to us. This policy explains how we collect, use, and protect your personal information.\n\n1. Information We Collect\nWe collect information you provide when creating an account, placing orders, and contacting us. This includes your name, email, phone number, and shipping address.\n\n2. How We Use Your Information\nWe use your information to process orders, communicate with you, and improve our services. We do not sell your personal information to third parties.\n\n3. Data Security\nWe use industry-standard security measures to protect your information. Payment data is processed securely through our payment partners.\n\n4. Cookies\nOur website uses cookies to improve your browsing experience. You can manage your cookie preferences through your browser settings.\n\n5. Your Rights\nYou have the right to access, update, or delete your personal information. Contact us if you wish to exercise these rights.',
    contentZh:
      '您的私隱對我們非常重要。本政策說明我們如何收集、使用和保護您的個人資料。\n\n1. 我們收集的資料\n我們收集您在建立帳戶、下訂單和聯絡我們時提供的資料，包括姓名、電郵、電話號碼和送貨地址。\n\n2. 我們如何使用您的資料\n我們使用您的資料來處理訂單、與您溝通和改善我們的服務。我們不會將您的個人資料出售給第三方。\n\n3. 數據安全\n我們使用業界標準的安全措施來保護您的資料。付款數據通過我們的支付合作夥伴安全處理。\n\n4. Cookies\n我們的網站使用cookies來改善您的瀏覽體驗。您可以通過瀏覽器設置管理您的cookie偏好。\n\n5. 您的權利\n您有權訪問、更新或刪除您的個人資料。如您希望行使這些權利，請聯絡我們。',
  },
  shipping: {
    titleEn: 'Shipping Policy',
    titleZh: '配送政策',
    contentEn:
      'We offer reliable shipping within Hong Kong and internationally.\n\nLocal Delivery (Hong Kong):\n- Standard delivery: 2-4 business days\n- Express delivery: 1-2 business days\n- Free shipping on orders over HK$500\n- Flat rate HK$50 for orders under HK$500\n\nInternational Shipping:\n- Delivery times vary by destination\n- Shipping fees calculated at checkout\n\nTracking:\nAll orders come with a tracking number. You can track your order status on our website.\n\nNote: Delivery times are estimates and may be affected by public holidays or unforeseen circumstances.',
    contentZh:
      '我們提供可靠的香港本地及國際配送服務。\n\n本地配送（香港）：\n- 標準配送：2-4個工作天\n- 快速配送：1-2個工作天\n- 訂單滿HK$500免運費\n- 訂單不足HK$500統一收費HK$50\n\n國際配送：\n- 配送時間因目的地而異\n- 運費在結賬時計算\n\n追蹤：\n所有訂單均附有追蹤編號。您可以在我們的網站上追蹤訂單狀態。\n\n注意：配送時間為預計時間，可能受公眾假期或不可預見因素影響。',
  },
  returns: {
    titleEn: 'Returns & Refunds',
    titleZh: '退貨與退款',
    contentEn:
      'We want you to be completely satisfied with your purchase.\n\nReturn Policy:\n- Items can be returned within 14 days of delivery\n- Items must be unused and in original packaging\n- Some items (e.g., perishables, personalized products) are non-returnable\n\nHow to Return:\n1. Contact our support team with your order number\n2. We will provide a return authorization and instructions\n3. Ship the item back to us\n4. Refund will be processed within 5-7 business days after we receive the item\n\nRefunds:\n- Refunds are issued to the original payment method\n- Shipping fees are non-refundable unless the return is due to our error\n\nExchanges:\nWe currently do not offer direct exchanges. Please return the item and place a new order.',
    contentZh:
      '我們希望您對購買完全滿意。\n\n退貨政策：\n- 商品可在收到後14天內退貨\n- 商品必須未使用且包裝完好\n- 某些商品（如易腐品、個人化產品）不可退貨\n\n如何退貨：\n1. 聯絡我們的客服團隊並提供訂單編號\n2. 我們將提供退貨授權和說明\n3. 將商品寄回給我們\n4. 退款將在收到商品後5-7個工作天內處理\n\n退款：\n- 退款將退回至原始付款方式\n- 運費不可退款，除非退貨原因是我們的失誤\n\n換貨：\n我們目前不提供直接換貨。請退回商品並下新訂單。',
  },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const page = staticPages[slug]
  if (!page) return { title: 'Page Not Found' }

  const title = locale === 'zh' ? page.titleZh : page.titleEn
  return { title }
}

export function generateStaticParams() {
  return Object.keys(staticPages).map((slug) => ({ slug }))
}

export default async function StaticPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const tCommon = await getTranslations('common')

  const page = staticPages[slug]
  if (!page) notFound()

  const title = locale === 'zh' ? page.titleZh : page.titleEn
  const content = locale === 'zh' ? page.contentZh : page.contentEn

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <nav className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {tCommon('nav.home')}
        </Link>
        <span>/</span>
        <span className="text-foreground">{title}</span>
      </nav>

      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <Separator className="my-6" />

      <div className="prose prose-neutral max-w-none dark:prose-invert">
        {content.split('\n\n').map((paragraph, index) => (
          <p key={index} className="whitespace-pre-line text-muted-foreground">
            {paragraph}
          </p>
        ))}
      </div>

      <div className="mt-10 flex justify-center">
        <Link href="/">
          <Button variant="outline">{tCommon('actions.back')}</Button>
        </Link>
      </div>
    </div>
  )
}
