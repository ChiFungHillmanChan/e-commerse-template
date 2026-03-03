'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ImageUploader } from '@/components/admin/image-uploader'
import { toast } from 'sonner'
import { Loader2, Plus, Trash2 } from 'lucide-react'

interface Category {
  id: string
  name_en: string
  name_zh: string
}

interface Variant {
  name: string
  options: string[]
}

export default function EditProductPage() {
  const t = useTranslations('admin.products')
  const router = useRouter()
  const params = useParams()
  const productId = params.id as string

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])

  const [nameEn, setNameEn] = useState('')
  const [nameZh, setNameZh] = useState('')
  const [descEn, setDescEn] = useState('')
  const [descZh, setDescZh] = useState('')
  const [price, setPrice] = useState('')
  const [compareAtPrice, setCompareAtPrice] = useState('')
  const [sku, setSku] = useState('')
  const [stock, setStock] = useState('0')
  const [categoryId, setCategoryId] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [isActive, setIsActive] = useState(true)
  const [isFeatured, setIsFeatured] = useState(false)
  const [variants, setVariants] = useState<Variant[]>([])
  const [seoTitleEn, setSeoTitleEn] = useState('')
  const [seoTitleZh, setSeoTitleZh] = useState('')
  const [seoDescEn, setSeoDescEn] = useState('')
  const [seoDescZh, setSeoDescZh] = useState('')

  useEffect(() => {
    Promise.all([
      fetch(`/api/admin/products/${productId}`).then((r) => r.json()),
      fetch('/api/admin/categories').then((r) => r.json()),
    ])
      .then(([productData, catData]) => {
        const p = productData.product
        if (!p) {
          toast.error('Product not found')
          router.push('/admin/products')
          return
        }
        setNameEn(p.name_en ?? '')
        setNameZh(p.name_zh ?? '')
        setDescEn(p.description_en ?? '')
        setDescZh(p.description_zh ?? '')
        setPrice(String(p.price ?? ''))
        setCompareAtPrice(p.compare_at_price ? String(p.compare_at_price) : '')
        setSku(p.sku ?? '')
        setStock(String(p.stock ?? 0))
        setCategoryId(p.category_id ?? '')
        setImages(p.images ?? [])
        setIsActive(p.is_active ?? true)
        setIsFeatured(p.is_featured ?? false)
        setVariants(Array.isArray(p.variants) ? p.variants : [])
        setSeoTitleEn(p.seo_title_en ?? '')
        setSeoTitleZh(p.seo_title_zh ?? '')
        setSeoDescEn(p.seo_description_en ?? '')
        setSeoDescZh(p.seo_description_zh ?? '')
        setCategories(catData.categories ?? [])
      })
      .catch(() => toast.error('Failed to load product'))
      .finally(() => setLoading(false))
  }, [productId, router])

  function addVariant() {
    setVariants([...variants, { name: '', options: [''] }])
  }

  function removeVariant(idx: number) {
    setVariants(variants.filter((_, i) => i !== idx))
  }

  function updateVariantName(idx: number, name: string) {
    const next = [...variants]
    next[idx] = { ...next[idx], name }
    setVariants(next)
  }

  function updateVariantOptions(idx: number, options: string) {
    const next = [...variants]
    next[idx] = { ...next[idx], options: options.split(',').map((s) => s.trim()) }
    setVariants(next)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const body = {
        name_en: nameEn,
        name_zh: nameZh,
        description_en: descEn || null,
        description_zh: descZh || null,
        price: parseFloat(price) || 0,
        compare_at_price: compareAtPrice ? parseFloat(compareAtPrice) : null,
        sku: sku || null,
        stock: parseInt(stock) || 0,
        category_id: categoryId || null,
        images,
        is_active: isActive,
        is_featured: isFeatured,
        variants: variants.filter((v) => v.name),
        seo_title_en: seoTitleEn || null,
        seo_title_zh: seoTitleZh || null,
        seo_description_en: seoDescEn || null,
        seo_description_zh: seoDescZh || null,
      }

      const res = await fetch(`/api/admin/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to update product')
      }

      toast.success(t('saved'))
      router.push('/admin/products')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-3xl font-bold">{t('editProduct')}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Name & Description */}
        <Card>
          <CardHeader>
            <CardTitle>{t('productName')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="en" className="w-full">
              <TabsList>
                <TabsTrigger value="en">English</TabsTrigger>
                <TabsTrigger value="zh">Chinese</TabsTrigger>
              </TabsList>
              <TabsContent value="en" className="space-y-4">
                <div>
                  <Label>{t('nameEn')}</Label>
                  <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
                </div>
                <div>
                  <Label>{t('descriptionEn')}</Label>
                  <Textarea value={descEn} onChange={(e) => setDescEn(e.target.value)} rows={4} />
                </div>
              </TabsContent>
              <TabsContent value="zh" className="space-y-4">
                <div>
                  <Label>{t('nameZh')}</Label>
                  <Input value={nameZh} onChange={(e) => setNameZh(e.target.value)} required />
                </div>
                <div>
                  <Label>{t('descriptionZh')}</Label>
                  <Textarea value={descZh} onChange={(e) => setDescZh(e.target.value)} rows={4} />
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Pricing & Inventory */}
        <Card>
          <CardHeader>
            <CardTitle>{t('price')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>{t('price')}</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>{t('compareAtPrice')}</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
              />
            </div>
            <div>
              <Label>{t('sku')}</Label>
              <Input value={sku} onChange={(e) => setSku(e.target.value)} />
            </div>
            <div>
              <Label>{t('stock')}</Label>
              <Input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* Category */}
        <Card>
          <CardHeader>
            <CardTitle>{t('category')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name_en} / {cat.name_zh}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Images */}
        <Card>
          <CardHeader>
            <CardTitle>{t('images')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageUploader images={images} onChange={setImages} />
          </CardContent>
        </Card>

        {/* Variants */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              {t('variants')}
              <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                <Plus className="mr-1 h-3 w-3" /> Add
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {variants.length === 0 && (
              <p className="text-sm text-muted-foreground">No variants added.</p>
            )}
            {variants.map((v, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="flex-1 space-y-2">
                  <Input
                    placeholder="Variant name (e.g. Size, Color)"
                    value={v.name}
                    onChange={(e) => updateVariantName(idx, e.target.value)}
                  />
                  <Input
                    placeholder="Options (comma-separated, e.g. S, M, L)"
                    value={v.options.join(', ')}
                    onChange={(e) => updateVariantOptions(idx, e.target.value)}
                  />
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => removeVariant(idx)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* SEO */}
        <Card>
          <CardHeader>
            <CardTitle>{t('seo')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="en" className="w-full">
              <TabsList>
                <TabsTrigger value="en">English</TabsTrigger>
                <TabsTrigger value="zh">Chinese</TabsTrigger>
              </TabsList>
              <TabsContent value="en" className="space-y-4">
                <div>
                  <Label>{t('seoTitleEn')}</Label>
                  <Input value={seoTitleEn} onChange={(e) => setSeoTitleEn(e.target.value)} />
                </div>
                <div>
                  <Label>{t('seoDescEn')}</Label>
                  <Textarea value={seoDescEn} onChange={(e) => setSeoDescEn(e.target.value)} rows={3} />
                </div>
              </TabsContent>
              <TabsContent value="zh" className="space-y-4">
                <div>
                  <Label>{t('seoTitleZh')}</Label>
                  <Input value={seoTitleZh} onChange={(e) => setSeoTitleZh(e.target.value)} />
                </div>
                <div>
                  <Label>{t('seoDescZh')}</Label>
                  <Textarea value={seoDescZh} onChange={(e) => setSeoDescZh(e.target.value)} rows={3} />
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Toggles */}
        <Card>
          <CardContent className="flex flex-col gap-4 pt-6">
            <div className="flex items-center justify-between">
              <Label>{t('active')}</Label>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <Label>{t('featured')}</Label>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.push('/admin/products')}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Product
          </Button>
        </div>
      </form>
    </div>
  )
}
