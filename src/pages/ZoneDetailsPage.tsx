import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { KpiCard } from '@/components/shared/KpiCard'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/controls'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label, Textarea } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule } from '@/lib/permissions'
import { formatCurrencyINR, formatDateRange, formatNumber } from '@/lib/utils'
import type { TicketCategory } from '@/types/ticketwale'

export function ZoneDetailsPage() {
  const { eventId, zoneId } = useParams<{ eventId: string; zoneId: string }>()
  const navigate = useNavigate()
  const {
    currentUser,
    events,
    zones,
    updateZone,
    deleteZone,
    addCategoryToZone,
    updateCategoryInZone,
    deleteCategoryFromZone,
  } = useAppSession()

  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  )
  const [editZoneOpen, setEditZoneOpen] = useState(false)
  const [deleteZoneOpen, setDeleteZoneOpen] = useState(false)
  const [catDialogOpen, setCatDialogOpen] = useState(false)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const event = events.find((e) => e.id === eventId)
  const zone = zones.find((z) => z.id === zoneId && z.eventId === eventId)

  const [zoneForm, setZoneForm] = useState({
    name: zone?.name ?? '',
    description: zone?.description ?? '',
    capacity: String(zone?.capacity ?? 100),
  })

  const [catForm, setCatForm] = useState({
    name: '',
    ticketType: 'Regular' as TicketCategory['ticketType'],
    description: '',
    price: '0',
    personsPerTicket: '1',
    totalQuantity: '50',
    isActive: true,
  })

  if (!currentUser || !canAccessModule(currentUser.role, 'zones')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Zone and ticket category management is restricted to Organizer and Admin accounts."
      />
    )
  }

  if (!event || !zone) {
    return (
      <div className="space-y-4">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate(eventId ? `/events/${eventId}` : '/events')}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Event
        </Button>
        <StateBanner
          tone="error"
          title="Zone not found"
          description="The requested zone could not be located under this event."
        />
      </div>
    )
  }

  const totalAllocatedCats = zone.categories.reduce((s, c) => s + c.totalQuantity, 0)
  const hasNegativeAvailability = zone.available < 0

  const openEditZone = () => {
    setZoneForm({
      name: zone.name,
      description: zone.description,
      capacity: String(zone.capacity),
    })
    setEditZoneOpen(true)
  }

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await updateZone(event.id, zone.id, {
      name: zoneForm.name,
      description: zoneForm.description,
      capacity: Number(zoneForm.capacity),
    })
    setSubmitting(false)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to update zone.' })
      return
    }
    setEditZoneOpen(false)
    setFeedback({ tone: 'success', text: 'Zone configuration updated.' })
  }

  const handleDeleteZone = async () => {
    setSubmitting(true)
    const res = await deleteZone(event.id, zone.id)
    setSubmitting(false)
    if (!res.ok) {
      setDeleteZoneOpen(false)
      setFeedback({ tone: 'error', text: res.error ?? 'Could not delete zone.' })
      return
    }
    navigate(`/events/${event.id}`)
  }

  const openCreateCategory = () => {
    setEditingCategoryId(null)
    setCatForm({
      name: '',
      ticketType: 'Regular',
      description: '',
      price: '0',
      personsPerTicket: '1',
      totalQuantity: String(Math.max(1, zone.capacity - totalAllocatedCats)),
      isActive: true,
    })
    setCatDialogOpen(true)
  }

  const openEditCategory = (cat: TicketCategory) => {
    setEditingCategoryId(cat.id)
    setCatForm({
      name: cat.name,
      ticketType: cat.ticketType,
      description: cat.description,
      price: String(cat.price),
      personsPerTicket: String(cat.personsPerTicket),
      totalQuantity: String(cat.totalQuantity),
      isActive: cat.isActive,
    })
    setCatDialogOpen(true)
  }

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catForm.name.trim()) {
      setFeedback({ tone: 'error', text: 'Category name is required.' })
      return
    }
    const payload = {
      name: catForm.name.trim(),
      ticketType: catForm.ticketType,
      description: catForm.description.trim(),
      price: Math.max(0, Number(catForm.price) || 0),
      personsPerTicket: Math.max(1, Number(catForm.personsPerTicket) || 1),
      totalQuantity: Math.max(1, Number(catForm.totalQuantity) || 1),
      isActive: catForm.isActive,
    }
    setSubmitting(true)
    const res = editingCategoryId
      ? await updateCategoryInZone(event.id, zone.id, editingCategoryId, payload)
      : await addCategoryToZone(event.id, zone.id, payload)
    setSubmitting(false)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to save category.' })
      return
    }
    setCatDialogOpen(false)
    setFeedback({
      tone: 'success',
      text: editingCategoryId ? 'Ticket category updated.' : 'Ticket category added.',
    })
  }

  const handleToggleCategoryActive = async (cat: TicketCategory) => {
    const res = await updateCategoryInZone(event.id, zone.id, cat.id, {
      isActive: !cat.isActive,
    })
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to toggle category status.' })
    }
  }

  const handleDeleteCategory = async (cat: TicketCategory) => {
    const res = await deleteCategoryFromZone(event.id, zone.id, cat.id)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to delete category.' })
      return
    }
    setFeedback({ tone: 'success', text: `Category "${cat.name}" removed.` })
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => navigate(`/events/${event.id}`)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-tw-ink-muted hover:text-tw-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {event.name}
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              {zone.name}
            </h1>
            {hasNegativeAvailability && (
              <Badge variant="danger">Anomalous Negative Availability</Badge>
            )}
          </div>
          <p className="text-sm text-tw-ink-muted">{zone.description || 'No description.'}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" onClick={openEditZone}>
            <Pencil className="h-4 w-4" />
            Edit Zone
          </Button>
          <Button
            variant="destructive"
            disabled={zone.sold > 0}
            title={zone.sold > 0 ? 'Cannot delete a zone with sold tickets' : 'Delete zone'}
            onClick={() => setDeleteZoneOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete Zone
          </Button>
        </div>
      </div>

      {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

      {zone.imageUrl && (
        <Card className="overflow-hidden">
          <img src={zone.imageUrl} alt={zone.name} className="h-48 w-full object-cover" />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Capacity" value={formatNumber(zone.capacity)} icon={Layers} />
        <KpiCard label="Sold" value={formatNumber(zone.sold)} icon={Layers} />
        <KpiCard
          label="Available"
          value={formatNumber(zone.available)}
          hint={hasNegativeAvailability ? 'Check over-allocation' : undefined}
          icon={Layers}
        />
        <KpiCard label="Hold" value={formatNumber(zone.hold)} icon={Layers} />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-tw-border bg-white px-4 py-3 text-xs text-tw-ink-muted">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#4D7C0F]" />
        <span>
          Zone booking schedule automatically inherits the parent event window:{' '}
          <strong className="text-tw-ink">
            {formatDateRange(zone.bookingStartsAt, zone.bookingEndsAt)}
          </strong>
        </span>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-tw-border">
          <div>
            <CardTitle>Ticket Categories ({zone.categories.length})</CardTitle>
            <CardDescription>
              Allocated across tiers: {formatNumber(totalAllocatedCats)} / {formatNumber(zone.capacity)}{' '}
              zone capacity
            </CardDescription>
          </div>
          <Button size="sm" onClick={openCreateCategory}>
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        </CardHeader>
        <CardContent className="p-5 space-y-3">
          {zone.categories.length === 0 ? (
            <p className="py-6 text-center text-sm text-tw-ink-muted">
              No ticket categories configured in this zone yet.
            </p>
          ) : (
            zone.categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col gap-3 rounded-2xl border border-tw-border bg-tw-canvas p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-tw-ink">{cat.name}</span>
                    <Badge variant="neutral">{cat.ticketType}</Badge>
                    <Badge variant={cat.isActive ? 'published' : 'neutral'}>
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="text-xs text-tw-ink-muted">
                    {cat.description || 'No description'} &bull; {cat.personsPerTicket} person(s) per
                    ticket
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-right tw-tabular">
                    <p className="text-sm font-bold text-tw-ink">{formatCurrencyINR(cat.price)}</p>
                    <p className="text-xs text-tw-ink-muted">
                      {cat.soldQuantity} / {cat.totalQuantity} sold
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={cat.isActive}
                      onCheckedChange={() => void handleToggleCategoryActive(cat)}
                      aria-label={`Toggle ${cat.name} status`}
                    />
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={() => openEditCategory(cat)}
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      disabled={cat.soldQuantity > 0}
                      onClick={() => void handleDeleteCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Edit Zone Modal */}
      <Dialog open={editZoneOpen} onOpenChange={setEditZoneOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Zone</DialogTitle>
            <DialogDescription>Update zone details and total seat/stand capacity.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveZone} className="mt-4 space-y-4">
            <div>
              <Label htmlFor="edit-zone-name">Zone name *</Label>
              <Input
                id="edit-zone-name"
                value={zoneForm.name}
                onChange={(e) => setZoneForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="edit-zone-cap">Total capacity *</Label>
              <Input
                id="edit-zone-cap"
                type="number"
                min={zone.sold + zone.hold}
                value={zoneForm.capacity}
                onChange={(e) => setZoneForm((p) => ({ ...p, capacity: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="edit-zone-desc">Description</Label>
              <Textarea
                id="edit-zone-desc"
                value={zoneForm.description}
                onChange={(e) => setZoneForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditZoneOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Ticket Category Modal */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategoryId ? 'Edit Ticket Category' : 'Add Ticket Category'}</DialogTitle>
            <DialogDescription>
              Booking dates automatically match {zone.name}. Total category quantities must stay within{' '}
              {zone.capacity}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label>Category name *</Label>
                <Input
                  value={catForm.name}
                  onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div>
                <Label>Ticket type</Label>
                <select
                  value={catForm.ticketType}
                  onChange={(e) =>
                    setCatForm((p) => ({
                      ...p,
                      ticketType: e.target.value as TicketCategory['ticketType'],
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
                >
                  <option value="Regular">Regular</option>
                  <option value="Early Bird">Early Bird</option>
                  <option value="VIP">VIP</option>
                  <option value="Group">Group</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Price (INR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={catForm.price}
                  onChange={(e) => setCatForm((p) => ({ ...p, price: e.target.value }))}
                />
              </div>
              <div>
                <Label>Persons / ticket</Label>
                <Input
                  type="number"
                  min={1}
                  value={catForm.personsPerTicket}
                  onChange={(e) => setCatForm((p) => ({ ...p, personsPerTicket: e.target.value }))}
                />
              </div>
              <div>
                <Label>Quantity *</Label>
                <Input
                  type="number"
                  min={1}
                  value={catForm.totalQuantity}
                  onChange={(e) => setCatForm((p) => ({ ...p, totalQuantity: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={catForm.description}
                onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setCatDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editingCategoryId ? 'Update Category' : 'Add Category'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Zone Confirmation */}
      <Dialog open={deleteZoneOpen} onOpenChange={setDeleteZoneOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Zone</DialogTitle>
            <DialogDescription>Remove &ldquo;{zone.name}&rdquo; from {event.name}?</DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Deleting the last remaining zone on a published event returns it to Draft status.
                Events with 0 zones can then be deleted by an Organizer.
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteZoneOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteZone} disabled={submitting}>
                {submitting ? 'Deleting...' : 'Confirm Delete Zone'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
