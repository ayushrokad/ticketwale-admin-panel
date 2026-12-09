import { organizerRequest, type OrganizerApiOptions } from './organizerApiClient';
import type { OrganizerEventRecord } from '../../types/organizer';

export async function getOrganizerEvents(
  params: { page?: number; limit?: number; search?: string } = {},
  options: OrganizerApiOptions
) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.search?.trim()) qs.set('search', params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return organizerRequest<{ data?: OrganizerEventRecord[]; events?: OrganizerEventRecord[]; total?: number }>(
    `/event/getAll${suffix}`,
    { method: 'GET' },
    options
  );
}

export async function getOrganizerEventOne(eventId: string, options: OrganizerApiOptions) {
  return organizerRequest<{ data?: OrganizerEventRecord; event?: OrganizerEventRecord }>(
    `/event/getOne/${encodeURIComponent(eventId)}`,
    { method: 'GET' },
    options
  );
}

export async function uploadEventImage(file: File, options: OrganizerApiOptions) {
  const form = new FormData();
  form.append('file', file);
  return organizerRequest<{ url?: string; fileUrl?: string; data?: { url?: string } }>(
    '/upload/file/event',
    { method: 'POST', body: form },
    options
  );
}

export async function createOrganizerEvent(
  payload: Partial<OrganizerEventRecord>,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ data?: OrganizerEventRecord }>(
    '/event/create',
    { method: 'POST', body: JSON.stringify(payload) },
    options
  );
}

export async function updateOrganizerEvent(
  eventId: string,
  payload: Partial<OrganizerEventRecord>,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ data?: OrganizerEventRecord }>(
    `/event/update/${encodeURIComponent(eventId)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    options
  );
}

export async function deleteOrganizerEvent(
  eventId: string,
  password: string,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ ok?: boolean }>(
    `/event/delete/${encodeURIComponent(eventId)}`,
    { method: 'DELETE', body: JSON.stringify({ password }) },
    options
  );
}
