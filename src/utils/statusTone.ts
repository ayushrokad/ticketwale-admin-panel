import type { StatusTone } from '../components/ui/StatusBadge';
import {
  resolveGlobalFallbackTone,
  resolveModuleStatus,
  type StatusModule,
} from '../config/statusRegistry';

/**
 * Single centralized status tone resolver delegating to STATUS_REGISTRY.
 * Pass `module` (e.g. 'event', 'support', 'report') when a status word has
 * module-specific lifecycle semantics (such as Event 'Completed' vs Refund 'Completed').
 */
export function resolveStatusTone(
  value: string | null | undefined,
  module?: StatusModule
): StatusTone {
  if (!value) return 'neutral';
  const normalized = value.trim().toLowerCase();
  if (normalized.includes('anomaly')) return 'danger';
  if (module) {
    return resolveModuleStatus(module, value).tone;
  }
  return resolveGlobalFallbackTone(normalized);
}
