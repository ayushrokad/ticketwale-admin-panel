import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  computeDemoMetrics,
  DEV_DEMO_ALLOCATIONS,
  DEV_DEMO_EVENTS,
  DEV_DEMO_NOTIFICATIONS,
  DEV_DEMO_ORDERS,
  DEV_DEMO_ORGANIZATION,
  DEV_DEMO_TEAM_MEMBERS,
  DEV_DEMO_TICKETS,
  DEV_DEMO_ZONES,
  IS_DEV_DEMO_ENABLED,
} from '@/data/devDemoData'
import {
  canAccessModule,
  canCreateZoneForEvent,
  canDeleteEvent,
  canEditEvent,
  canManageMember,
  canPublishEvent,
  getCreatableMemberRoles,
  hasBookingStarted,
} from '@/lib/permissions'
import {
  ApiHttpError,
  isBackendConfigured,
  setApiAuthToken,
  setApiUnauthorizedHandler,
  ticketwaleApi,
  type AllocateFreeTicketsPayload,
  type CreateEventPayload,
  type CreateMemberPayload,
  type CreateZonePayload,
  type OrganizationPayload,
  type TicketCategoryPayload,
  type UpdateEventPayload,
  type UpdateZonePayload,
} from '@/services/ticketwaleApi'
import type {
  AnalyticsOverview,
  DashboardMetrics,
  EventRecord,
  EventZone,
  FreeTicketAllocation,
  NotificationItem,
  OrderRecord,
  Organization,
  ScanHistoryRecord,
  TeamMember,
  TicketInventoryItem,
  UserProfile,
} from '@/types/ticketwale'

const SESSION_STORAGE_KEY = 'ticketwale.auth.session'
const ORG_STORAGE_KEY = 'ticketwale.organizer.organization'
const EVENTS_STORAGE_KEY = 'ticketwale.organizer.events'
const ZONES_STORAGE_KEY = 'ticketwale.organizer.zones'
const TEAM_STORAGE_KEY = 'ticketwale.organizer.team'
const TICKETS_STORAGE_KEY = 'ticketwale.organizer.tickets'
const ORDERS_STORAGE_KEY = 'ticketwale.organizer.orders'
const ALLOCATIONS_STORAGE_KEY = 'ticketwale.organizer.allocations'
const NOTIFICATIONS_STORAGE_KEY = 'ticketwale.organizer.notifications'

export type FetchStatus = 'idle' | 'loading' | 'ready' | 'error'

export type WorkspaceDomain =
  | 'organization'
  | 'zones'
  | 'team'
  | 'assignments'
  | 'tickets'
  | 'analytics'
  | 'orders'
  | 'freeTickets'
  | 'scanHistory'
  | 'notifications'

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message.trim() ? err.message : fallback
}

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
  organizationLoading: boolean
  events: EventRecord[]
  zones: EventZone[]
  teamMembers: TeamMember[]
  tickets: TicketInventoryItem[]
  orders: OrderRecord[]
  allocations: FreeTicketAllocation[]
  scanHistory: ScanHistoryRecord[]
  notifications: NotificationItem[]
  analyticsOverview: AnalyticsOverview | null
  metrics: DashboardMetrics | null
  dashboardStatus: FetchStatus
  dashboardError: string | null
  domainErrors: Partial<Record<WorkspaceDomain, string>>
  clearDomainError: (domain: WorkspaceDomain) => void
  retryFetch: () => Promise<void>
  verifyStoredSession: () => Promise<{
    state: 'signed_out' | 'valid' | 'expired' | 'offline_error'
    user?: UserProfile
    hasOrganization?: boolean
  }>
  login: (
    identifier: string,
    password: string,
    rememberMe: boolean
  ) => Promise<{ ok: boolean; user?: UserProfile; error?: string }>
  changeOwnPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>
  updateOwnProfile: (
    payload: Partial<Pick<UserProfile, 'name' | 'phone'>>
  ) => Promise<{ ok: boolean; user?: UserProfile; error?: string }>
  logout: () => Promise<void>
  saveOrganization: (
    payload: OrganizationPayload & { logoFile?: File; logoUrl?: string }
  ) => Promise<{ ok: boolean; organization?: Organization; error?: string }>
  lookupOrganization: () => Promise<Organization | null>
  createEvent: (
    payload: CreateEventPayload
  ) => Promise<{ ok: boolean; event?: EventRecord; partialCreated?: boolean; error?: string }>
  updateEvent: (
    eventId: string,
    updates: UpdateEventPayload
  ) => Promise<{ ok: boolean; event?: EventRecord; error?: string }>
  togglePublishEvent: (eventId: string) => Promise<{ ok: boolean; error?: string }>
  deleteEvent: (eventId: string) => Promise<{ ok: boolean; error?: string }>
  createZoneWithCategories: (
    input: CreateZonePayload
  ) => Promise<{ ok: boolean; zoneId?: string; partialCreated?: boolean; error?: string }>
  updateZone: (
    eventId: string,
    zoneId: string,
    updates: UpdateZonePayload
  ) => Promise<{ ok: boolean; error?: string }>
  deleteZone: (
    eventId: string,
    zoneId: string,
    actorPassword?: string
  ) => Promise<{ ok: boolean; error?: string }>
  addCategoryToZone: (
    eventId: string,
    zoneId: string,
    payload: TicketCategoryPayload
  ) => Promise<{ ok: boolean; error?: string }>
  updateCategoryInZone: (
    eventId: string,
    zoneId: string,
    categoryId: string,
    payload: Partial<TicketCategoryPayload>
  ) => Promise<{ ok: boolean; error?: string }>
  deleteCategoryFromZone: (
    eventId: string,
    zoneId: string,
    categoryId: string
  ) => Promise<{ ok: boolean; error?: string }>
  createMember: (
    payload: CreateMemberPayload
  ) => Promise<{ ok: boolean; member?: TeamMember; error?: string }>
  updateMemberPassword: (
    memberId: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>
  deleteMember: (
    memberId: string,
    actorPassword: string
  ) => Promise<{ ok: boolean; error?: string }>
  assignGateStaffToEvent: (
    memberId: string,
    eventId: string
  ) => Promise<{ ok: boolean; error?: string }>
  removeGateStaffFromEvent: (
    memberId: string,
    eventId: string
  ) => Promise<{ ok: boolean; error?: string }>
  allocateFreeTickets: (
    payload: AllocateFreeTicketsPayload
  ) => Promise<{ ok: boolean; allocation?: FreeTicketAllocation; error?: string }>
  returnFreeTickets: (
    allocationId: string,
    returnQuantity: number
  ) => Promise<{ ok: boolean; error?: string }>
  revertFreeAllocation: (allocationId: string) => Promise<{ ok: boolean; error?: string }>
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>
  pushNotification: (n: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>) => void
}

const AppSessionContext = createContext<AppSessionContextValue | null>(null)

