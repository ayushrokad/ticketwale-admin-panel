import { cn } from '@/lib/utils'

interface QrMatrixSvgProps {
  payload: string
  size?: number
  className?: string
  ariaLabel?: string
}

function isFinderCell(r: number, c: number, grid: number): boolean {
  const corners: Array<[number, number]> = [
    [0, 0],
    [0, grid - 7],
    [grid - 7, 0],
  ]
  for (const [tr, tc] of corners) {
    const dr = r - tr
    const dc = c - tc
    if (dr >= 0 && dr < 7 && dc >= 0 && dc < 7) {
      if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true
      if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true
      return false
    }
  }
  return false
}

function isFinderZone(r: number, c: number, grid: number): boolean {
  return (
    (r < 8 && c < 8) ||
    (r < 8 && c >= grid - 8) ||
    (r >= grid - 8 && c < 8)
  )
}

/**
 * Visual deterministic 21x21 pass matrix graphic representing a ticket's encoded code pattern.
 * Used on Ticket Details pass stubs alongside masked pass identification.
 */
export function QrMatrixSvg({
  payload,
  size = 148,
  className,
  ariaLabel = 'Ticket verification visual matrix',
}: QrMatrixSvgProps) {
  const grid = 21
  let seed = 2166136261
  for (let i = 0; i < payload.length; i++) {
    seed ^= payload.charCodeAt(i)
    seed = Math.imul(seed, 16777619)
  }

  const cells: Array<{ x: number; y: number }> = []
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      let dark = false
      if (isFinderZone(r, c, grid)) {
        dark = isFinderCell(r, c, grid)
      } else if (r === 6 || c === 6) {
        dark = (r + c) % 2 === 0
      } else {
        const bit = (seed ^ (r * 37 + c * 17) ^ ((r * c) << 3)) >>> 0
        dark = bit % 3 === 0 || bit % 7 === 1
      }
      if (dark) cells.push({ x: c, y: r })
    }
  }

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      width={size}
      height={size}
      viewBox={`-2 -2 ${grid + 4} ${grid + 4}`}
      className={cn('rounded-xl border border-tw-border bg-white p-2', className)}
    >
      <rect x={-2} y={-2} width={grid + 4} height={grid + 4} fill="#FFFFFF" />
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width={0.92}
          height={0.92}
          rx={0.12}
          fill="#141715"
        />
      ))}
    </svg>
  )
}
