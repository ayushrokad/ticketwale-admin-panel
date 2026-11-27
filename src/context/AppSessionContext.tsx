import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  computeDemoMetrics,
  DEV_DEMO_EVENTS,
  DEV_DEMO_ZONES,
  IS_DEV_DEMO_ENABLED,
} from '@/data/devDemoData'
import {
  canCreateZoneForEvent,
  canDeleteEvent,
  canManageMember,
  canPublishEvent,
  getCreatableMemberRoles,
} from '@/lib/permissions'
import {
  isBackendConfigured,
  ticketwaleApi,
  type CreateEventPayload,
  type CreateMemberPayload,
} from '@/services/ticketwaleApi'
import type {
  DashboardMetrics,
  EventRecord,
  EventZone,
  FreeTicketAllocation,
  Organization,
  TeamMember,
  TicketCategory,
  TicketInventoryItem,
  UserProfile,
} from '@/types/ticketwale'

const SESSION_STORAGE_KEY = 'ticketwale.auth.session'
const EVENTS_STORAGE_KEY = 'ticketwale.organizer.events'
const ZONES_STORAGE_KEY = 'ticketwale.organizer.zones'

export type FetchStatus = 'idle' | 'loading' | 'ready' | 'error'

interface StoredSession {
  user: UserProfile
  token: string
  expiresAt: number
}

interface AppSessionContextValue {
  currentUser: UserProfile | null
  sessionExpiresAt: number | null
  sessionExpiredNotice: string | null
  backendConfigured: boolean
  isDemoMode: boolean
  setDemoMode: (enabled: boolean) => void
  isOnline: boolean
  organization: Organization | null
  events: EventRecord[]
  zones: EventZone[]
  teamMembers: TeamMember[]
  tickets: TicketInventoryItem[]
  allocations: FreeTicketAllocation[]
  metrics: DashboardMetrics | null
  dashboardStatus: FetchStatus
  dashboardError: string | null
  retryFetch: () => Promise<void>
  login: (
    identifier: string,
    password: string,
    rememberMe: boolean
  ) => Promise<{ ok: boolean; user?: UserProfile; error?: string }>
  changeOwnPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>
  logout: () => Promise<void>
  createOrganization: (name: string) => void
  createEvent: (payload: CreateEventPayload) => { ok: boolean; event?: EventRecord; error?: string }
  updateEvent: (
    eventId: string,
    updates: Partial<
      Pick<EventRecord, 'name' | 'description' | 'venueName' | 'city' | 'state' | 'refundPolicy'>
    >
  ) => { ok: boolean; error?: string }
  togglePublishEvent: (eventId: string) => { ok: boolean; error?: string }
  deleteEvent: (eventId: string) => { ok: boolean; error?: string }
  createZoneWithCategories: (input: {
    eventId: string
    name: string
    description: string
    capacity: number
    categories: Array<Omit<TicketCategory, 'id' | 'zoneId' | 'soldQuantity' | 'holdQuantity'>>
  }) => { ok: boolean; error?: string }
  createMember: (payload: CreateMemberPayload) => { ok: boolean; member?: TeamMember; error?: string }
  updateMemberPassword: (memberId: string, newPassword: string) => { ok: boolean; error?: string }
  deleteMember: (memberId: string, actorPassword: string) => { ok: boolean; error?: string }
  assignGateStaffToEvent: (memberId: string, eventId: string) => { ok: boolean; error?: string }
  removeGateStaffFromEvent: (memberId: string, eventId: string) => { ok: boolean; error?: string }
}

const AppSessionContext = createContext<AppSessionContextValue | null>(null)

function readStoredList<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T[]) : fallback
  } catch {
    return fallback
  }
}

