'use client'

import { useEffect, useState } from 'react'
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

export default function NewProductPage() {
  const t = useTranslations('admin.products')
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])

  // Form state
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
    fetch('/api/admin/categories')
      .then((r) => r.json())
      .then((data) => setCategories(data.categories ?? []))
      .catch(() => {})
  }, [])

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

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to create product')
      }

      toast.success(t('saved'))
      router.push('/admin/products')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-3xl font-bold">{t('addProduct')}</h1>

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
                  <Input
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>{t('descriptionEn')}</Label>
                  <Textarea
                    value={descEn}
                    onChange={(e) => setDescEn(e.target.value)}
                    rows={4}
                  />
                </div>
              </TabsContent>
              <TabsContent value="zh" className="space-y-4">
                <div>
                  <Label>{t('nameZh')}</Label>
                  <Input
                    value={nameZh}
                    onChange={(e) => setNameZh(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>{t('descriptionZh')}</Label>
                  <Textarea
                    value={descZh}
                    onChange={(e) => setDescZh(e.target.value)}
                    rows={4}
                  />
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
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeVariant(idx)}
                >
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
                  <Input
                    value={seoTitleEn}
                    onChange={(e) => setSeoTitleEn(e.target.value)}
                  />
                </div>
                <div>
                  <Label>{t('seoDescEn')}</Label>
                  <Textarea
                    value={seoDescEn}
                    onChange={(e) => setSeoDescEn(e.target.value)}
                    rows={3}
                  />
                </div>
              </TabsContent>
              <TabsContent value="zh" className="space-y-4">
                <div>
                  <Label>{t('seoTitleZh')}</Label>
                  <Input
                    value={seoTitleZh}
                    onChange={(e) => setSeoTitleZh(e.target.value)}
                  />
                </div>
                <div>
                  <Label>{t('seoDescZh')}</Label>
                  <Textarea
                    value={seoDescZh}
                    onChange={(e) => setSeoDescZh(e.target.value)}
                    rows={3}
                  />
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
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/admin/products')}
          >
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
