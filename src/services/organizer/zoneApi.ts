import { organizerRequest, resolveOrganizerBaseUrl, type OrganizerApiOptions } from './organizerApiClient';
import type { EventZoneRecord } from '../../types/organizer';

export function normalizeOrganizerMediaUrl(rawPath?: string, baseUrlOverride?: string): string {
  if (!rawPath) return '';
  const trimmed = rawPath.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  const base = resolveOrganizerBaseUrl(baseUrlOverride).replace(/\/api$/i, '');
  return `${base}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

export async function getEventZones(eventId: string, options: OrganizerApiOptions) {
  return organizerRequest<{ data?: EventZoneRecord[]; zones?: EventZoneRecord[] }>(
    `/zone/getAll/${encodeURIComponent(eventId)}`,
    { method: 'GET' },
    options
  );
}

export async function getZoneOne(zoneId: string, options: OrganizerApiOptions) {
  return organizerRequest<{ data?: EventZoneRecord; zone?: EventZoneRecord }>(
    `/zone/getOne/${encodeURIComponent(zoneId)}`,
    { method: 'GET' },
    options
  );
}

export async function uploadZoneImage(file: File, options: OrganizerApiOptions) {
  const form = new FormData();
  form.append('file', file);
  return organizerRequest<{ url?: string; fileUrl?: string; data?: { url?: string } }>(
    '/upload/file/zone',
    { method: 'POST', body: form },
    options
  );
}

export async function createEventZone(
  payload: Partial<EventZoneRecord>,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ data?: EventZoneRecord }>(
    '/zone/create',
    { method: 'POST', body: JSON.stringify(payload) },
    options
  );
}

export async function updateEventZone(
  zoneId: string,
  payload: Partial<EventZoneRecord>,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ data?: EventZoneRecord }>(
    `/zone/update/${encodeURIComponent(zoneId)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    options
  );
}

export async function deleteEventZone(
  zoneId: string,
  password: string,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ ok?: boolean }>(
    `/zone/delete/${encodeURIComponent(zoneId)}`,
    { method: 'DELETE', body: JSON.stringify({ password }) },
    options
  );
}