function readStoredAuthSession(): { session: StoredSession | null; expired: boolean } {
  if (typeof window === 'undefined') return { session: null, expired: false }
  try {
    const raw =
      window.localStorage.getItem(SESSION_STORAGE_KEY) ||
      window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return { session: null, expired: false }
    const parsed = JSON.parse(raw) as StoredSession
    if (!parsed.user || !parsed.expiresAt) return { session: null, expired: false }
    if (Date.now() >= parsed.expiresAt) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY)
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
      return { session: null, expired: true }
    }
    return { session: parsed, expired: false }
  } catch {
    return { session: null, expired: false }
  }
}

export function AppSessionProvider({ children }: { children: React.ReactNode }) {
  const backendConfigured = isBackendConfigured()
  const initialAuth = useMemo(() => readStoredAuthSession(), [])
  const [isDemoMode, setIsDemoMode] = useState<boolean>(IS_DEV_DEMO_ENABLED)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(
    initialAuth.session?.user ?? null
  )
  const [authToken, setAuthToken] = useState<string | null>(initialAuth.session?.token ?? null)
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(
    initialAuth.session?.expiresAt ?? null
  )
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(
    initialAuth.expired ? 'Your previous session expired. Please sign in again.' : null
  )
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [organization, setOrganization] = useState<Organization | null>(() =>
    initialAuth.session?.user
      ? {
        id: initialAuth.session.user.organizationId,
        name: initialAuth.session.user.organizationName || 'Ticketwale Events',
        supportEmail: 'support@ticketwale.live',
        createdAt: new Date().toISOString(),
      }
      : null
  )
  const [events, setEvents] = useState<EventRecord[]>(() => {
    if (!initialAuth.session?.user) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_EVENTS : []
    return readStoredList<EventRecord>(EVENTS_STORAGE_KEY, fallback)
  })
  const [zones, setZones] = useState<EventZone[]>(() => {
    if (!initialAuth.session?.user) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_ZONES : []
    return readStoredList<EventZone>(ZONES_STORAGE_KEY, fallback)
  })
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [tickets, setTickets] = useState<TicketInventoryItem[]>([])
  const [allocations] = useState<FreeTicketAllocation[]>([])
  const [dashboardStatus, setDashboardStatus] = useState<FetchStatus>('ready')
  const [dashboardError, setDashboardError] = useState<string | null>(null)

  useEffect(() => {
    if (!backendConfigured && currentUser) {
      try {
        window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events))
        window.localStorage.setItem(ZONES_STORAGE_KEY, JSON.stringify(zones))
      } catch {
        // Ignore storage error
      }
    }
  }, [events, zones, backendConfigured, currentUser])

  const clearAuthStorage = useCallback(() => {
    if (typeof window === 'undefined') return
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
  }, [])

  // Enforce session expiration check automatically
  useEffect(() => {
    if (!sessionExpiresAt || !currentUser) return
    const checkExpiry = () => {
      if (Date.now() >= sessionExpiresAt) {
        clearAuthStorage()
        setCurrentUser(null)
        setAuthToken(null)
        setSessionExpiresAt(null)
        setSessionExpiredNotice('Your session expired. Please sign in again.')
      }
    }
    checkExpiry()
    const timer = window.setInterval(checkExpiry, 30000)
    return () => window.clearInterval(timer)
  }, [sessionExpiresAt, currentUser, clearAuthStorage])

  const setDemoMode = useCallback(
    (enabled: boolean) => {
      if (backendConfigured) return
      setIsDemoMode(enabled)
      if (enabled) {
        setEvents(DEV_DEMO_EVENTS)
        setZones(DEV_DEMO_ZONES)
      } else {
        setEvents([])
        setZones([])
        window.localStorage.removeItem(EVENTS_STORAGE_KEY)
        window.localStorage.removeItem(ZONES_STORAGE_KEY)
      }
    },
    [backendConfigured]
  )

  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const fetchLiveWorkspaceData = useCallback(async () => {
    if (!backendConfigured) {
      setDashboardStatus('ready')
      setDashboardError(null)
      return
    }
    setDashboardStatus('loading')
    setDashboardError(null)
    try {
      const [liveEvents, liveMembers] = await Promise.all([
        ticketwaleApi.events.list(),
        ticketwaleApi.team.list(),
      ])
      setEvents(liveEvents)
      setTeamMembers(liveMembers)
      setDashboardStatus('ready')
    } catch (err) {
      setDashboardStatus('error')
      setDashboardError(
        err instanceof Error ? err.message : 'Failed to load dashboard data.'
      )
    }
  }, [backendConfigured])

  useEffect(() => {
    if (currentUser && backendConfigured) {
      void fetchLiveWorkspaceData()
    }
  }, [currentUser, backendConfigured, fetchLiveWorkspaceData])

  const persistSession = (session: StoredSession, rememberMe: boolean) => {
    clearAuthStorage()
    const storage = rememberMe ? window.localStorage : window.sessionStorage
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  }

  const login = async (identifier: string, password: string, rememberMe: boolean) => {
    const cleanId = identifier.trim()
    if (!cleanId || !password) {
      return { ok: false, error: 'Please enter both username/email and password.' }
    }
    if (!isOnline) {
      return { ok: false, error: 'You appear to be offline. Check your connection and try again.' }
    }

    setSessionExpiredNotice(null)

    if (backendConfigured) {
      try {
        const res = await ticketwaleApi.auth.login({
          email: cleanId,
          password,
          rememberMe,
        })
        const expiresAt = Date.now() + 1000 * 60 * 60 * 8
        const session: StoredSession = { user: res.user, token: res.token, expiresAt }
        setCurrentUser(res.user)
        setAuthToken(res.token)
        setSessionExpiresAt(expiresAt)
        setOrganization({
          id: res.user.organizationId,
          name: res.user.organizationName,
          supportEmail: 'support@ticketwale.live',
          createdAt: new Date().toISOString(),
        })
        persistSession(session, rememberMe)
        return { ok: true, user: res.user }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Unable to sign in.' }
      }
    }

    // Development-only hashed authentication via Vite dev middleware (zero passwords in client bundle)
    if (import.meta.env.DEV) {
      try {
        const response = await fetch('/__dev-auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: cleanId, password }),
        })
        const data = (await response.json()) as {
          user?: UserProfile
          token?: string
          expiresAt?: number
          error?: string
        }
        if (!response.ok || !data.user || !data.token || !data.expiresAt) {
          return { ok: false, error: data.error || 'Invalid username/email or password.' }
        }

        const session: StoredSession = {
          user: data.user,
          token: data.token,
          expiresAt: data.expiresAt,
        }
        setCurrentUser(data.user)
        setAuthToken(data.token)
        setSessionExpiresAt(data.expiresAt)
        setOrganization({
          id: data.user.organizationId,
          name: data.user.organizationName,
          supportEmail: 'support@ticketwale.live',
          createdAt: new Date().toISOString(),
        })
        if (isDemoMode) {
          setEvents((prev) =>
            prev.length > 0 ? prev : readStoredList(EVENTS_STORAGE_KEY, DEV_DEMO_EVENTS)
          )
          setZones((prev) =>
            prev.length > 0 ? prev : readStoredList(ZONES_STORAGE_KEY, DEV_DEMO_ZONES)
          )
        }
        persistSession(session, rememberMe)
        return { ok: true, user: data.user }
      } catch {
        return {
          ok: false,
          error: 'Dev authentication service is unreachable. Ensure Vite dev server is running.',
        }
      }
    }

    return {
      ok: false,
      error: 'Production backend API URL (VITE_API_BASE_URL) is not configured.',
    }
  }

  const changeOwnPassword = async (currentPassword: string, newPassword: string) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    if (!currentPassword || newPassword.length < 8) {
      return {
        ok: false,
        error: 'Enter your current password and a new password of at least 8 characters.',
      }
    }

    if (backendConfigured) {
      try {
        const res = await ticketwaleApi.auth.changePassword({ currentPassword, newPassword })
        return { ok: true, message: res.message }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to update password.',
        }
      }
    }

    if (import.meta.env.DEV && authToken) {
      try {
        const response = await fetch('/__dev-auth/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        })
        const data = (await response.json()) as {
          message?: string
          user?: UserProfile
          error?: string
        }
        if (!response.ok || !data.user) {
          return { ok: false, error: data.error || 'Could not update password.' }
        }
        setCurrentUser(data.user)
        const remembered = Boolean(window.localStorage.getItem(SESSION_STORAGE_KEY))
        if (sessionExpiresAt) {
          persistSession({ user: data.user, token: authToken, expiresAt: sessionExpiresAt }, remembered)
        }
        return { ok: true, message: data.message || 'Password updated.' }
      } catch {
        return { ok: false, error: 'Unable to contact dev auth service.' }
      }
    }

    return { ok: false, error: 'Password change requires an active authenticated session.' }
  }

  const logout = async () => {
    if (import.meta.env.DEV && authToken) {
      await fetch('/__dev-auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => undefined)
    }
    clearAuthStorage()
    setCurrentUser(null)
    setAuthToken(null)
    setSessionExpiresAt(null)
    setEvents([])
    setZones([])
    setTeamMembers([])
    setTickets([])
    setDashboardError(null)
  }

  const createOrganization = (name: string) => {
    if (!currentUser || currentUser.role !== 'ORGANIZER') return
    const trimmed = name.trim()
    if (!trimmed) return
    setOrganization({
      id: `org-${Date.now()}`,
      name: trimmed,
      supportEmail: 'support@ticketwale.live',
      createdAt: new Date().toISOString(),
    })
  }

  const createEvent = (payload: CreateEventPayload) => {
    if (!currentUser || currentUser.role !== 'ORGANIZER') {
      return { ok: false, error: 'Only an Organizer can create events.' }
    }
    if (!payload.name.trim() || !payload.venueName.trim() || !payload.city.trim()) {
      return { ok: false, error: 'Event name, venue name, and city are required.' }
    }
    const newEvent: EventRecord = {
      id: `evt-${Date.now()}`,
      name: payload.name.trim(),
      description: payload.description.trim(),
      category: payload.category || 'General',
      status: 'DRAFT',
      eventStartsAt: payload.eventStartsAt,
      eventEndsAt: payload.eventEndsAt,
      bookingStartsAt: payload.bookingStartsAt,
      bookingEndsAt: payload.bookingEndsAt,
      venueName: payload.venueName.trim(),
      pinCode: payload.pinCode.trim(),
      city: payload.city.trim(),
      state: payload.state.trim(),
      address: payload.address.trim(),
      locationLink: payload.locationLink.trim(),
      refundPolicy: payload.refundPolicy,
      zonesCount: 0,
      totalCapacity: 0,
      ticketsSold: 0,
      revenue: 0,
      assignedGateStaffIds: [],
    }
    setEvents((prev) => [newEvent, ...prev])
    return { ok: true, event: newEvent }
  }

  const updateEvent: AppSessionContextValue['updateEvent'] = (eventId, updates) => {
    if (!currentUser || !['ORGANIZER', 'ADMIN'].includes(currentUser.role)) {
      return { ok: false, error: 'Unauthorized to edit events.' }
    }
    const target = events.find((e) => e.id === eventId)
    if (!target) return { ok: false, error: 'Event not found.' }
    if (Date.now() >= new Date(target.bookingStartsAt).getTime()) {
      return { ok: false, error: 'Event editing is locked after booking has started.' }
    }
    setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, ...updates } : e)))
    return { ok: true }
  }

  const togglePublishEvent = (eventId: string) => {
    if (!currentUser || !['ORGANIZER', 'ADMIN'].includes(currentUser.role)) {
      return { ok: false, error: 'Unauthorized to change event publishing status.' }
    }
    const target = events.find((e) => e.id === eventId)
    if (!target) return { ok: false, error: 'Event not found.' }
    if (target.status === 'DRAFT' && !canPublishEvent(currentUser.role, target)) {
      return { ok: false, error: 'Add at least one zone before publishing this event.' }
    }
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? { ...e, status: e.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }
          : e
      )
    )
    return { ok: true }
  }

  const deleteEvent = (eventId: string) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const target = events.find((e) => e.id === eventId)
    if (!target) return { ok: false, error: 'Event not found.' }
    if (currentUser.role !== 'ORGANIZER') {
      return { ok: false, error: 'Only an Organizer can delete events.' }
    }
    if (!canDeleteEvent(currentUser.role, target)) {
      return {
        ok: false,
        error: 'Events with existing zones cannot be deleted. Remove all zones first.',
      }
    }
    setEvents((prev) => prev.filter((e) => e.id !== eventId))
    return { ok: true }
  }

  const createZoneWithCategories: AppSessionContextValue['createZoneWithCategories'] = (input) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const event = events.find((e) => e.id === input.eventId)
    if (!event) return { ok: false, error: 'Parent event not found.' }
    if (!canCreateZoneForEvent(currentUser.role, event)) {
      return {
        ok: false,
        error: 'Zone creation is disabled once event booking has started.',
      }
    }
    const totalCategoryQty = input.categories.reduce((sum, c) => sum + c.totalQuantity, 0)
    if (totalCategoryQty > input.capacity) {
      return {
        ok: false,
        error: `Combined category quantities (${totalCategoryQty}) exceed zone capacity (${input.capacity}).`,
      }
    }

    const zoneId = `zone-${Date.now()}`
    const newZone: EventZone = {
      id: zoneId,
      eventId: event.id,
      name: input.name.trim(),
      description: input.description.trim(),
      capacity: input.capacity,
      sold: 0,
      available: input.capacity,
      hold: 0,
      bookingStartsAt: event.bookingStartsAt,
      bookingEndsAt: event.bookingEndsAt,
      categories: input.categories.map((c, idx) => ({
        ...c,
        id: `cat-${Date.now()}-${idx}`,
        zoneId,
        soldQuantity: 0,
        holdQuantity: 0,
      })),
    }

    setZones((prev) => [...prev, newZone])
    setEvents((prev) =>
      prev.map((e) =>
        e.id === event.id
          ? {
            ...e,
            zonesCount: e.zonesCount + 1,
            totalCapacity: e.totalCapacity + input.capacity,
          }
          : e
      )
    )
    return { ok: true }
  }

  const createMember = (payload: CreateMemberPayload) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const allowed = getCreatableMemberRoles(currentUser.role)
    if (!allowed.includes(payload.role)) {
      return { ok: false, error: `Your role (${currentUser.role}) cannot create ${payload.role} accounts.` }
    }
    const duplicate = teamMembers.some(
      (m) => m.email.toLowerCase() === payload.email.trim().toLowerCase()
    )
    if (duplicate) {
      return { ok: false, error: 'A team member with this email address already exists.' }
    }

    const created: TeamMember = {
      id: `mem-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim().startsWith('+') ? payload.phone.trim() : `+91 ${payload.phone.trim()}`,
      role: payload.role,
      assignedEventIds: [],
      createdAt: new Date().toISOString(),
      createdByRole: currentUser.role,
    }
    setTeamMembers((prev) => [created, ...prev])
    return { ok: true, member: created }
  }

  const updateMemberPassword = (memberId: string, newPassword: string) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const member = teamMembers.find((m) => m.id === memberId)
    if (!member) return { ok: false, error: 'Team member not found.' }
    if (!canManageMember(currentUser.role, member.role)) {
      return { ok: false, error: 'Not authorized to change this member password.' }
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' }
    }
    return { ok: true }
  }

  const deleteMember = (memberId: string, actorPassword: string) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const member = teamMembers.find((m) => m.id === memberId)
    if (!member) return { ok: false, error: 'Team member not found.' }
    if (!canManageMember(currentUser.role, member.role)) {
      return { ok: false, error: 'You are not authorized to delete this member.' }
    }
    if (!actorPassword.trim()) {
      return { ok: false, error: 'Password confirmation is required to delete an account.' }
    }

    setTeamMembers((prev) => prev.filter((m) => m.id !== memberId))
    setEvents((prev) =>
      prev.map((evt) => ({
        ...evt,
        assignedGateStaffIds: evt.assignedGateStaffIds.filter((id) => id !== memberId),
      }))
    )
    return { ok: true }
  }

  const assignGateStaffToEvent = (memberId: string, eventId: string) => {
    if (!currentUser || !['ORGANIZER', 'ADMIN'].includes(currentUser.role)) {
      return { ok: false, error: 'Only Organizer or Admin can assign Gate Staff to events.' }
    }
    const member = teamMembers.find((m) => m.id === memberId)
    const event = events.find((e) => e.id === eventId)
    if (!member || !event) return { ok: false, error: 'Member or event not found.' }
    if (member.role !== 'GATE_STAFF') {
      return { ok: false, error: 'Only Gate Staff accounts can be assigned to venue gates.' }
    }
    if (member.assignedEventIds.includes(eventId) || event.assignedGateStaffIds.includes(memberId)) {
      return { ok: false, error: 'Duplicate assignment prevented: staff already assigned to this event.' }
    }

    setTeamMembers((prev) =>
      prev.map((m) =>
        m.id === memberId ? { ...m, assignedEventIds: [...m.assignedEventIds, eventId] } : m
      )
    )
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId ? { ...e, assignedGateStaffIds: [...e.assignedGateStaffIds, memberId] } : e
      )
    )
    return { ok: true }
  }

  const removeGateStaffFromEvent = (memberId: string, eventId: string) => {
    if (!currentUser || !['ORGANIZER', 'ADMIN'].includes(currentUser.role)) {
      return { ok: false, error: 'Only Organizer or Admin can remove Gate Staff assignments.' }
    }
    setTeamMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? { ...m, assignedEventIds: m.assignedEventIds.filter((id) => id !== eventId) }
          : m
      )
    )
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? { ...e, assignedGateStaffIds: e.assignedGateStaffIds.filter((id) => id !== memberId) }
          : e
      )
    )
    return { ok: true }
  }

  const metrics: DashboardMetrics | null = useMemo(() => {
    if (!backendConfigured && events.length === 0) {
      return null
    }
    if (isDemoMode && !backendConfigured) {
      return computeDemoMetrics(events)
    }
    return {
      revenue: events.reduce((acc, e) => acc + e.revenue, 0),
      ticketsSold: events.reduce((acc, e) => acc + e.ticketsSold, 0),
      activeEvents: events.filter((e) => e.status === 'PUBLISHED').length,
      todaysCheckIns: 0,
      checkedIn: 0,
      totalTickets: 0,
      pendingCheckIns: 0,
      invalidScans: 0,
    }
  }, [backendConfigured, isDemoMode, events])

  const value: AppSessionContextValue = {
    currentUser,
    sessionExpiresAt,
    sessionExpiredNotice,
    backendConfigured,
    isDemoMode,
    setDemoMode,
    isOnline,
    organization,
    events,
    zones,
    teamMembers,
    tickets,
    allocations,
    metrics,
    dashboardStatus,
    dashboardError,
    retryFetch: fetchLiveWorkspaceData,
    login,
    changeOwnPassword,
    logout,
    createOrganization,
    createEvent,
    updateEvent,
    togglePublishEvent,
    deleteEvent,
    createZoneWithCategories,
    createMember,
    updateMemberPassword,
    deleteMember,
    assignGateStaffToEvent,
    removeGateStaffFromEvent,
  }

  return <AppSessionContext.Provider value={value}>{children}</AppSessionContext.Provider>
}

export function useAppSession() {
  const ctx = useContext(AppSessionContext)
  if (!ctx) throw new Error('useAppSession must be used inside AppSessionProvider')
  return ctx
}
