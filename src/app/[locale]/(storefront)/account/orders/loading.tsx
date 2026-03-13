import { SkeletonTable } from '@/components/ui/skeleton-table'

export default function Loading() {
  return (
    <div className="container mx-auto px-4 py-8">
      <SkeletonTable rows={5} columns={5} />
    </div>
  )
}
