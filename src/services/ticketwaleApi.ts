import type {
  ApiPendingResult,
  EventRecord,
  TeamMember,
  UserProfile,
} from '@/types/ticketwale'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? ''

export function isBackendConfigured(): boolean {
  return API_BASE_URL.length > 0
}

export function getApiBaseUrl(): string {
  return API_BASE_URL
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!isBackendConfigured()) {
    throw new Error(
      'Backend API URL is not configured (VITE_API_BASE_URL). Enable UI Preview Mode to inspect screens without a live server.'
    )
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new Error(errorText || `Request failed with status ${response.status}`)
  }

  return response.json() as Promise<T>
}

export interface LoginPayload {
  email: string
  password: string
  rememberMe: boolean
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
}

/**
 * Typed Ticketwale API surface.
 * Separates implemented REST contracts from documented pending endpoints
 * (such as QR ticket validation and server-synced free-ticket history).
 */
export const ticketwaleApi = {
  auth: {
    login: (payload: LoginPayload) =>
      requestJson<{ user: UserProfile; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    changePassword: (payload: { currentPassword: string; newPassword: string }) =>
      requestJson<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  events: {
    list: () => requestJson<EventRecord[]>('/events'),
    create: (payload: CreateEventPayload) =>
      requestJson<EventRecord>('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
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

  team: {
    list: () => requestJson<TeamMember[]>('/team/members'),
    create: (payload: CreateMemberPayload) =>
      requestJson<TeamMember>('/team/members', {
        method: 'POST',
        body: JSON.stringify(payload),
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

  scanner: {
    /**
     * Documented Boundary:
     * Raw QR reading is supported, while backend validation API is pending.
     * Must NEVER fabricate a verified/admitted ticket response.
     */
    validateQrPayload: async (rawQrPayload: string): Promise<ApiPendingResult> => ({
      status: 'PENDING_BACKEND_API',
      feature: 'QR Ticket Validation',
      message:
        'Backend ticket validation API is pending integration. Raw QR payload captured only; entry cannot be confirmed without server confirmation.',
      rawPayload: rawQrPayload,
    }),
  },
}
