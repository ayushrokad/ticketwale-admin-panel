import { organizerRequest, type OrganizerApiOptions } from './organizerApiClient';
import type { ComplimentaryAllocationRecord } from '../../types/organizer';

export interface CreateComplimentaryPayload {
  eventId: string;
  eventName: string;
  zoneId: string;
  zoneName: string;
  categoryName?: string;
  recipientEmail: string;
  recipientName: string;
  recipientRole: 'admin' | 'sub_admin' | 'gate_staff';
  quantity: number;
  notes?: string;
}

export async function getComplimentaryAllocations(options: OrganizerApiOptions) {
  return organizerRequest<{
    data?: ComplimentaryAllocationRecord[];
    allocations?: ComplimentaryAllocationRecord[];
  }>('/organizer/complimentary', { method: 'GET' }, options);
}

export async function getComplimentaryAllocationOne(
  allocationId: string,
  options: OrganizerApiOptions
) {
  return organizerRequest<{
    data?: ComplimentaryAllocationRecord;
    allocation?: ComplimentaryAllocationRecord;
  }>(`/organizer/complimentary/${encodeURIComponent(allocationId)}`, { method: 'GET' }, options);
}

export async function createComplimentaryAllocation(
  payload: CreateComplimentaryPayload,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ data?: ComplimentaryAllocationRecord; allocation?: ComplimentaryAllocationRecord }>(
    '/organizer/complimentary/allocate',
    { method: 'POST', body: JSON.stringify(payload) },
    options
  );
}

export async function returnComplimentaryAllocation(
  allocationId: string,
  payload: { quantity: number; mode: 'return' | 'revert' },
  options: OrganizerApiOptions
) {
  return organizerRequest<{ data?: ComplimentaryAllocationRecord; allocation?: ComplimentaryAllocationRecord }>(
    `/organizer/complimentary/return/${encodeURIComponent(allocationId)}`,
    { method: 'POST', body: JSON.stringify(payload) },
    options
  );
}
