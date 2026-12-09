import { organizerRequest, type OrganizerApiOptions } from './organizerApiClient';
import type { StaffAssignmentRecord } from '../../types/organizer';

export async function getStaffAssignments(options: OrganizerApiOptions) {
  return organizerRequest<{ data?: StaffAssignmentRecord[]; assignments?: StaffAssignmentRecord[] }>(
    '/event/getAssign',
    { method: 'GET' },
    options
  );
}

export async function assignStaffToEvent(
  staffId: string,
  eventId: string,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ data?: StaffAssignmentRecord }>(
    `/event/assign/${encodeURIComponent(staffId)}`,
    { method: 'POST', body: JSON.stringify({ eventId }) },
    options
  );
}

export async function deleteStaffAssignment(
  assignmentId: string,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ ok?: boolean }>(
    `/event/deleteAssign/${encodeURIComponent(assignmentId)}`,
    { method: 'POST' },
    options
  );
}
