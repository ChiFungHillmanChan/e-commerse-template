import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  currentPage: number
  totalCount: number
  perPage: number
  basePath: string
  searchParams?: Record<string, string>
}

export function Pagination({ currentPage, totalCount, perPage, basePath, searchParams = {} }: PaginationProps) {
  const totalPages = Math.ceil(totalCount / perPage)
  if (totalPages <= 1) return null

  const from = (currentPage - 1) * perPage + 1
  const to = Math.min(currentPage * perPage, totalCount)

  function pageUrl(page: number) {
    const params = new URLSearchParams({ ...searchParams, page: String(page) })
    return `${basePath}?${params.toString()}`
  }

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Showing {from}-{to} of {totalCount}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={currentPage <= 1} asChild={currentPage > 1}>
          {currentPage > 1 ? (
            <Link href={pageUrl(currentPage - 1)}><ChevronLeft className="h-4 w-4" /></Link>
          ) : (
            <span><ChevronLeft className="h-4 w-4" /></span>
          )}
        </Button>
        <Button variant="outline" size="sm" disabled={currentPage >= totalPages} asChild={currentPage < totalPages}>
          {currentPage < totalPages ? (
            <Link href={pageUrl(currentPage + 1)}><ChevronRight className="h-4 w-4" /></Link>
          ) : (
            <span><ChevronRight className="h-4 w-4" /></span>
          )}
        </Button>
      </div>
    </div>
  )
}
