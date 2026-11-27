import { CalendarClock, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/controls'
import { Input, Label, Textarea } from '@/components/ui/input'
import { formatDateRange } from '@/lib/utils'
import type { TicketTypeOption } from '@/types/ticketwale'

export interface TicketCategoryDraft {
  id?: string
  name: string
  ticketType: TicketTypeOption
  description: string
  price: string
  personsPerTicket: string
  totalQuantity: string
  isActive: boolean
  seasonPassStartsAt?: string
  seasonPassEndsAt?: string
}

export function createEmptyCategoryDraft(): TicketCategoryDraft {
  return {
    name: '',
    ticketType: 'Regular',
    description: '',
    price: '',
    personsPerTicket: '1',
    totalQuantity: '',
    isActive: true,
    seasonPassStartsAt: '',
    seasonPassEndsAt: '',
  }
}

interface TicketCategoryFormProps {
  mode: 'single' | 'multiple'
  onModeChange: (mode: 'single' | 'multiple') => void
  categories: TicketCategoryDraft[]
  onChange: (next: TicketCategoryDraft[]) => void
  bookingStartsAt: string
  bookingEndsAt: string
  zoneCapacity: number
}

export function TicketCategoryForm({
  mode,
  onModeChange,
  categories,
  onChange,
  bookingStartsAt,
  bookingEndsAt,
  zoneCapacity,
}: TicketCategoryFormProps) {
  const visibleCategories = mode === 'single' ? [categories[0]] : categories
  const totalAssignedQuantity = visibleCategories.reduce(
    (sum, item) => sum + (Number(item.totalQuantity) || 0),
    0
  )
  const exceedsCapacity = zoneCapacity > 0 && totalAssignedQuantity > zoneCapacity

  const updateCategory = (idx: number, patch: Partial<TicketCategoryDraft>) => {
    onChange(categories.map((cat, i) => (i === idx ? { ...cat, ...patch } : cat)))
  }

  const removeCategory = (idx: number) => {
    if (categories.length <= 1) return
    onChange(categories.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-tw-ink">
            Ticket Category Setup
          </h2>
          <p className="text-xs text-tw-ink-muted">
            Configure a single ticket tier or multiple pricing categories within this zone.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-tw-border bg-white p-1 self-start">
          {(['single', 'multiple'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onModeChange(option)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                mode === option
                  ? 'bg-tw-charcoal text-white'
                  : 'text-tw-ink-muted hover:text-tw-ink'
              }`}
            >
              {option === 'single' ? 'Single category' : 'Multiple categories'}
            </button>
          ))}
        </div>
      </div>

      {/* Capacity Allocation Indicator */}
      {zoneCapacity > 0 && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs ${
            exceedsCapacity
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-tw-border bg-white text-tw-ink-muted'
          }`}
        >
          <span>Allocated across categories</span>
          <span className="tw-tabular font-bold text-tw-ink">
            {totalAssignedQuantity} / {zoneCapacity} capacity
          </span>
        </div>
      )}

      <div className="space-y-4">
        {visibleCategories.map((cat, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-tw-border bg-white p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-tw-border pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-tw-canvas text-xs font-bold text-tw-ink">
                  {idx + 1}
                </span>
                <span className="text-sm font-bold text-tw-ink">
                  {cat.name.trim() || `Ticket category ${idx + 1}`}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-tw-ink cursor-pointer">
                  <span>{cat.isActive ? 'Active' : 'Inactive'}</span>
                  <Switch
                    checked={cat.isActive}
                    onCheckedChange={(checked) => updateCategory(idx, { isActive: checked })}
                  />
                </label>

                {mode === 'multiple' && categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCategory(idx)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor={`cat-name-${idx}`}>Category name *</Label>
                <Input
                  id={`cat-name-${idx}`}
                  placeholder="e.g., Early Bird, Couple Pavilion"
                  value={cat.name}
                  onChange={(e) => updateCategory(idx, { name: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor={`cat-type-${idx}`}>Ticket type</Label>
                <select
                  id={`cat-type-${idx}`}
                  value={cat.ticketType}
                  onChange={(e) =>
                    updateCategory(idx, {
                      ticketType: e.target.value as TicketTypeOption,
                    })
                  }
                  className="h-10 w-full rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-lime"
                >
                  <option value="Regular">Regular</option>
                  <option value="Couple">Couple</option>
                  <option value="Early Bird">Early Bird</option>
                  <option value="Season Pass">Season Pass</option>
                </select>
              </div>
            </div>

            {cat.ticketType === 'Season Pass' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-tw-lime-border bg-tw-lime-soft/35 p-3.5">
                <div>
                  <Label htmlFor={`cat-sp-start-${idx}`}>Season Pass start</Label>
                  <Input
                    id={`cat-sp-start-${idx}`}
                    type="datetime-local"
                    value={cat.seasonPassStartsAt ?? ''}
                    onChange={(e) => updateCategory(idx, { seasonPassStartsAt: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor={`cat-sp-end-${idx}`}>Season Pass end</Label>
                  <Input
                    id={`cat-sp-end-${idx}`}
                    type="datetime-local"
                    value={cat.seasonPassEndsAt ?? ''}
                    onChange={(e) => updateCategory(idx, { seasonPassEndsAt: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div>
              <Label htmlFor={`cat-desc-${idx}`}>Ticket description</Label>
              <Textarea
                id={`cat-desc-${idx}`}
                placeholder="Describe inclusions, seating perks, or entry terms..."
                className="min-h-[72px]"
                value={cat.description}
                onChange={(e) => updateCategory(idx, { description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor={`cat-price-${idx}`}>Price (INR) *</Label>
                <Input
                  id={`cat-price-${idx}`}
                  type="number"
                  min={0}
                  placeholder="0"
                  value={cat.price}
                  onChange={(e) => updateCategory(idx, { price: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor={`cat-persons-${idx}`}>Persons per ticket</Label>
                <Input
                  id={`cat-persons-${idx}`}
                  type="number"
                  min={1}
                  value={cat.personsPerTicket}
                  onChange={(e) => updateCategory(idx, { personsPerTicket: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor={`cat-qty-${idx}`}>Total quantity *</Label>
                <Input
                  id={`cat-qty-${idx}`}
                  type="number"
                  min={1}
                  placeholder="100"
                  value={cat.totalQuantity}
                  onChange={(e) => updateCategory(idx, { totalQuantity: e.target.value })}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {mode === 'multiple' && (
        <Button
          type="button"
          variant="secondary"
          className="w-full border-dashed py-5"
          onClick={() => onChange([...categories, createEmptyCategoryDraft()])}
        >
          <Plus className="h-4 w-4" />
          Add category
        </Button>
      )}

      {/* Inherited Booking Window Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-tw-border bg-white px-4 py-3 text-xs text-tw-ink-muted">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#4D7C0F]" />
        <span>
          Booking period automatically inherits the event&apos;s booking window:{' '}
          <strong className="text-tw-ink">
            {formatDateRange(bookingStartsAt, bookingEndsAt)}
          </strong>
        </span>
      </div>
    </div>
  )
}
