import { organizerRequest, type OrganizerApiOptions } from './organizerApiClient';
import type {
  OrganizerAnalyticsSummary,
  OrganizerTicketRecord,
  ZoneAnalyticsItem,
} from '../../types/organizer';

export async function getOrganizerAnalytics(options: OrganizerApiOptions) {
  return organizerRequest<{ data?: OrganizerAnalyticsSummary } & Partial<OrganizerAnalyticsSummary>>(
    '/organizer/analytics',
    { method: 'GET' },
    options
  );
}

export async function getOrganizerEventAnalytics(eventId: string, options: OrganizerApiOptions) {
  return organizerRequest<{ data?: ZoneAnalyticsItem[]; zones?: ZoneAnalyticsItem[] }>(
    `/organizer/analyticsEvent/${encodeURIComponent(eventId)}`,
    { method: 'GET' },
    options
  );
}

export async function getOrganizerAllTickets(
  params: { page?: number; limit?: number; eventId?: string } = {},
  options: OrganizerApiOptions
) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.eventId) qs.set('eventId', params.eventId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return organizerRequest<{ data?: OrganizerTicketRecord[]; tickets?: OrganizerTicketRecord[]; total?: number }>(
    `/organizer/allticket${suffix}`,
    { method: 'GET' },
    options
  );
}
