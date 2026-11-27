import React, { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { StateBanner } from '@/components/shared/StateBanner'
import { useAppSession } from '@/context/AppSessionContext'

type LocationStatus =
  | 'initial'
  | 'locating'
  | 'selected'
  | 'permission_denied'
  | 'permission_denied_permanently'
  | 'location_unavailable'
  | 'map_failure'

function latLngToTile(lat: number, lng: number, zoom: number) {
  const n = 2 ** zoom
  const x = Math.floor(((lng + 180) / 360) * n)
  const latRad = (lat * Math.PI) / 180
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  )
  return { x, y }
}

/**
 * Page 4: Full-screen Event Location Picker (/events/create/location & /events/:eventId/edit/location).
 * Preserves existing EventCreation form values in sessionStorage while allowing interactive
 * OpenStreetMap coordinate selection, GPS locating, reverse geocoding, and state recovery.
 */
export function EventLocationPickerPage() {
  const { eventId } = useParams<{ eventId?: string }>()
  const navigate = useNavigate()
  const { isOnline } = useAppSession()

  const draftKey = eventId ? `ticketwale.organizer.editEventDraft.${eventId}` : 'ticketwale.organizer.createEventDraft'
  const returnPath = eventId ? `/events/${eventId}/edit` : '/events/create'

  const [lat, setLat] = useState(22.3072) // Default Vadodara, Gujarat
  const [lng, setLng] = useState(73.1812)
  const [zoom, setZoom] = useState(14)
  const [status, setStatus] = useState<LocationStatus>('initial')
  const [statusMessage, setStatusMessage] = useState('Pan map or tap Locate Me to pick venue coordinates.')
  const [resolvedAddress, setResolvedAddress] = useState<{
    address?: string
    city?: string
    state?: string
    pinCode?: string
  }>({})
  const [resolving, setResolving] = useState(false)
  const [tileError, setTileError] = useState(false)
  const dragStartRef = useRef<{ x: number; y: number; lat: number; lng: number } | null>(null)

  const tile = useMemo(() => latLngToTile(lat, lng, zoom), [lat, lng, zoom])
  const osmTileUrl = `https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png`

  const reverseGeocode = async (nextLat: number, nextLng: number) => {
    if (!isOnline) {
      setStatus('selected')
      setStatusMessage('Coordinates selected (offline mode: street address lookup skipped).')
      return
    }
    setResolving(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${nextLat}&lon=${nextLng}`,
        { headers: { Accept: 'application/json' } }
      )
      if (!res.ok) throw new Error('Reverse geocode unavailable')
      const data = (await res.json()) as {
        display_name?: string
        address?: {
          city?: string
          town?: string
          village?: string
          state?: string
          postcode?: string
          road?: string
          suburb?: string
        }
      }
      const addr = data.address ?? {}
      setResolvedAddress({
        address: data.display_name || [addr.road, addr.suburb].filter(Boolean).join(', '),
        city: addr.city || addr.town || addr.village || '',
        state: addr.state || '',
        pinCode: addr.postcode || '',
      })
      setStatus('selected')
      setStatusMessage('Venue location resolved from OpenStreetMap.')
    } catch {
      setStatus('selected')
      setStatusMessage('Coordinates locked. Reverse-geocoding unavailable; fill venue city manually if needed.')
    } finally {
      setResolving(false)
    }
  }

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setStatus('location_unavailable')
      setStatusMessage('Geolocation is not supported in this browser.')
      return
    }
    setStatus('locating')
    setStatusMessage('Requesting device location...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(5))
        const nextLng = Number(pos.coords.longitude.toFixed(5))
        setLat(nextLat)
        setLng(nextLng)
        void reverseGeocode(nextLat, nextLng)
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('permission_denied')
          setStatusMessage('Location permission denied. Pan the map manually or enable location permissions.')
        } else {
          setStatus('location_unavailable')
          setStatusMessage('Unable to determine GPS position right now.')
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY, lat, lng }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    const scale = 360 / (256 * 2 ** zoom)
    const nextLng = Number((dragStartRef.current.lng - dx * scale).toFixed(5))
    const nextLat = Number(
      Math.max(-85, Math.min(85, dragStartRef.current.lat + dy * scale * 0.7)).toFixed(5)
    )
    setLat(nextLat)
    setLng(nextLng)
  }

  const handlePointerUp = () => {
    if (!dragStartRef.current) return
    dragStartRef.current = null
    setStatus('selected')
    void reverseGeocode(lat, lng)
  }

  const handleUseLocation = () => {
    const locationUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`
    try {
      const existingRaw = window.sessionStorage.getItem(draftKey)
      const existing = existingRaw ? (JSON.parse(existingRaw) as Record<string, unknown>) : {}
      const updated = {
        ...existing,
        locationLink: locationUrl,
        ...(resolvedAddress.address ? { address: resolvedAddress.address } : {}),
        ...(resolvedAddress.city ? { city: resolvedAddress.city } : {}),
        ...(resolvedAddress.state ? { state: resolvedAddress.state } : {}),
        ...(resolvedAddress.pinCode ? { pinCode: resolvedAddress.pinCode } : {}),
      }
      window.sessionStorage.setItem(draftKey, JSON.stringify(updated))
    } catch {
      // Ignore storage error
    }
    navigate(returnPath, {
      state: {
        pickedLocation: {
          locationLink: locationUrl,
          lat,
          lng,
          ...resolvedAddress,
        },
      },
    })
  }

  return (
    <div className="flex h-dvh w-full flex-col bg-tw-charcoal text-white">
      {/* Top Bar */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#141715] px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => navigate(returnPath)}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Form
          </Button>
          <div>
            <h1 className="text-sm font-bold text-white sm:text-base">
              Pick Event Venue Location
            </h1>
            <p className="text-[11px] text-neutral-400">
              Drag the map beneath the center marker pin and confirm coordinates
            </p>
          </div>
        </div>
        <Badge variant="lime" className="hidden sm:inline-flex">
          OpenStreetMap Picker
        </Badge>
      </header>

      {/* Main Interactive Map Surface */}
      <div
        className="relative flex-1 cursor-grab overflow-hidden bg-[#1D241E] active:cursor-grabbing select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {!tileError ? (
          <img
            src={osmTileUrl}
            alt="OpenStreetMap venue viewport"
            draggable={false}
            onError={() => {
              setTileError(true)
              if (status === 'initial') {
                setStatus('map_failure')
                setStatusMessage('Map tiles unreachable; coordinate grid active for manual adjustment.')
              }
            }}
            className="h-full w-full object-cover opacity-85"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(#2D3600_1px,transparent_1px)] [background-size:24px_24px]">
            <p className="rounded-xl bg-[#141715]/90 px-4 py-2 text-xs text-neutral-300 border border-white/10">
              Interactive Coordinate Canvas ({lat}, {lng})
            </p>
          </div>
        )}

        {/* Fixed Center Location Marker Pin */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center -mt-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-tw-lime text-[#141715] shadow-xl ring-4 ring-[#141715]/70">
              <MapPin className="h-5 w-5 fill-[#141715]" />
            </div>
            <div className="mt-1 h-2 w-2 rounded-full bg-tw-lime/80 shadow" />
          </div>
        </div>

        {/* Zoom & Current Location Floating Controls */}
        <div className="absolute right-4 bottom-6 flex flex-col gap-2 z-10">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="h-11 w-11 rounded-xl shadow-lg"
            onClick={(e) => {
              e.stopPropagation()
              handleLocateMe()
            }}
            aria-label="Use current location"
          >
            <LocateFixed className={`h-4 w-4 ${status === 'locating' ? 'animate-spin' : ''}`} />
          </Button>
          <div className="flex flex-col overflow-hidden rounded-xl border border-tw-border bg-white shadow-lg">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setZoom((z) => Math.min(18, z + 1))
              }}
              className="flex h-10 w-11 items-center justify-center text-tw-ink hover:bg-tw-canvas border-b border-tw-border"
              aria-label="Zoom in"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setZoom((z) => Math.max(4, z - 1))
              }}
              className="flex h-10 w-11 items-center justify-center text-tw-ink hover:bg-tw-canvas"
              aria-label="Zoom out"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Status & Confirm Strip */}
      <footer className="border-t border-white/10 bg-[#141715] px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            {(status === 'permission_denied' || status === 'location_unavailable') && (
              <StateBanner tone="warning" title={statusMessage} className="py-2 text-xs" />
            )}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-tw-lime">
                {lat.toFixed(5)}, {lng.toFixed(5)} (z{zoom})
              </span>
              <span className="text-neutral-400">&bull;</span>
              <span className="text-neutral-300">
                {resolving ? 'Resolving address...' : statusMessage}
              </span>
            </div>
            {resolvedAddress.address && (
              <p className="text-xs text-neutral-300 truncate max-w-2xl">
                {resolvedAddress.address}
              </p>
            )}
          </div>

          <Button
            type="button"
            size="lg"
            className="shrink-0"
            onClick={handleUseLocation}
          >
            <Check className="h-4 w-4" />
            Use This Location
          </Button>
        </div>
      </footer>
    </div>
  )
}
