'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, FolderTree, Loader2 } from 'lucide-react'
import type { Database } from '@/lib/supabase/types'

type Category = Database['public']['Tables']['categories']['Row']

interface Props {
  categories: Category[]
  locale: string
}

export function CategoriesManager({ categories: initialCategories, locale }: Props) {
  const t = useTranslations('admin.categories')
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [saving, setSaving] = useState(false)

  const [nameEn, setNameEn] = useState('')
  const [nameZh, setNameZh] = useState('')
  const [parentId, setParentId] = useState<string>('')
  const [sortOrder, setSortOrder] = useState('0')

  const topLevel = initialCategories.filter((c) => !c.parent_id)
  const getChildren = (parentId: string) =>
    initialCategories.filter((c) => c.parent_id === parentId)

  function openNew() {
    setEditing(null)
    setNameEn('')
    setNameZh('')
    setParentId('')
    setSortOrder('0')
    setDialogOpen(true)
  }

  function openEdit(cat: Category) {
    setEditing(cat)
    setNameEn(cat.name_en)
    setNameZh(cat.name_zh)
    setParentId(cat.parent_id ?? '')
    setSortOrder(String(cat.sort_order))
    setDialogOpen(true)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const body = {
        name_en: nameEn,
        name_zh: nameZh,
        slug: nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        parent_id: parentId || null,
        sort_order: parseInt(sortOrder) || 0,
        is_active: true,
      }

      const url = editing
        ? `/api/admin/categories/${editing.id}`
        : '/api/admin/categories'
      const method = editing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) throw new Error('Failed to save')
      toast.success('Category saved')
      setDialogOpen(false)
      router.refresh()
    } catch {
      toast.error('Failed to save category')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this category?')) return
    try {
      const res = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete')
      toast.success('Category deleted')
      router.refresh()
    } catch {
      toast.error('Failed to delete category')
    }
  }

  function CategoryItem({ cat, depth = 0 }: { cat: Category; depth?: number }) {
    const children = getChildren(cat.id)
    return (
      <div>
        <div
          className="flex items-center justify-between rounded-lg border bg-card p-3"
          style={{ marginLeft: depth * 24 }}
        >
          <div className="flex items-center gap-3">
            <FolderTree className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="font-medium">
                {locale === 'zh' ? cat.name_zh : cat.name_en}
              </p>
              <p className="text-xs text-muted-foreground">
                {cat.name_en} / {cat.name_zh}
              </p>
            </div>
            {!cat.is_active && <Badge variant="secondary">Inactive</Badge>}
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={() => openEdit(cat)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete(cat.id)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>
        {children.map((child) => (
          <CategoryItem key={child.id} cat={child} depth={depth + 1} />
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" />
          {t('addCategory')}
        </Button>
      </div>

      <div className="space-y-2">
        {topLevel.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No categories yet. Add your first category.
            </CardContent>
          </Card>
        ) : (
          topLevel.map((cat) => <CategoryItem key={cat.id} cat={cat} />)
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? t('editCategory') : t('addCategory')}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>{t('nameEn')}</Label>
              <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </div>
            <div>
              <Label>{t('nameZh')}</Label>
              <Input value={nameZh} onChange={(e) => setNameZh(e.target.value)} />
            </div>
            <div>
              <Label>{t('parent')}</Label>
              <Select value={parentId} onValueChange={setParentId}>
                <SelectTrigger>
                  <SelectValue placeholder={t('noParent')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t('noParent')}</SelectItem>
                  {initialCategories
                    .filter((c) => c.id !== editing?.id)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name_en} / {c.name_zh}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sort Order</Label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving || !nameEn || !nameZh}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
