import { ROLE_PRESETS } from './permissions';
import type { PlatformRole } from '../types/auth';
import type { OrganizerRole } from '../types/organizer';

export type ResolvedRole =
  | {
      ecosystem: 'super_admin';
      role: PlatformRole;
      destination: '/dashboard';
    }
  | {
      ecosystem: 'organizer';
      role: OrganizerRole;
      destination: '/organizer/dashboard' | '/organizer/scanner';
    }
  | {
      ecosystem: 'unsupported';
      rawRole: string;
    };

const ORGANIZER_ROLE_SET = new Set<string>(['organizer', 'admin', 'sub_admin', 'gate_staff']);

/**
 * Single authoritative role resolver mapping backend role strings to frontend
 * authorization ecosystems without ever confusing Admin with Super Admin or
 * defaulting missing roles to privileged levels.
 */
export function resolveBackendRole(rawRole: unknown): ResolvedRole {
  if (rawRole === undefined || rawRole === null || String(rawRole).trim() === '') {
    return { ecosystem: 'unsupported', rawRole: '' };
  }

  const normalized = String(rawRole).trim().toLowerCase().replace(/[\s-]+/g, '_');

  if (normalized === 'subadmin') {
    return { ecosystem: 'organizer', role: 'sub_admin', destination: '/organizer/dashboard' };
  }
  if (normalized === 'gatestaff' || normalized === 'gate_staff') {
    return { ecosystem: 'organizer', role: 'gate_staff', destination: '/organizer/scanner' };
  }
  if (ORGANIZER_ROLE_SET.has(normalized)) {
    return {
      ecosystem: 'organizer',
      role: normalized as OrganizerRole,
      destination: '/organizer/dashboard',
    };
  }

  if (normalized in ROLE_PRESETS) {
    return {
      ecosystem: 'super_admin',
      role: normalized as PlatformRole,
      destination: '/dashboard',
    };
  }

  return { ecosystem: 'unsupported', rawRole: String(rawRole) };
}
