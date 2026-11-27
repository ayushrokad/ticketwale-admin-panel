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
  TeamMember,
  TicketCategory,
  TicketInventoryItem,
  UserProfile,
  VerifiedTicketPayload,
} from '@/types/ticketwale'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? ''

let currentBearerToken: string | null = null
let onUnauthorizedCallback: (() => void) | null = null

export function setApiAuthToken(token: string | null) {
  currentBearerToken = token
}

export function setApiUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorizedCallback = handler
}

export function isBackendConfigured(): boolean {
  return API_BASE_URL.length > 0
}

export function getApiBaseUrl(): string {
  return API_BASE_URL
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!isBackendConfigured()) {
    throw new Error(
      'Backend API URL is not configured (VITE_API_BASE_URL). Running in local/dev workspace mode.'
    )
  }

  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(currentBearerToken ? { Authorization: `Bearer ${currentBearerToken}` } : {}),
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
    throw new Error(errorText || `Request failed with status ${response.status}`)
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
  supportEmail: string
  supportPhone?: string
  city?: string
  description?: string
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
  capacity?: number
}

export interface TicketCategoryPayload {
  name: string
  ticketType: TicketCategory['ticketType']
  description: string
  price: number
  personsPerTicket: number
  totalQuantity: number
  isActive: boolean
}

export interface AllocateFreeTicketsPayload {
  eventId: string
  zoneId?: string
  toMemberId: string
  quantity: number
}

