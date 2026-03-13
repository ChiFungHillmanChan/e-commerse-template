'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth/auth-provider'
import { createClient } from '@/lib/supabase/client'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'

export default function ProfilePage() {
  const t = useTranslations('common.auth')
  const tActions = useTranslations('common.actions')
  const { user } = useAuth()
  const supabase = createClient()
  const [isLoading, setIsLoading] = useState(false)
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    district: '',
  })

  useEffect(() => {
    if (!user) return
    supabase
      .from('customers')
      .select('*')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          const addr = data.address as { address?: string; city?: string; district?: string } | null
          setForm({
            firstName: data.first_name || '',
            lastName: data.last_name || '',
            phone: data.phone || '',
            address: addr?.address || '',
            city: addr?.city || '',
            district: addr?.district || '',
          })
        }
      })
  }, [user, supabase])

  function updateField(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setIsLoading(true)

    const { error } = await supabase
      .from('customers')
      .update({
        first_name: form.firstName,
        last_name: form.lastName,
        phone: form.phone,
        address: {
          address: form.address,
          city: form.city,
          district: form.district,
        },
      })
      .eq('id', user.id)

    setIsLoading(false)
    if (error) {
      toast.error('Failed to update profile')
      return
    }
    toast.success('Profile updated')
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>Edit Profile</CardTitle>
        </CardHeader>
        <form onSubmit={handleSave}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">{t('firstName')}</Label>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={e => updateField('firstName', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">{t('lastName')}</Label>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={e => updateField('lastName', e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">{t('phone')}</Label>
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={e => updateField('phone', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={form.address}
                onChange={e => updateField('address', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={form.city}
                  onChange={e => updateField('city', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="district">District</Label>
                <Input
                  id="district"
                  value={form.district}
                  onChange={e => updateField('district', e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? tActions('loading') : tActions('save')}
            </Button>
          </CardContent>
        </form>
      </Card>
    </div>
  )
}
