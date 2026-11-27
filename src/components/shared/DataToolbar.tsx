import React from 'react'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface DataToolbarProps {
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  filters?: React.ReactNode
  actions?: React.ReactNode
  hasActiveFilters?: boolean
  onResetFilters?: () => void
  resultLabel?: string
  className?: string
}

/**
 * Single unified filter toolbar replacing duplicated status bars + tabs + clear controls.
 */
export function DataToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filters,
  actions,
  hasActiveFilters = false,
  onResetFilters,
  resultLabel,
  className,
}: DataToolbarProps) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted"
              aria-hidden="true"
            />
            <Input
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-10 pr-9"
              aria-label={searchPlaceholder}
            />
            {searchValue ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-2.5 rounded-md p-1 text-tw-ink-muted hover:bg-tw-subtle hover:text-tw-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {filters}

          {hasActiveFilters && onResetFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="w-fit text-xs"
            >
              <X className="h-3.5 w-3.5" />
              Reset filters
            </Button>
          ) : null}
        </div>

        {(actions || resultLabel) && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
            {resultLabel ? (
              <span className="tw-tabular text-xs font-medium text-tw-ink-muted">{resultLabel}</span>
            ) : null}
            {actions}
          </div>
        )}
      </div>
    </div>
  )
}