/**
 * Typed Ticketwale API surface covering all 14 functional domains.
 * Separates live REST contracts (invoked when VITE_API_BASE_URL is configured)
 * from strict PENDING_BACKEND_API boundaries (QR verification & entry confirmation).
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
    lookup: () => requestJson<Organization | null>('/organizations/current'),
    create: (payload: OrganizationPayload) =>
      requestJson<Organization>('/organizations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (orgId: string, payload: Partial<OrganizationPayload>) =>
      requestJson<Organization>(`/organizations/${orgId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    uploadLogo: (orgId: string, file: File) => {
      const fd = new FormData()
      fd.append('logo', file)
      return requestJson<{ logoUrl: string }>(`/organizations/${orgId}/logo`, {
        method: 'POST',
        body: fd,
      })
    },
  },

  events: {
    list: () => requestJson<EventRecord[]>('/events'),
    getById: (eventId: string) => requestJson<EventRecord>(`/events/${eventId}`),
    create: (payload: CreateEventPayload) =>
      requestJson<EventRecord>('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (eventId: string, payload: UpdateEventPayload) =>
      requestJson<EventRecord>(`/events/${eventId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    uploadImage: (eventId: string, slot: 'main' | 'gallery', file: File) => {
      const fd = new FormData()
      fd.append('slot', slot)
      fd.append('image', file)
      return requestJson<{ imageUrl: string }>(`/events/${eventId}/images`, {
        method: 'POST',
        body: fd,
      })
    },
    togglePublish: (eventId: string, publish: boolean) =>
      requestJson<EventRecord>(`/events/${eventId}/publish`, {
        method: 'PATCH',
        body: JSON.stringify({ publish }),
      }),
    delete: (eventId: string) =>
      requestJson<{ deleted: boolean }>(`/events/${eventId}`, {
        method: 'DELETE',
      }),
  },

  zones: {
    listByEvent: (eventId: string) => requestJson<EventZone[]>(`/events/${eventId}/zones`),
    getById: (eventId: string, zoneId: string) =>
      requestJson<EventZone>(`/events/${eventId}/zones/${zoneId}`),
    create: (payload: CreateZonePayload) =>
      requestJson<EventZone>(`/events/${payload.eventId}/zones`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (eventId: string, zoneId: string, payload: UpdateZonePayload) =>
      requestJson<EventZone>(`/events/${eventId}/zones/${zoneId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    delete: (eventId: string, zoneId: string) =>
      requestJson<{ deleted: boolean }>(`/events/${eventId}/zones/${zoneId}`, {
        method: 'DELETE',
      }),
    uploadImage: (eventId: string, zoneId: string, file: File) => {
      const fd = new FormData()
      fd.append('image', file)
      return requestJson<{ imageUrl: string }>(`/events/${eventId}/zones/${zoneId}/image`, {
        method: 'POST',
        body: fd,
      })
    },
  },

  categories: {
    create: (zoneId: string, payload: TicketCategoryPayload) =>
      requestJson<TicketCategory>(`/zones/${zoneId}/categories`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (zoneId: string, categoryId: string, payload: Partial<TicketCategoryPayload>) =>
      requestJson<TicketCategory>(`/zones/${zoneId}/categories/${categoryId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    delete: (zoneId: string, categoryId: string) =>
      requestJson<{ deleted: boolean }>(`/zones/${zoneId}/categories/${categoryId}`, {
        method: 'DELETE',
      }),
  },

  tickets: {
    list: (params?: { eventId?: string }) =>
      requestJson<TicketInventoryItem[]>(
        params?.eventId ? `/tickets?eventId=${encodeURIComponent(params.eventId)}` : '/tickets'
      ),
    getById: (ticketId: string) => requestJson<TicketInventoryItem>(`/tickets/${ticketId}`),
  },

  orders: {
    list: (params?: { eventId?: string }) =>
      requestJson<OrderRecord[]>(
        params?.eventId ? `/orders?eventId=${encodeURIComponent(params.eventId)}` : '/orders'
      ),
    getById: (orderId: string) => requestJson<OrderRecord>(`/orders/${orderId}`),
  },

  analytics: {
    overview: () => requestJson<AnalyticsOverview>('/analytics/overview'),
    eventDetail: (eventId: string) => requestJson<EventZone[]>(`/analytics/events/${eventId}`),
  },

  team: {
    list: () => requestJson<TeamMember[]>('/team/members'),
    getById: (memberId: string) => requestJson<TeamMember>(`/team/members/${memberId}`),
    create: (payload: CreateMemberPayload) =>
      requestJson<TeamMember>('/team/members', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    updatePassword: (memberId: string, newPassword: string) =>
      requestJson<{ updated: boolean }>(`/team/members/${memberId}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ password: newPassword }),
      }),
    deleteWithPassword: (memberId: string, actorPassword: string) =>
      requestJson<{ deleted: boolean }>(`/team/members/${memberId}`, {
        method: 'DELETE',
        body: JSON.stringify({ password: actorPassword }),
      }),
    assignEvent: (memberId: string, eventId: string) =>
      requestJson<{ assigned: boolean }>(`/team/members/${memberId}/assignments`, {
        method: 'POST',
        body: JSON.stringify({ eventId }),
      }),
    removeAssignment: (memberId: string, eventId: string) =>
      requestJson<{ removed: boolean }>(`/team/members/${memberId}/assignments/${eventId}`, {
        method: 'DELETE',
      }),
  },

  freeTickets: {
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
     * Calls `/scanner/validate` ONLY when live backend is configured.
     * Otherwise explicitly returns PENDING_BACKEND_API — NEVER fabricates valid/admitted tickets.
     */
    validateQrPayload: async (
      rawQrPayload: string
    ): Promise<ApiPendingResult | VerifiedTicketPayload> => {
      if (!isBackendConfigured()) {
        return {
          status: 'PENDING_BACKEND_API',
          feature: 'QR Ticket Validation',
          message:
            'Backend ticket validation API is pending integration. Raw QR payload captured only; entry cannot be confirmed without server confirmation.',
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
          status: 'PENDING_BACKEND_API',
          feature: 'Manual Ticket Verification',
          message:
            'Backend manual ticket lookup endpoint is pending integration. Ticket ID captured only; no validation status can be issued offline.',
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
    list: () => requestJson<ScanHistoryRecord[]>('/scanner/history'),
  },

  notifications: {
    list: () => requestJson<NotificationItem[]>('/notifications'),
    markRead: (notificationId: string) =>
      requestJson<{ ok: boolean }>(`/notifications/${notificationId}/read`, { method: 'PATCH' }),
    markAllRead: () => requestJson<{ ok: boolean }>('/notifications/read-all', { method: 'POST' }),
  },
}
