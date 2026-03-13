import { SkeletonForm } from '@/components/ui/skeleton-form'

export default function Loading() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <SkeletonForm fields={4} />
    </div>
  )
}
