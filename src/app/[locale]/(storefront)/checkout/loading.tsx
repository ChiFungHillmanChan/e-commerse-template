import { SkeletonForm } from '@/components/ui/skeleton-form'

export default function Loading() {
  return (
    <div className="container mx-auto px-4 py-8">
      <SkeletonForm fields={8} />
    </div>
  )
}