function readStoredValue<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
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

  const [organization, setOrganization] = useState<Organization | null>(() => {
    if (!initialAuth.session?.user) return null
    if (!backendConfigured) {
      return readStoredValue<Organization | null>(
        ORG_STORAGE_KEY,
        IS_DEV_DEMO_ENABLED ? DEV_DEMO_ORGANIZATION : null
      )
    }
    return initialAuth.session.user.organizationName
      ? {
          id: initialAuth.session.user.organizationId,
          name: initialAuth.session.user.organizationName,
          supportEmail: 'support@ticketwale.live',
          status: 'ACTIVE',
          createdAt: new Date().toISOString(),
        }
      : null
  })
  const [organizationLoading, setOrganizationLoading] = useState(false)

  const [events, setEvents] = useState<EventRecord[]>(() => {
    if (!initialAuth.session?.user || backendConfigured) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_EVENTS : []
    return readStoredValue<EventRecord[]>(EVENTS_STORAGE_KEY, fallback)
  })
  const [zones, setZones] = useState<EventZone[]>(() => {
    if (!initialAuth.session?.user || backendConfigured) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_ZONES : []
    return readStoredValue<EventZone[]>(ZONES_STORAGE_KEY, fallback)
  })
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() => {
    if (!initialAuth.session?.user || backendConfigured) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_TEAM_MEMBERS : []
    return readStoredValue<TeamMember[]>(TEAM_STORAGE_KEY, fallback)
  })
  const [tickets, setTickets] = useState<TicketInventoryItem[]>(() => {
    if (!initialAuth.session?.user || backendConfigured) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_TICKETS : []
    return readStoredValue<TicketInventoryItem[]>(TICKETS_STORAGE_KEY, fallback)
  })
  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    if (!initialAuth.session?.user || backendConfigured) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_ORDERS : []
    return readStoredValue<OrderRecord[]>(ORDERS_STORAGE_KEY, fallback)
  })
  const [allocations, setAllocations] = useState<FreeTicketAllocation[]>(() => {
    if (!initialAuth.session?.user || backendConfigured) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_ALLOCATIONS : []
    return readStoredValue<FreeTicketAllocation[]>(ALLOCATIONS_STORAGE_KEY, fallback)
  })
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    if (!initialAuth.session?.user || backendConfigured) return []
    const fallback = IS_DEV_DEMO_ENABLED ? DEV_DEMO_NOTIFICATIONS : []
    return readStoredValue<NotificationItem[]>(NOTIFICATIONS_STORAGE_KEY, fallback)
  })
  const [analyticsOverview, setAnalyticsOverview] = useState<AnalyticsOverview | null>(null)
  const [scanHistory, setScanHistory] = useState<ScanHistoryRecord[]>([])
  const [dashboardStatus, setDashboardStatus] = useState<FetchStatus>('ready')
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [domainErrors, setDomainErrors] = useState<Partial<Record<WorkspaceDomain, string>>>({})

  const clearDomainError = useCallback((domain: WorkspaceDomain) => {
    setDomainErrors((prev) => {
      if (!prev[domain]) return prev
      const next = { ...prev }
      delete next[domain]
      return next
    })
  }, [])

  const clearAuthStorage = useCallback(() => {
    if (typeof window === 'undefined') return
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
  }, [])

  const expireSession = useCallback(
    (notice = 'Your session expired. Please sign in again.') => {
      clearAuthStorage()
      setApiAuthToken(null)
      setCurrentUser(null)
      setAuthToken(null)
      setSessionExpiresAt(null)
      setSessionExpiredNotice(notice)
    },
    [clearAuthStorage]
  )

  useEffect(() => {
    setApiAuthToken(authToken)
  }, [authToken])

  useEffect(() => {
    setApiUnauthorizedHandler(() =>
      expireSession('Your authentication token expired. Please sign in again.')
    )
    return () => setApiUnauthorizedHandler(null)
  }, [expireSession])

  const verifyStoredSession: AppSessionContextValue['verifyStoredSession'] = useCallback(async () => {
    const { session, expired } = readStoredAuthSession()
    if (expired) {
      expireSession('Your previous session expired. Please sign in again.')
      return { state: 'expired' }
    }
    if (!session) {
      return { state: 'signed_out' }
    }
    if (!isOnline) {
      return { state: 'offline_error' }
    }

    setApiAuthToken(session.token)
    if (backendConfigured) {
      try {
        const res = await ticketwaleApi.auth.getSession()
        setCurrentUser(res.user)
        setAuthToken(session.token)
        let hasOrg = Boolean(res.user.organizationName)
        if (res.user.role === 'ORGANIZER') {
          try {
            const org = await ticketwaleApi.organizations.getOne()
            if (org) {
              setOrganization(org)
              hasOrg = true
            } else {
              hasOrg = false
            }
          } catch (orgErr) {
            if (orgErr instanceof ApiHttpError && orgErr.status === 404) {
              hasOrg = false
            } else {
              setDomainErrors((prev) => ({
                ...prev,
                organization: errorMessage(orgErr, 'Unable to verify organization profile.'),
              }))
            }
          }
        }
        return { state: 'valid', user: res.user, hasOrganization: hasOrg }
      } catch (err) {
        if (err instanceof ApiHttpError && (err.status === 401 || err.status === 403)) {
          expireSession('Session could not be validated. Please sign in again.')
          return { state: 'expired' }
        }
        return { state: 'offline_error' }
      }
    }

    if (import.meta.env.DEV) {
      try {
        const res = await fetch('/__dev-auth/session', {
          headers: { jwt: session.token },
        })
        if (res.status === 401) {
          expireSession('Previous dev session is no longer active. Please sign in again.')
          return { state: 'expired' }
        }
        if (res.ok) {
          const data = (await res.json()) as { user?: UserProfile; expiresAt?: number }
          const resolvedUser = data.user ?? session.user
          setCurrentUser(resolvedUser)
          setAuthToken(session.token)
          if (typeof data.expiresAt === 'number') setSessionExpiresAt(data.expiresAt)
          const existingOrg = readStoredValue<Organization | null>(
            ORG_STORAGE_KEY,
            IS_DEV_DEMO_ENABLED ? DEV_DEMO_ORGANIZATION : null
          )
          setOrganization(existingOrg)
          return {
            state: 'valid',
            user: resolvedUser,
            hasOrganization: Boolean(existingOrg),
          }
        }
        return { state: 'offline_error' }
      } catch {
        return { state: 'offline_error' }
      }
    }

    return {
      state: 'valid',
      user: session.user,
      hasOrganization: Boolean(session.user.organizationName),
    }
  }, [backendConfigured, expireSession, isOnline])

  // Verify initial session on mount without forcing splash redirect
  useEffect(() => {
    if (backendConfigured || !import.meta.env.DEV || !authToken || !currentUser) return
    void verifyStoredSession()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persist local/dev collections into localStorage when running without remote backend
  useEffect(() => {
    if (!backendConfigured && currentUser) {
      try {
        if (organization) {
          window.localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(organization))
        } else {
          window.localStorage.removeItem(ORG_STORAGE_KEY)
        }
        window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events))
        window.localStorage.setItem(ZONES_STORAGE_KEY, JSON.stringify(zones))
        window.localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(teamMembers))
        window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets))
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders))
        window.localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(allocations))
        window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications))
      } catch {
        // Ignore quota errors in localStorage
      }
    }
  }, [
    organization,
    events,
    zones,
    teamMembers,
    tickets,
    orders,
    allocations,
    notifications,
    backendConfigured,
    currentUser,
  ])

  useEffect(() => {
    if (!sessionExpiresAt || !currentUser) return
    const checkExpiry = () => {
      if (Date.now() >= sessionExpiresAt) {
        expireSession('Your session expired. Please sign in again.')
      }
    }
    checkExpiry()
    const timer = window.setInterval(checkExpiry, 30000)
    return () => window.clearInterval(timer)
  }, [sessionExpiresAt, currentUser, expireSession])

  const setDemoMode = useCallback(
    (enabled: boolean) => {
      if (backendConfigured) return
      setIsDemoMode(enabled)
      if (enabled) {
        setOrganization(DEV_DEMO_ORGANIZATION)
        setEvents(DEV_DEMO_EVENTS)
        setZones(DEV_DEMO_ZONES)
        setTeamMembers(DEV_DEMO_TEAM_MEMBERS)
        setTickets(DEV_DEMO_TICKETS)
        setOrders(DEV_DEMO_ORDERS)
        setAllocations(DEV_DEMO_ALLOCATIONS)
        setNotifications(DEV_DEMO_NOTIFICATIONS)
      } else {
        setOrganization(null)
        setEvents([])
        setZones([])
        setTeamMembers([])
        setTickets([])
        setOrders([])
        setAllocations([])
        setNotifications([])
        for (const k of [
          ORG_STORAGE_KEY,
          EVENTS_STORAGE_KEY,
          ZONES_STORAGE_KEY,
          TEAM_STORAGE_KEY,
          TICKETS_STORAGE_KEY,
          ORDERS_STORAGE_KEY,
          ALLOCATIONS_STORAGE_KEY,
          NOTIFICATIONS_STORAGE_KEY,
        ]) {
          window.localStorage.removeItem(k)
        }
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
      const [
        eventsRes,
        teamRes,
        assignRes,
        orgRes,
        ticketsRes,
        analyticsRes,
        ordersRes,
        allocRes,
        historyRes,
        notifRes,
      ] = await Promise.allSettled([
        ticketwaleApi.events.getAll(),
        ticketwaleApi.team.getAllSub(),
        ticketwaleApi.team.getAssignments(),
        ticketwaleApi.organizations.getOne(),
        ticketwaleApi.tickets.getAllOrganizerTickets(),
        ticketwaleApi.analytics.getOverview(),
        ticketwaleApi.orders.list(),
        ticketwaleApi.freeTickets.list(),
        ticketwaleApi.scanHistory.list(),
        ticketwaleApi.notifications.list(),
      ])

      if (eventsRes.status === 'rejected') {
        throw eventsRes.reason
      }

      const liveEvents = eventsRes.value

      // Merge staff assignment records when available
      if (teamRes.status === 'fulfilled') {
        const assignRows = assignRes.status === 'fulfilled' ? assignRes.value : []
        const enrichedMembers = teamRes.value.map((m) => {
          const memberAssigns = assignRows.filter((a) => a.staffId === m.id)
          if (memberAssigns.length === 0) return m
          return {
            ...m,
            assignedEventIds: Array.from(new Set(memberAssigns.map((a) => a.eventId))),
            assignmentRecords: memberAssigns.map((a) => ({
              assignmentId: a.assignmentId,
              eventId: a.eventId,
              assignedAt: a.assignedAt,
            })),
          }
        })
        setTeamMembers(enrichedMembers)
      }

      if (assignRes.status === 'fulfilled') {
        const assignRows = assignRes.value
        setEvents(
          liveEvents.map((e) => {
            const matched = assignRows.filter((a) => a.eventId === e.id).map((a) => a.staffId)
            return matched.length > 0 ? { ...e, assignedGateStaffIds: matched } : e
          })
        )
      } else {
        setEvents(liveEvents)
      }

      const nextDomainErrors: Partial<Record<WorkspaceDomain, string>> = {}

      if (liveEvents.length > 0) {
        const zoneResults = await Promise.allSettled(
          liveEvents.map((e) => ticketwaleApi.zones.getAllByEvent(e.id))
        )
        const mergedZones: EventZone[] = []
        let failedZoneCalls = 0
        for (const zr of zoneResults) {
          if (zr.status === 'fulfilled') mergedZones.push(...zr.value)
          else failedZoneCalls += 1
        }
        setZones(mergedZones)
        if (failedZoneCalls > 0) {
          nextDomainErrors.zones = `Unable to refresh zones for ${failedZoneCalls} event(s).`
        }
      } else {
        setZones([])
      }

      if (teamRes.status === 'rejected') {
        nextDomainErrors.team = errorMessage(teamRes.reason, 'Failed to load team members.')
      }
      if (assignRes.status === 'rejected') {
        nextDomainErrors.assignments = errorMessage(
          assignRes.reason,
          'Failed to load gate staff assignments.'
        )
      }
      if (orgRes.status === 'fulfilled') {
        setOrganization(orgRes.value)
      } else if (!(orgRes.reason instanceof ApiHttpError && orgRes.reason.status === 404)) {
        nextDomainErrors.organization = errorMessage(
          orgRes.reason,
          'Failed to load organization details.'
        )
      }
      if (ticketsRes.status === 'fulfilled') setTickets(ticketsRes.value)
      else nextDomainErrors.tickets = errorMessage(ticketsRes.reason, 'Failed to load tickets.')

      if (analyticsRes.status === 'fulfilled') setAnalyticsOverview(analyticsRes.value)
      else {
        nextDomainErrors.analytics = errorMessage(
          analyticsRes.reason,
          'Failed to load live analytics summary.'
        )
      }

      if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value)
      else nextDomainErrors.orders = errorMessage(ordersRes.reason, 'Failed to load orders.')

      if (allocRes.status === 'fulfilled') setAllocations(allocRes.value)
      else {
        nextDomainErrors.freeTickets = errorMessage(
          allocRes.reason,
          'Failed to load complimentary ticket allocations.'
        )
      }

      if (historyRes.status === 'fulfilled') setScanHistory(historyRes.value)
      else {
        nextDomainErrors.scanHistory = errorMessage(
          historyRes.reason,
          'Failed to load gate scan history.'
        )
      }

      if (notifRes.status === 'fulfilled') setNotifications(notifRes.value)
      else {
        nextDomainErrors.notifications = errorMessage(
          notifRes.reason,
          'Failed to load notifications.'
        )
      }

      setDomainErrors(nextDomainErrors)
      setDashboardStatus('ready')
    } catch (err) {
      setDashboardStatus('error')
      setDashboardError(
        err instanceof Error ? err.message : 'Failed to load live dashboard workspace data.'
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

  const login: AppSessionContextValue['login'] = async (identifier, password, rememberMe) => {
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
        const expiresAt = res.expiresAt ?? Date.now() + 1000 * 60 * 60 * 8
        const session: StoredSession = { user: res.user, token: res.token, expiresAt }
        setApiAuthToken(res.token)
        setCurrentUser(res.user)
        setAuthToken(res.token)
        setSessionExpiresAt(expiresAt)
        setOrganization(
          res.user.organizationName
            ? {
                id: res.user.organizationId,
                name: res.user.organizationName,
                supportEmail: 'support@ticketwale.live',
                status: 'ACTIVE',
                createdAt: new Date().toISOString(),
              }
            : null
        )
        persistSession(session, rememberMe)
        return { ok: true, user: res.user }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Unable to sign in.' }
      }
    }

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
        setApiAuthToken(data.token)
        setCurrentUser(data.user)
        setAuthToken(data.token)
        setSessionExpiresAt(data.expiresAt)

        if (isDemoMode) {
          setOrganization((prev) =>
            prev ?? readStoredValue<Organization | null>(ORG_STORAGE_KEY, DEV_DEMO_ORGANIZATION)
          )
          setEvents((prev) =>
            prev.length > 0 ? prev : readStoredValue(EVENTS_STORAGE_KEY, DEV_DEMO_EVENTS)
          )
          setZones((prev) =>
            prev.length > 0 ? prev : readStoredValue(ZONES_STORAGE_KEY, DEV_DEMO_ZONES)
          )
          setTeamMembers((prev) =>
            prev.length > 0 ? prev : readStoredValue(TEAM_STORAGE_KEY, DEV_DEMO_TEAM_MEMBERS)
          )
          setTickets((prev) =>
            prev.length > 0 ? prev : readStoredValue(TICKETS_STORAGE_KEY, DEV_DEMO_TICKETS)
          )
          setOrders((prev) =>
            prev.length > 0 ? prev : readStoredValue(ORDERS_STORAGE_KEY, DEV_DEMO_ORDERS)
          )
          setAllocations((prev) =>
            prev.length > 0 ? prev : readStoredValue(ALLOCATIONS_STORAGE_KEY, DEV_DEMO_ALLOCATIONS)
          )
          setNotifications((prev) =>
            prev.length > 0 ? prev : readStoredValue(NOTIFICATIONS_STORAGE_KEY, DEV_DEMO_NOTIFICATIONS)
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

  const changeOwnPassword: AppSessionContextValue['changeOwnPassword'] = async (
    currentPassword,
    newPassword
  ) => {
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
        if (res.user) {
          setCurrentUser(res.user)
        } else {
          setCurrentUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev))
        }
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
            jwt: authToken,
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

  const updateOwnProfile: AppSessionContextValue['updateOwnProfile'] = async (payload) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const nextName = payload.name?.trim()
    if (payload.name !== undefined && !nextName) {
      return { ok: false, error: 'Display name cannot be empty.' }
    }

    if (backendConfigured) {
      try {
        const updated = await ticketwaleApi.profile.update(payload)
        setCurrentUser(updated)
        return { ok: true, user: updated }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to update profile.',
        }
      }
    }

    if (import.meta.env.DEV && authToken) {
      try {
        const res = await fetch('/__dev-auth/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            jwt: authToken,
          },
          body: JSON.stringify(payload),
        })
        const data = (await res.json()) as { user?: UserProfile; error?: string }
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error || 'Unable to update profile.' }
        }
        setCurrentUser(data.user)
        const remembered = Boolean(window.localStorage.getItem(SESSION_STORAGE_KEY))
        if (sessionExpiresAt) {
          persistSession({ user: data.user, token: authToken, expiresAt: sessionExpiresAt }, remembered)
        }
        return { ok: true, user: data.user }
      } catch {
        return { ok: false, error: 'Unable to contact dev auth service.' }
      }
    }

    const updatedUser: UserProfile = {
      ...currentUser,
      name: nextName || currentUser.name,
      phone: payload.phone !== undefined ? payload.phone.trim() : currentUser.phone,
    }
    setCurrentUser(updatedUser)
    return { ok: true, user: updatedUser }
  }

  const logout = async () => {
    if (backendConfigured && authToken) {
      await ticketwaleApi.auth.logout().catch(() => undefined)
    } else if (import.meta.env.DEV && authToken) {
      await fetch('/__dev-auth/logout', {
        method: 'POST',
        headers: { jwt: authToken },
      }).catch(() => undefined)
    }
    clearAuthStorage()
    setApiAuthToken(null)
    setCurrentUser(null)
    setAuthToken(null)
    setSessionExpiresAt(null)
    setEvents([])
    setZones([])
    setTeamMembers([])
    setTickets([])
    setOrders([])
    setAllocations([])
    setScanHistory([])
    setNotifications([])
    setAnalyticsOverview(null)
    setDashboardError(null)
    setDomainErrors({})
  }

  const lookupOrganization = async () => {
    if (!currentUser) return null
    setOrganizationLoading(true)
    try {
      if (backendConfigured) {
        const org = await ticketwaleApi.organizations.getOne()
        setOrganization(org)
        clearDomainError('organization')
        return org
      }
      return organization
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 404) {
        setOrganization(null)
        clearDomainError('organization')
        return null
      }
      setDomainErrors((prev) => ({
        ...prev,
        organization: errorMessage(err, 'Unable to verify existing organization profile.'),
      }))
      return organization
    } finally {
      setOrganizationLoading(false)
    }
  }

  const saveOrganization: AppSessionContextValue['saveOrganization'] = async (payload) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'organization_setup')) {
      return { ok: false, error: 'Only an Organizer can configure organization settings.' }
    }
    const trimmedName = payload.name.trim()
    const cleanPhone = (payload.phone || payload.supportPhone || '').replace(/\s+/g, '')
    if (!trimmedName) {
      return { ok: false, error: 'Organization name is required.' }
    }
    if (cleanPhone && !/^(?:\+91)?[6-9]\d{9}$/.test(cleanPhone)) {
      return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' }
    }

    if (backendConfigured) {
      try {
        // Step 1: Create organization first (never upload logo prematurely before org exists)
        const createdOrg = await ticketwaleApi.organizations.create(payload)
        let finalOrg = createdOrg
        // Step 2: Upload logo after org record exists
        if (payload.logoFile) {
          const uploadRes = await ticketwaleApi.organizations.uploadLogo(
            payload.logoFile,
            createdOrg.id
          )
          finalOrg = { ...createdOrg, logoUrl: uploadRes.logoUrl || uploadRes.url }
        }
        setOrganization(finalOrg)
        setCurrentUser((prev) => (prev ? { ...prev, organizationName: finalOrg.name } : prev))
        return { ok: true, organization: finalOrg }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to save organization details.',
        }
      }
    }

    const nextOrg: Organization = {
      id: organization?.id ?? `org-${Date.now()}`,
      name: trimmedName,
      contactPerson: payload.contactPerson?.trim() || currentUser.name,
      phone: cleanPhone || undefined,
      termsAndConditions: payload.termsAndConditions?.trim() || '',
      notes: payload.notes?.trim() || '',
      supportEmail: payload.supportEmail.trim() || 'support@ticketwale.live',
      supportPhone: payload.phone?.trim() || payload.supportPhone?.trim() || '',
      city: payload.city?.trim() || '',
      description: payload.description?.trim() || '',
      logoUrl: payload.logoUrl ?? organization?.logoUrl,
      status: 'ACTIVE',
      createdAt: organization?.createdAt ?? new Date().toISOString(),
    }
    setOrganization(nextOrg)
    setCurrentUser((prev) =>
      prev ? { ...prev, organizationId: nextOrg.id, organizationName: nextOrg.name } : prev
    )
    return { ok: true, organization: nextOrg }
  }

  const createEvent: AppSessionContextValue['createEvent'] = async (payload) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'create_event')) {
      return { ok: false, error: 'Only an Organizer can create events.' }
    }
    if (!payload.name.trim() || !payload.venueName.trim() || !payload.city.trim()) {
      return { ok: false, error: 'Event name, venue name, and city are required.' }
    }

    if (backendConfigured) {
      let created: EventRecord | null = null
      try {
        const { mainImageFile, galleryImageFile, ...eventPayload } = payload
        created = await ticketwaleApi.events.create(eventPayload)
        const uploadedUrls: Partial<Pick<EventRecord, 'mainImageUrl' | 'galleryImageUrl'>> = {}
        if (mainImageFile) {
          const up = await ticketwaleApi.events.uploadImage(created.id, 'main', mainImageFile)
          const resolvedUrl = up.imageUrl || up.url
          if (resolvedUrl) uploadedUrls.mainImageUrl = resolvedUrl
        }
        if (galleryImageFile) {
          const up = await ticketwaleApi.events.uploadImage(created.id, 'gallery', galleryImageFile)
          const resolvedUrl = up.imageUrl || up.url
          if (resolvedUrl) uploadedUrls.galleryImageUrl = resolvedUrl
        }
        const saved =
          Object.keys(uploadedUrls).length > 0
            ? await ticketwaleApi.events.update(created.id, uploadedUrls)
            : created
        await fetchLiveWorkspaceData()
        return { ok: true, event: saved }
      } catch (err) {
        if (created) {
          await fetchLiveWorkspaceData()
          return {
            ok: false,
            event: created,
            partialCreated: true,
            error: `Event created, but media upload failed: ${errorMessage(err, 'Upload failed. Retry uploading artwork without recreating the event.')}`,
          }
        }
        return { ok: false, error: errorMessage(err, 'Failed to create event.') }
      }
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
      mainImageUrl: payload.mainImageUrl,
      galleryImageUrl: payload.galleryImageUrl,
      zonesCount: 0,
      totalCapacity: 0,
      ticketsSold: 0,
      revenue: 0,
      assignedGateStaffIds: [],
    }
    setEvents((prev) => [newEvent, ...prev])
    return { ok: true, event: newEvent }
  }

  const updateEvent: AppSessionContextValue['updateEvent'] = async (eventId, updates) => {
    const target = events.find((e) => e.id === eventId)
    if (!target) return { ok: false, error: 'Event not found.' }
    if (!currentUser || !canAccessModule(currentUser.role, 'create_event')) {
      return { ok: false, error: 'Only an Organizer can edit event configurations.' }
    }
    if (!canEditEvent(currentUser.role, target)) {
      return { ok: false, error: 'Event editing is locked after booking has started.' }
    }

    if (backendConfigured) {
      try {
        const { mainImageFile, galleryImageFile, ...eventUpdates } = updates
        let saved = await ticketwaleApi.events.update(eventId, eventUpdates)
        const uploadedUrls: Partial<Pick<EventRecord, 'mainImageUrl' | 'galleryImageUrl'>> = {}
        if (mainImageFile) {
          const up = await ticketwaleApi.events.uploadImage(eventId, 'main', mainImageFile)
          const resolvedUrl = up.imageUrl || up.url
          if (resolvedUrl) uploadedUrls.mainImageUrl = resolvedUrl
        }
        if (galleryImageFile) {
          const up = await ticketwaleApi.events.uploadImage(eventId, 'gallery', galleryImageFile)
          const resolvedUrl = up.imageUrl || up.url
          if (resolvedUrl) uploadedUrls.galleryImageUrl = resolvedUrl
        }
        if (Object.keys(uploadedUrls).length > 0) {
          saved = await ticketwaleApi.events.update(eventId, uploadedUrls)
        }
        await fetchLiveWorkspaceData()
        return { ok: true, event: saved }
      } catch (err) {
        return { ok: false, error: errorMessage(err, 'Failed to update event.') }
      }
    }

    const nextEvent: EventRecord = { ...target, ...updates }
    setEvents((prev) => prev.map((e) => (e.id === eventId ? nextEvent : e)))

    if (updates.bookingStartsAt || updates.bookingEndsAt) {
      setZones((prev) =>
        prev.map((z) =>
          z.eventId === eventId
            ? {
                ...z,
                bookingStartsAt: nextEvent.bookingStartsAt,
                bookingEndsAt: nextEvent.bookingEndsAt,
              }
            : z
        )
      )
    }

    return { ok: true, event: nextEvent }
  }

  const togglePublishEvent: AppSessionContextValue['togglePublishEvent'] = async (eventId) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'events')) {
      return { ok: false, error: 'Unauthorized to change event publishing status.' }
    }
    const target = events.find((e) => e.id === eventId)
    if (!target) return { ok: false, error: 'Event not found.' }
    const nextPublish = target.status === 'DRAFT'
    if (nextPublish && !canPublishEvent(currentUser.role, target)) {
      return { ok: false, error: 'Add at least one zone before publishing this event.' }
    }

    if (backendConfigured) {
      try {
        await ticketwaleApi.events.togglePublish(eventId, nextPublish)
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to toggle publishing.' }
      }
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

  const deleteEvent: AppSessionContextValue['deleteEvent'] = async (eventId) => {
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

    if (backendConfigured) {
      try {
        await ticketwaleApi.events.delete(eventId)
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete event.' }
      }
    }

    setEvents((prev) => prev.filter((e) => e.id !== eventId))
    return { ok: true }
  }

  const createZoneWithCategories: AppSessionContextValue['createZoneWithCategories'] = async (
    input
  ) => {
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

    if (backendConfigured) {
      let created: EventZone | null = null
      try {
        const { imageFile, ...zonePayload } = input
        created = await ticketwaleApi.zones.create(zonePayload)
        if (imageFile) {
          const uploaded = await ticketwaleApi.zones.uploadImage(event.id, created.id, imageFile)
          const resolvedUrl = uploaded.imageUrl || uploaded.url
          if (resolvedUrl) {
            await ticketwaleApi.zones.update(created.id, { imageUrl: resolvedUrl })
          }
        }
        await fetchLiveWorkspaceData()
        return { ok: true, zoneId: created.id }
      } catch (err) {
        if (created) {
          await fetchLiveWorkspaceData()
          return {
            ok: false,
            zoneId: created.id,
            partialCreated: true,
            error: `Zone created, but image upload failed: ${errorMessage(err, 'Retry uploading zone image.')}`,
          }
        }
        return { ok: false, error: errorMessage(err, 'Failed to create zone.') }
      }
    }

    const zoneId = `zone-${Date.now()}`
    const newZone: EventZone = {
      id: zoneId,
      eventId: event.id,
      name: input.name.trim(),
      description: input.description.trim(),
      imageUrl: input.imageUrl,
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

  const updateZone: AppSessionContextValue['updateZone'] = async (eventId, zoneId, updates) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'zones')) {
      return { ok: false, error: 'Unauthorized to edit zones.' }
    }
    const event = events.find((e) => e.id === eventId)
    const zone = zones.find((z) => z.id === zoneId && z.eventId === eventId)
    if (!event || !zone) return { ok: false, error: 'Zone not found.' }

    const nextCapacity = updates.capacity !== undefined ? Number(updates.capacity) : zone.capacity
    if (!Number.isFinite(nextCapacity) || nextCapacity < zone.sold + zone.hold) {
      return {
        ok: false,
        error: `Capacity cannot be less than sold + held tickets (${zone.sold + zone.hold}).`,
      }
    }
    const cats = updates.categories ?? zone.categories
    const totalCatQty = cats.reduce((s, c) => s + c.totalQuantity, 0)
    if (nextCapacity < totalCatQty) {
      return {
        ok: false,
        error: `Capacity (${nextCapacity}) cannot be less than total allocated categories (${totalCatQty}).`,
      }
    }

    if (backendConfigured) {
      try {
        const { imageFile, ...zoneUpdates } = updates
        await ticketwaleApi.zones.update(zoneId, zoneUpdates)
        if (imageFile) {
          const uploaded = await ticketwaleApi.zones.uploadImage(eventId, zoneId, imageFile)
          const resolvedUrl = uploaded.imageUrl || uploaded.url
          if (resolvedUrl) {
            await ticketwaleApi.zones.update(zoneId, { imageUrl: resolvedUrl })
          }
        }
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return { ok: false, error: errorMessage(err, 'Failed to update zone.') }
      }
    }

    const capDelta = nextCapacity - zone.capacity
    setZones((prev) =>
      prev.map((z) =>
        z.id === zoneId
          ? {
              ...z,
              ...updates,
              name: updates.name?.trim() || z.name,
              description: updates.description?.trim() ?? z.description,
              capacity: nextCapacity,
              available: nextCapacity - z.sold - z.hold,
              categories: cats,
            }
          : z
      )
    )
    if (capDelta !== 0) {
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId ? { ...e, totalCapacity: Math.max(0, e.totalCapacity + capDelta) } : e
        )
      )
    }
    return { ok: true }
  }

  const deleteZone: AppSessionContextValue['deleteZone'] = async (
    eventId,
    zoneId,
    actorPassword
  ) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'zones')) {
      return { ok: false, error: 'Unauthorized to delete zones.' }
    }
    const zone = zones.find((z) => z.id === zoneId && z.eventId === eventId)
    const event = events.find((e) => e.id === eventId)
    if (!zone || !event) return { ok: false, error: 'Zone not found.' }
    if (hasBookingStarted(event)) {
      return { ok: false, error: 'Zone deletion is disabled once event booking has started.' }
    }
    if (zone.sold > 0 || zone.hold > 0) {
      return {
        ok: false,
        error: 'Cannot delete a zone that has sold or held tickets.',
      }
    }
    if (actorPassword !== undefined) {
      if (!actorPassword.trim()) {
        return { ok: false, error: 'Manager password confirmation is required to delete a zone.' }
      }
      if (!backendConfigured && import.meta.env.DEV && authToken) {
        try {
          const verifyRes = await fetch('/__dev-auth/verify-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', jwt: authToken },
            body: JSON.stringify({ password: actorPassword }),
          })
          if (!verifyRes.ok) {
            return { ok: false, error: 'Incorrect confirmation password.' }
          }
        } catch {
          return { ok: false, error: 'Unable to verify confirmation password.' }
        }
      }
    }

    if (backendConfigured) {
      try {
        await ticketwaleApi.zones.delete(zoneId)
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete zone.' }
      }
    }

    setZones((prev) => prev.filter((z) => z.id !== zoneId))
    setEvents((prev) =>
      prev.map((e) => {
        if (e.id !== eventId) return e
        const nextZonesCount = Math.max(0, e.zonesCount - 1)
        return {
          ...e,
          zonesCount: nextZonesCount,
          totalCapacity: Math.max(0, e.totalCapacity - zone.capacity),
          status: nextZonesCount === 0 ? 'DRAFT' : e.status,
        }
      })
    )
    return { ok: true }
  }

  const addCategoryToZone: AppSessionContextValue['addCategoryToZone'] = async (
    eventId,
    zoneId,
    payload
  ) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'zones')) {
      return { ok: false, error: 'Unauthorized to manage ticket categories.' }
    }
    const zone = zones.find((z) => z.id === zoneId && z.eventId === eventId)
    if (!zone) return { ok: false, error: 'Zone not found.' }

    const currentAllocated = zone.categories.reduce((s, c) => s + c.totalQuantity, 0)
    if (currentAllocated + payload.totalQuantity > zone.capacity) {
      return {
        ok: false,
        error: `Adding ${payload.totalQuantity} tickets would exceed zone capacity (${zone.capacity}).`,
      }
    }

    const nextCategories = [
      ...zone.categories,
      {
        ...payload,
        id: `cat-${Date.now()}`,
        zoneId,
        soldQuantity: 0,
        holdQuantity: 0,
      },
    ]
    return updateZone(eventId, zoneId, { categories: nextCategories })
  }

  const updateCategoryInZone: AppSessionContextValue['updateCategoryInZone'] = async (
    eventId,
    zoneId,
    categoryId,
    payload
  ) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'zones')) {
      return { ok: false, error: 'Unauthorized to update ticket categories.' }
    }
    const event = events.find((e) => e.id === eventId)
    const zone = zones.find((z) => z.id === zoneId && z.eventId === eventId)
    const cat = zone?.categories.find((c) => c.id === categoryId)
    if (!event || !zone || !cat) return { ok: false, error: 'Category not found.' }
    if (hasBookingStarted(event)) {
      return { ok: false, error: 'Zone categories are locked after booking starts.' }
    }

    const nextQty = payload.totalQuantity !== undefined ? Number(payload.totalQuantity) : cat.totalQuantity
    if (nextQty < cat.soldQuantity + cat.holdQuantity) {
      return {
        ok: false,
        error: `Category quantity cannot be less than sold + held (${cat.soldQuantity + cat.holdQuantity}).`,
      }
    }
    const nextCategories = zone.categories.map((c) =>
      c.id === categoryId ? { ...c, ...payload } : c
    )
    return updateZone(eventId, zoneId, { categories: nextCategories })
  }

  const deleteCategoryFromZone: AppSessionContextValue['deleteCategoryFromZone'] = async (
    eventId,
    zoneId,
    categoryId
  ) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'zones')) {
      return { ok: false, error: 'Unauthorized to delete ticket categories.' }
    }
    const event = events.find((e) => e.id === eventId)
    const zone = zones.find((z) => z.id === zoneId && z.eventId === eventId)
    const cat = zone?.categories.find((c) => c.id === categoryId)
    if (!event || !zone || !cat) return { ok: false, error: 'Category not found.' }
    if (hasBookingStarted(event)) {
      return { ok: false, error: 'Zone categories are locked after booking starts.' }
    }
    if (cat.soldQuantity > 0) {
      return { ok: false, error: 'Cannot delete a category with sold tickets.' }
    }
    if (zone.categories.length <= 1) {
      return { ok: false, error: 'At least one ticket category is required per zone.' }
    }
    const nextCategories = zone.categories.filter((c) => c.id !== categoryId)
    return updateZone(eventId, zoneId, { categories: nextCategories })
  }

  const createMember: AppSessionContextValue['createMember'] = async (payload) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const allowed = getCreatableMemberRoles(currentUser.role)
    if (!allowed.includes(payload.role)) {
      return {
        ok: false,
        error: `Your role (${currentUser.role}) cannot create ${payload.role} accounts.`,
      }
    }
    const duplicate = teamMembers.some(
      (m) => m.email.toLowerCase() === payload.email.trim().toLowerCase()
    )
    if (duplicate) {
      return { ok: false, error: 'A team member with this email address already exists.' }
    }

    if (backendConfigured) {
      try {
        const created = await ticketwaleApi.team.createSub(payload)
        await fetchLiveWorkspaceData()
        return { ok: true, member: created }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to create member.' }
      }
    }

    const created: TeamMember = {
      id: `mem-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim().startsWith('+')
        ? payload.phone.trim()
        : `+91 ${payload.phone.trim()}`,
      role: payload.role,
      assignedEventIds: [],
      assignmentRecords: [],
      createdAt: new Date().toISOString(),
      createdByRole: currentUser.role,
    }
    setTeamMembers((prev) => [created, ...prev])
    return { ok: true, member: created }
  }

  const updateMemberPassword: AppSessionContextValue['updateMemberPassword'] = async (
    memberId,
    newPassword
  ) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const member = teamMembers.find((m) => m.id === memberId)
    if (!member) return { ok: false, error: 'Team member not found.' }
    if (!canManageMember(currentUser.role, member.role)) {
      return { ok: false, error: 'Not authorized to change this member password.' }
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' }
    }

    if (backendConfigured) {
      try {
        await ticketwaleApi.team.changeSubPassword(memberId, newPassword)
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to update member password.',
        }
      }
    }

    return { ok: true }
  }

  const deleteMember: AppSessionContextValue['deleteMember'] = async (memberId, actorPassword) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' }
    const member = teamMembers.find((m) => m.id === memberId)
    if (!member) return { ok: false, error: 'Team member not found.' }
    if (!canManageMember(currentUser.role, member.role)) {
      return { ok: false, error: 'You are not authorized to delete this member.' }
    }
    if (!actorPassword.trim()) {
      return { ok: false, error: 'Password confirmation is required to delete an account.' }
    }

    if (backendConfigured) {
      try {
        await ticketwaleApi.team.deleteSub(memberId, actorPassword)
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to delete account.',
        }
      }
    }

    if (import.meta.env.DEV && authToken) {
      try {
        const res = await fetch('/__dev-auth/verify-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            jwt: authToken,
          },
          body: JSON.stringify({ password: actorPassword }),
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string }
          return { ok: false, error: data.error || 'Incorrect confirmation password.' }
        }
      } catch {
        return { ok: false, error: 'Unable to verify confirmation password.' }
      }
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

  const assignGateStaffToEvent: AppSessionContextValue['assignGateStaffToEvent'] = async (
    memberId,
    eventId
  ) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'assign_gate_staff')) {
      return {
        ok: false,
        error: 'Only Organizer, Admin, or Sub Admin can assign Gate Staff to events.',
      }
    }
    const member = teamMembers.find((m) => m.id === memberId)
    const event = events.find((e) => e.id === eventId)
    if (!member || !event) return { ok: false, error: 'Member or event not found.' }
    if (member.role !== 'GATE_STAFF') {
      return { ok: false, error: 'Only Gate Staff accounts can be assigned to venue gates.' }
    }
    if (member.assignedEventIds.includes(eventId) || event.assignedGateStaffIds.includes(memberId)) {
      return {
        ok: false,
        error: 'Duplicate assignment prevented: staff already assigned to this event.',
      }
    }

    if (backendConfigured) {
      try {
        await ticketwaleApi.team.assignStaff(memberId, eventId)
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Assignment failed.' }
      }
    }

    const newRecord = {
      assignmentId: `asgn-${Date.now()}`,
      eventId,
      assignedAt: new Date().toISOString(),
    }

    setTeamMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              assignedEventIds: [...m.assignedEventIds, eventId],
              assignmentRecords: [...(m.assignmentRecords ?? []), newRecord],
            }
          : m
      )
    )
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId ? { ...e, assignedGateStaffIds: [...e.assignedGateStaffIds, memberId] } : e
      )
    )
    return { ok: true }
  }

  const removeGateStaffFromEvent: AppSessionContextValue['removeGateStaffFromEvent'] = async (
    memberId,
    eventId
  ) => {
    if (!currentUser || !canAccessModule(currentUser.role, 'assign_gate_staff')) {
      return {
        ok: false,
        error: 'Only Organizer, Admin, or Sub Admin can remove Gate Staff assignments.',
      }
    }

    const member = teamMembers.find((m) => m.id === memberId)
    const assignmentRecord = member?.assignmentRecords?.find((r) => r.eventId === eventId)

    if (backendConfigured) {
      try {
        if (!assignmentRecord) {
          throw new Error('Assignment ID missing; reload assignments first.')
        }
        await ticketwaleApi.team.deleteAssignment(assignmentRecord.assignmentId)
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Removal failed.' }
      }
    }

    setTeamMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              assignedEventIds: m.assignedEventIds.filter((id) => id !== eventId),
              assignmentRecords: (m.assignmentRecords ?? []).filter((r) => r.eventId !== eventId),
            }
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

  const allocateFreeTickets: AppSessionContextValue['allocateFreeTickets'] = async (payload) => {
    if (!currentUser || !['ORGANIZER', 'ADMIN'].includes(currentUser.role)) {
      return { ok: false, error: 'Only Organizer and Admin can allocate complimentary tickets.' }
    }
    const event = events.find((e) => e.id === payload.eventId)
    const recipient = teamMembers.find((m) => m.id === payload.toMemberId)
    if (!event || !recipient) {
      return { ok: false, error: 'Select a valid event and team recipient.' }
    }

    if (recipient.role === 'GATE_STAFF') {
      return {
        ok: false,
        error: 'Complimentary ticket allocations target Admin or Sub Admin accounts.',
      }
    }
    if (currentUser.role === 'ADMIN' && recipient.role !== 'SUB_ADMIN') {
      return {
        ok: false,
        error: 'Admin accounts can allocate complimentary tickets to Sub Admins only.',
      }
    }
    if (!Number.isFinite(payload.quantity) || payload.quantity <= 0) {
      return { ok: false, error: 'Allocation quantity must be greater than 0.' }
    }

    const zone = payload.zoneId ? zones.find((z) => z.id === payload.zoneId) : undefined
    const eventZones = zones.filter((z) => z.eventId === event.id)
    const availableBalance = zone
      ? zone.available
      : eventZones.reduce((acc, z) => acc + Math.max(0, z.available), 0)

    if (payload.quantity > availableBalance) {
      return {
        ok: false,
        error: `Insufficient available balance (${availableBalance} remaining in ${zone ? zone.name : event.name}).`,
      }
    }

    if (backendConfigured) {
      try {
        const created = await ticketwaleApi.freeTickets.allocate(payload)
        await fetchLiveWorkspaceData()
        return { ok: true, allocation: created }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Allocation failed.' }
      }
    }

    const record: FreeTicketAllocation = {
      id: `alloc-${Date.now()}`,
      eventId: event.id,
      eventName: event.name,
      zoneId: zone?.id,
      zoneName: zone?.name,
      fromRole: currentUser.role,
      fromName: currentUser.name,
      toRole: recipient.role,
      toMemberId: recipient.id,
      toName: recipient.name,
      quantity: payload.quantity,
      usedQuantity: 0,
      returnedQuantity: 0,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      syncStatus: 'LOCAL_ONLY',
    }

    setAllocations((prev) => [record, ...prev])
    if (zone) {
      setZones((prev) =>
        prev.map((z) =>
          z.id === zone.id
            ? { ...z, available: z.available - payload.quantity, hold: z.hold + payload.quantity }
            : z
        )
      )
    } else {
      let remainingToDeduct = payload.quantity
      setZones((prev) =>
        prev.map((z) => {
          if (z.eventId !== event.id || remainingToDeduct <= 0 || z.available <= 0) return z
          const deduct = Math.min(z.available, remainingToDeduct)
          remainingToDeduct -= deduct
          return { ...z, available: z.available - deduct, hold: z.hold + deduct }
        })
      )
    }
    return { ok: true, allocation: record }
  }

  const returnFreeTickets: AppSessionContextValue['returnFreeTickets'] = async (
    allocationId,
    returnQuantity
  ) => {
    if (!currentUser || !['SUB_ADMIN', 'ADMIN', 'ORGANIZER'].includes(currentUser.role)) {
      return { ok: false, error: 'Unauthorized to return complimentary tickets.' }
    }
    const target = allocations.find((a) => a.id === allocationId)
    if (!target || target.status !== 'ACTIVE') {
      return { ok: false, error: 'Only active allocations can return unused tickets.' }
    }
    const unused = target.quantity - target.usedQuantity - target.returnedQuantity
    if (!Number.isFinite(returnQuantity) || returnQuantity <= 0 || returnQuantity > unused) {
      return { ok: false, error: `Return quantity must be between 1 and ${unused}.` }
    }

    if (backendConfigured) {
      try {
        await ticketwaleApi.freeTickets.returnUnused(allocationId, returnQuantity)
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Return failed.' }
      }
    }

    const nextReturned = target.returnedQuantity + returnQuantity
    const isFullyReturned = target.usedQuantity + nextReturned >= target.quantity
    setAllocations((prev) =>
      prev.map((a) =>
        a.id === allocationId
          ? {
              ...a,
              returnedQuantity: nextReturned,
              status: isFullyReturned ? 'RETURNED' : 'ACTIVE',
            }
          : a
      )
    )
    if (target.zoneId) {
      setZones((prev) =>
        prev.map((z) =>
          z.id === target.zoneId
            ? {
                ...z,
                available: z.available + returnQuantity,
                hold: Math.max(0, z.hold - returnQuantity),
              }
            : z
        )
      )
    }
    return { ok: true }
  }

  const revertFreeAllocation: AppSessionContextValue['revertFreeAllocation'] = async (
    allocationId
  ) => {
    if (!currentUser || currentUser.role !== 'ORGANIZER') {
      return { ok: false, error: 'Only an Organizer can revert allocations.' }
    }
    const target = allocations.find((a) => a.id === allocationId)
    if (!target || target.status !== 'ACTIVE') {
      return { ok: false, error: 'Allocation is not active.' }
    }

    if (backendConfigured) {
      try {
        await ticketwaleApi.freeTickets.revert(allocationId)
        await fetchLiveWorkspaceData()
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Revert failed.' }
      }
    }

    const unused = target.quantity - target.usedQuantity - target.returnedQuantity
    setAllocations((prev) =>
      prev.map((a) =>
        a.id === allocationId
          ? { ...a, returnedQuantity: a.returnedQuantity + unused, status: 'REVERTED' }
          : a
      )
    )
    if (target.zoneId && unused > 0) {
      setZones((prev) =>
        prev.map((z) =>
          z.id === target.zoneId
            ? { ...z, available: z.available + unused, hold: Math.max(0, z.hold - unused) }
            : z
        )
      )
    }
    return { ok: true }
  }

  const markNotificationRead = async (id: string) => {
    if (backendConfigured) {
      await ticketwaleApi.notifications.markRead(id).catch(() => undefined)
    }
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const markAllNotificationsRead = async () => {
    if (backendConfigured) {
      await ticketwaleApi.notifications.markAllRead().catch(() => undefined)
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const pushNotification: AppSessionContextValue['pushNotification'] = (n) => {
    setNotifications((prev) => [
      {
        ...n,
        id: `notif-${Date.now()}`,
        createdAt: new Date().toISOString(),
        read: false,
      },
      ...prev,
    ])
  }

  const metrics: DashboardMetrics | null = useMemo(() => {
    if (dashboardStatus === 'error' && events.length === 0) {
      return null
    }
    if (!backendConfigured && events.length === 0) {
      return null
    }
    if (isDemoMode && !backendConfigured) {
      return computeDemoMetrics(events)
    }
    const todayKey = new Date().toDateString()
    const validScans = scanHistory.filter(
      (s) => s.status === 'CONFIRMED' || s.status === 'VALID'
    )
    const todaysValidScans = validScans.filter((s) => {
      const dt = new Date(s.scannedAt)
      return !Number.isNaN(dt.getTime()) && dt.toDateString() === todayKey
    })
    return {
      revenue: events.reduce((acc, e) => acc + e.revenue, 0),
      ticketsSold: events.reduce((acc, e) => acc + e.ticketsSold, 0),
      activeEvents: events.filter((e) => e.status === 'PUBLISHED').length,
      todaysCheckIns: todaysValidScans.length,
      checkedIn: validScans.length,
      totalTickets: tickets.length || events.reduce((acc, e) => acc + e.ticketsSold, 0),
      pendingCheckIns: Math.max(
        0,
        (tickets.length || events.reduce((acc, e) => acc + e.ticketsSold, 0)) -
          validScans.length
      ),
      invalidScans: scanHistory.filter(
        (s) => s.status === 'INVALID' || s.status === 'REJECTED'
      ).length,
    }
  }, [backendConfigured, dashboardStatus, isDemoMode, events, tickets.length, scanHistory])

  const value: AppSessionContextValue = {
    currentUser,
    sessionExpiresAt,
    sessionExpiredNotice,
    backendConfigured,
    isDemoMode,
    setDemoMode,
    isOnline,
    organization,
    organizationLoading,
    events,
    zones,
    teamMembers,
    tickets,
    orders,
    allocations,
    scanHistory,
    notifications,
    analyticsOverview,
    metrics,
    dashboardStatus,
    dashboardError,
    domainErrors,
    clearDomainError,
    retryFetch: fetchLiveWorkspaceData,
    verifyStoredSession,
    login,
    changeOwnPassword,
    updateOwnProfile,
    logout,
    saveOrganization,
    lookupOrganization,
    createEvent,
    updateEvent,
    togglePublishEvent,
    deleteEvent,
    createZoneWithCategories,
    updateZone,
    deleteZone,
    addCategoryToZone,
    updateCategoryInZone,
    deleteCategoryFromZone,
    createMember,
    updateMemberPassword,
    deleteMember,
    assignGateStaffToEvent,
    removeGateStaffFromEvent,
    allocateFreeTickets,
    returnFreeTickets,
    revertFreeAllocation,
    markNotificationRead,
    markAllNotificationsRead,
    pushNotification,
  }

  return <AppSessionContext.Provider value={value}>{children}</AppSessionContext.Provider>
}

export function useAppSession() {
  const ctx = useContext(AppSessionContext)
  if (!ctx) throw new Error('useAppSession must be used inside AppSessionProvider')
  return ctx
}
