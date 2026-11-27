import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PaginationBarProps {
  page: number
  totalItems: number
  pageSize: number
  onPageChange: (nextPage: number) => void
  itemLabel?: string
  className?: string
}

/**
 * Safe pagination footer clamping out-of-range page numbers when filters narrow results.
 */
export function PaginationBar({
  page,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'items',
  className,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const endIdx = Math.min(totalItems, safePage * pageSize)

  if (totalItems <= pageSize && safePage === 1) {
    return null
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3 border-t border-tw-border-subtle px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <p className="tw-tabular text-tw-ink-muted">
        Showing <strong className="text-tw-ink">{startIdx}</strong>&ndash;
        <strong className="text-tw-ink">{endIdx}</strong> of{' '}
        <strong className="text-tw-ink">{totalItems}</strong> {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </Button>
        <span className="tw-tabular px-2 font-semibold text-tw-ink">
          {safePage} / {totalPages}
        </span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}
