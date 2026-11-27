import type {
  AnalyticsOverview,
  ApiPendingResult,
  EventRecord,
  EventZone,
  FreeTicketAllocation,
  NotificationItem,
  OrderRecord,
  Organization,
  ScanHistoryRecord,
  StaffAssignmentRecord,
  TeamMember,
  TicketCategory,
  TicketInventoryItem,
  UserProfile,
  VerifiedTicketPayload,
} from '@/types/ticketwale'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? ''

let currentJwtToken: string | null = null
let onUnauthorizedCallback: (() => void) | null = null

export function setApiAuthToken(token: string | null) {
  currentJwtToken = token
}

export function setApiUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorizedCallback = handler
}

export function isBackendConfigured(): boolean {
  return API_BASE_URL.length > 0
}

export class ApiHttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiHttpError'
    this.status = status
  }
}

export function getApiBaseUrl(): string {
  return API_BASE_URL
}

/**
 * Ticketwale API transport per Figma handoff specification:
 * Passes decrypted login token inside the custom `jwt` HTTP header.
 */
async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!isBackendConfigured()) {
    throw new Error(
      'Backend service URL is not configured (VITE_API_BASE_URL). Running in isolated local workspace mode.'
    )
  }

  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(currentJwtToken ? { jwt: currentJwtToken } : {}),
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  })

  if (response.status === 401) {
    onUnauthorizedCallback?.()
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new ApiHttpError(
      response.status,
      errorText || `Request failed with status ${response.status}`
    )
  }

  if (response.status === 204) {
    return {} as T
  }

  return response.json() as Promise<T>
}

export interface LoginPayload {
  email: string
  password: string
  rememberMe: boolean
}

export interface OrganizationPayload {
  name: string
  contactPerson?: string
  phone?: string
  termsAndConditions?: string
  notes?: string
  supportEmail: string
  supportPhone?: string
  city?: string
  description?: string
  logoUrl?: string
}

export interface CreateMemberPayload {
  role: TeamMember['role']
  name: string
  email: string
  phone: string
  password: string
}

export interface CreateEventPayload {
  name: string
  description: string
  category: string
  eventStartsAt: string
  eventEndsAt: string
  bookingStartsAt: string
  bookingEndsAt: string
  venueName: string
  pinCode: string
  city: string
  state: string
  address: string
  locationLink: string
  refundPolicy: 'Refundable' | 'Non-refundable'
  mainImageUrl?: string
  galleryImageUrl?: string
  mainImageFile?: File
  galleryImageFile?: File
}

export type UpdateEventPayload = Partial<CreateEventPayload>

export interface CreateZonePayload {
  eventId: string
  name: string
  description: string
  imageUrl?: string
  imageFile?: File
  capacity: number
  categories: Array<Omit<TicketCategory, 'id' | 'zoneId' | 'soldQuantity' | 'holdQuantity'>>
}

export interface UpdateZonePayload {
  name?: string
  description?: string
  imageUrl?: string
  imageFile?: File
  capacity?: number
  categories?: TicketCategory[]
}

export interface TicketCategoryPayload {
  name: string
  ticketType: TicketCategory['ticketType']
  description: string
  price: number
  personsPerTicket: number
  totalQuantity: number
  isActive: boolean
  seasonPassStartsAt?: string
  seasonPassEndsAt?: string
}

export interface AllocateFreeTicketsPayload {
  eventId: string
  zoneId?: string
  toMemberId: string
  quantity: number
}

/**
 * Typed Ticketwale API surface aligned with documented management endpoints.
 * Pending backend endpoints (Orders, Ticket Details, Scanner Validation, Scan History,
 * Manual Verification, Notifications, Profile, Free Tickets) document dependencies without
 * fabricating successful live responses.
 */
