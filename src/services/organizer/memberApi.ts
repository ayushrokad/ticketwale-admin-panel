import { organizerRequest, type OrganizerApiOptions } from './organizerApiClient';
import type { OrganizerTeamMember } from '../../types/organizer';

export async function getSubordinateMembers(options: OrganizerApiOptions) {
  return organizerRequest<{ data?: OrganizerTeamMember[]; users?: OrganizerTeamMember[] }>(
    '/auth/getAllSub',
    { method: 'GET' },
    options
  );
}

export async function getMemberById(userId: string, options: OrganizerApiOptions) {
  return organizerRequest<{ data?: OrganizerTeamMember; user?: OrganizerTeamMember }>(
    `/auth/getById/${encodeURIComponent(userId)}`,
    { method: 'GET' },
    options
  );
}

export async function createSubordinateMember(
  payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'admin' | 'sub_admin' | 'gate_staff';
  },
  options: OrganizerApiOptions
) {
  return organizerRequest<{ data?: OrganizerTeamMember }>(
    '/auth/createSub',
    { method: 'POST', body: JSON.stringify(payload) },
    options
  );
}

export async function changeMemberPassword(
  userId: string,
  payload: { newPassword?: string; currentPassword?: string; password?: string },
  options: OrganizerApiOptions
) {
  return organizerRequest<{ ok?: boolean; message?: string }>(
    `/auth/changePassword/${encodeURIComponent(userId)}`,
    { method: 'POST', body: JSON.stringify(payload) },
    options
  );
}

export async function deleteSubordinateMember(
  userId: string,
  password: string,
  options: OrganizerApiOptions
) {
  return organizerRequest<{ ok?: boolean }>(
    `/auth/deleteSub/${encodeURIComponent(userId)}`,
    { method: 'POST', body: JSON.stringify({ password }) },
    options
  );
}
