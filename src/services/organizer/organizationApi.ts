import { organizerRequest, type OrganizerApiOptions } from './organizerApiClient';
import type { OrganizationProfile } from '../../types/organizer';

export async function getOrganizerOrganization(options: OrganizerApiOptions) {
  return organizerRequest<{ data?: OrganizationProfile | null; organization?: OrganizationProfile | null }>(
    '/organizer/getOne',
    { method: 'GET' },
    options
  );
}

export async function uploadOrganizationLogo(file: File, options: OrganizerApiOptions) {
  const form = new FormData();
  form.append('file', file);
  return organizerRequest<{ url?: string; fileUrl?: string; data?: { url?: string } }>(
    '/upload/file/Organization',
    { method: 'POST', body: form },
    options
  );
}

export async function createOrganization(
  payload: Omit<OrganizationProfile, 'id'>,
  options: OrganizerApiOptions
) {
  return organizerRequest<OrganizationProfile>(
    '/organizer/create',
    { method: 'POST', body: JSON.stringify(payload) },
    options
  );
}