export const ticketwaleApi = {
  auth: {
    login: (payload: LoginPayload) =>
      requestJson<{ user: UserProfile; token: string; expiresAt?: number }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    getSession: () => requestJson<{ user: UserProfile; expiresAt?: number }>('/auth/me'),
    logout: () => requestJson<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
    changePassword: (payload: { currentPassword: string; newPassword: string }) =>
      requestJson<{ message: string; user?: UserProfile }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  profile: {
    get: () => requestJson<UserProfile>('/profile'),
    update: (payload: Partial<Pick<UserProfile, 'name' | 'phone'>>) =>
      requestJson<UserProfile>('/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    requestDeletion: (reason?: string) =>
      requestJson<{ submitted: boolean; message: string }>('/profile/deletion-request', {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
  },

  organizations: {
    getOne: () => requestJson<Organization | null>('/organizer/getOne'),
    create: (payload: OrganizationPayload) =>
      requestJson<Organization>('/organizer/create', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    uploadLogo: (file: File, orgId?: string) => {
      const fd = new FormData()
      fd.append('file', file)
      if (orgId) fd.append('organizationId', orgId)
      return requestJson<{ logoUrl: string; url?: string }>('/upload/file/Organization', {
        method: 'POST',
        body: fd,
      })
    },
  },

  events: {
    getAll: () => requestJson<EventRecord[]>('/event/getAll'),
    getOne: (eventId: string) => requestJson<EventRecord>(`/event/getOne/${eventId}`),
    create: (payload: CreateEventPayload) =>
      requestJson<EventRecord>('/event/create', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (eventId: string, payload: UpdateEventPayload) =>
      requestJson<EventRecord>(`/event/update/${eventId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (eventId: string) =>
      requestJson<{ deleted: boolean }>(`/event/delete/${eventId}`, {
        method: 'DELETE',
      }),
    togglePublish: (eventId: string, publish: boolean) =>
      requestJson<EventRecord>(`/event/update/${eventId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: publish ? 'PUBLISHED' : 'DRAFT' }),
      }),
    uploadImage: (eventId: string, slot: 'main' | 'gallery', file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('eventId', eventId)
      fd.append('slot', slot)
      return requestJson<{ imageUrl?: string; url?: string }>('/upload/file/Event', {
        method: 'POST',
        body: fd,
      })
    },
  },

  zones: {
    getAllByEvent: (eventId: string) => requestJson<EventZone[]>(`/zone/getAll/${eventId}`),
    getOne: (zoneId: string) => requestJson<EventZone>(`/zone/getOne/${zoneId}`),
    create: (payload: CreateZonePayload) =>
      requestJson<EventZone>('/zone/create', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (zoneId: string, payload: UpdateZonePayload) =>
      requestJson<EventZone>(`/zone/update/${zoneId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (zoneId: string) =>
      requestJson<{ deleted: boolean }>(`/zone/delete/${zoneId}`, {
        method: 'DELETE',
      }),
    uploadImage: (eventId: string, zoneId: string, file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('eventId', eventId)
      fd.append('zoneId', zoneId)
      return requestJson<{ imageUrl?: string; url?: string }>('/upload/file/Zone', {
        method: 'POST',
        body: fd,
      })
    },
  },

  tickets: {
    getAllOrganizerTickets: (params?: { eventId?: string }) =>
      requestJson<TicketInventoryItem[]>(
        params?.eventId
          ? `/organizer/allticket?eventId=${encodeURIComponent(params.eventId)}`
          : '/organizer/allticket'
      ),
    /** Documented dependency: dedicated single-ticket detail endpoint awaiting backend contract */
    getOne: (ticketId: string) => requestJson<TicketInventoryItem>(`/tickets/${ticketId}`),
  },

  orders: {
    /** Documented dependency: dedicated orders endpoints awaiting backend contract */
    list: (params?: { eventId?: string }) =>
      requestJson<OrderRecord[]>(
        params?.eventId ? `/orders?eventId=${encodeURIComponent(params.eventId)}` : '/orders'
      ),
    getOne: (orderId: string) => requestJson<OrderRecord>(`/orders/${orderId}`),
  },

  analytics: {
    getOverview: () => requestJson<AnalyticsOverview>('/organizer/analytics'),
    getEventAnalytics: (eventId: string) =>
      requestJson<EventZone[]>(`/organizer/analyticsEvent/${eventId}`),
  },

  team: {
    getAllSub: () => requestJson<TeamMember[]>('/auth/getAllSub'),
    getById: (userId: string) => requestJson<TeamMember>(`/auth/getById/${userId}`),
    createSub: (payload: CreateMemberPayload) =>
      requestJson<TeamMember>('/auth/createSub', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    changeSubPassword: (userId: string, newPassword: string) =>
      requestJson<{ updated: boolean }>(`/auth/changePassword/${userId}`, {
        method: 'POST',
        body: JSON.stringify({ password: newPassword }),
      }),
    deleteSub: (userId: string, actorPassword: string) =>
      requestJson<{ deleted: boolean }>(`/auth/deleteSub/${userId}`, {
        method: 'POST',
        body: JSON.stringify({ password: actorPassword }),
      }),
    assignStaff: (staffId: string, eventId: string) =>
      requestJson<StaffAssignmentRecord>(`/event/assign/${staffId}`, {
        method: 'POST',
        body: JSON.stringify({ eventId }),
      }),
    getAssignments: () =>
      requestJson<Array<{ assignmentId: string; staffId: string; eventId: string; assignedAt: string }>>(
        '/event/getAssign'
      ),
    deleteAssignment: (assignmentId: string) =>
      requestJson<{ removed: boolean }>(`/event/deleteAssign/${assignmentId}`, {
        method: 'POST',
      }),
  },

  freeTickets: {
    /** Documented dependency: Free-ticket server synchronization awaiting backend endpoints */
    list: () => requestJson<FreeTicketAllocation[]>('/free-tickets/allocations'),
    allocate: (payload: AllocateFreeTicketsPayload) =>
      requestJson<FreeTicketAllocation>('/free-tickets/allocations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    returnUnused: (allocationId: string, quantity: number) =>
      requestJson<FreeTicketAllocation>(`/free-tickets/allocations/${allocationId}/return`, {
        method: 'POST',
        body: JSON.stringify({ quantity }),
      }),
    revert: (allocationId: string) =>
      requestJson<FreeTicketAllocation>(`/free-tickets/allocations/${allocationId}/revert`, {
        method: 'POST',
      }),
  },

  scanner: {
    /**
     * Strict Boundary:
     * Raw capture only when backend is unconfigured; never returns verified/valid result locally.
     */
    validateQrPayload: async (
      rawQrPayload: string
    ): Promise<ApiPendingResult | VerifiedTicketPayload> => {
      if (!isBackendConfigured()) {
        return {
          status: 'SERVICE_UNAVAILABLE',
          feature: 'QR Ticket Verification',
          message:
            'Ticket verification service is not connected yet. Raw QR payload was captured only; no entry validation can be issued without server confirmation.',
          rawPayload: rawQrPayload,
        }
      }
      return requestJson<VerifiedTicketPayload>('/scanner/validate', {
        method: 'POST',
        body: JSON.stringify({ payload: rawQrPayload }),
      })
    },
    verifyManualTicket: async (
      ticketCode: string
    ): Promise<ApiPendingResult | VerifiedTicketPayload> => {
      if (!isBackendConfigured()) {
        return {
          status: 'SERVICE_UNAVAILABLE',
          feature: 'Manual Ticket Verification',
          message:
            'Manual verification lookup is not connected to a live venue server yet. No admission confirmation is issued locally.',
          rawPayload: ticketCode,
        }
      }
      return requestJson<VerifiedTicketPayload>('/scanner/verify-manual', {
        method: 'POST',
        body: JSON.stringify({ ticketCode }),
      })
    },
    confirmEntry: (ticketId: string, count: number) =>
      requestJson<{ confirmed: boolean; entriesRemaining: number; record: ScanHistoryRecord }>(
        '/scanner/confirm',
        {
          method: 'POST',
          body: JSON.stringify({ ticketId, count }),
        }
      ),
  },

  scanHistory: {
    /** Documented dependency: waiting for authoritative scan history contract */
    list: () => requestJson<ScanHistoryRecord[]>('/scanner/history'),
  },

  notifications: {
    /** Documented dependency: waiting for notification feed endpoints */
    list: () => requestJson<NotificationItem[]>('/notifications'),
    markRead: (notificationId: string) =>
      requestJson<{ ok: boolean }>(`/notifications/${notificationId}/read`, { method: 'PATCH' }),
    markAllRead: () => requestJson<{ ok: boolean }>('/notifications/read-all', { method: 'POST' }),
  },
}
