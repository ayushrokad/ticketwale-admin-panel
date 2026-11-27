import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Syncs list filters, search strings, sort order, and page numbers with URL search params
 * so navigating into detail screens and returning preserves operator context.
 */
export function useQueryFilters() {
  const [searchParams, setSearchParams] = useSearchParams()

  const getParam = useCallback(
    (key: string, fallback = '') => searchParams.get(key) ?? fallback,
    [searchParams]
  )

  const setParams = useCallback(
    (updates: Record<string, string | null | undefined>, defaults: Record<string, string> = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(updates)) {
            const clean = v?.trim() ?? ''
            if (!clean || clean === defaults[k]) {
              next.delete(k)
            } else {
              next.set(k, clean)
            }
          }
          return next
        },
        { replace: true }
      )
    },
    [setSearchParams]
  )

  const clearParams = useCallback(
    (keys: string[]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const k of keys) next.delete(k)
          return next
        },
        { replace: true }
      )
    },
    [setSearchParams]
  )

  return { searchParams, getParam, setParams, clearParams }
}
