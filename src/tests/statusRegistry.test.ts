import { describe, expect, it } from 'vitest';
import { STATUS_REGISTRY, resolveModuleStatus } from '../config/statusRegistry';
import { SEMANTIC_STATUS_COLORS } from '../constants/statusColors';
import { resolveStatusTone } from '../utils/statusTone';

const pageSources = import.meta.glob<string>('../pages/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('Centralized Status Registry & Global Cross-Page Consistency', () => {
  it('distinguishes Event lifecycle statuses cleanly (Upcoming blue vs Ongoing teal vs Published green vs Paused orange vs Completed/Draft neutral vs Cancelled danger)', () => {
    expect(resolveStatusTone('Upcoming', 'event')).toBe('info');
    expect(resolveStatusTone('Ongoing', 'event')).toBe('teal');
    expect(resolveStatusTone('Published', 'event')).toBe('success');
    expect(resolveStatusTone('Completed', 'event')).toBe('neutral');
    expect(resolveStatusTone('Draft', 'event')).toBe('neutral');
    expect(resolveStatusTone('Paused', 'event')).toBe('orange');
    expect(resolveStatusTone('Pending', 'event')).toBe('warning');
    expect(resolveStatusTone('Cancelled', 'event')).toBe('danger');
  });

  it('preserves module-specific semantic distinctions without color collisions', () => {
    expect(resolveStatusTone('Completed', 'event')).toBe('neutral');
    expect(resolveStatusTone('Completed', 'refund')).toBe('success');
    expect(resolveStatusTone('Completed', 'payout')).toBe('success');

    expect(resolveStatusTone('Open', 'support')).toBe('info');
    expect(resolveStatusTone('Open', 'alert')).toBe('danger');

    expect(resolveStatusTone('Processing', 'payout')).toBe('info');
    expect(resolveStatusTone('Scheduled', 'payout')).toBe('info');
    expect(resolveStatusTone('Pending', 'payout')).toBe('warning');
    expect(resolveStatusTone('Pending Verification', 'booking')).toBe('warning');
  });

  it('handles inventory anomalies, distinct orange warning tones, and unknown fallback values safely', () => {
    expect(resolveStatusTone('-4 Anomaly', 'ticket')).toBe('danger');
    expect(resolveStatusTone('Sold Out', 'ticket')).toBe('danger');
    expect(resolveStatusTone('Low Inventory', 'ticket')).toBe('orange');
    expect(resolveStatusTone('Warning', 'alert')).toBe('orange');
    expect(resolveStatusTone('Active', 'ticket')).toBe('success');
    expect(resolveModuleStatus('event', 'SomeUnknownStatus').tone).toBe('neutral');

    expect(SEMANTIC_STATUS_COLORS.teal.dotToken).toBe('var(--status-teal-dot)');
    expect(SEMANTIC_STATUS_COLORS.orange.dotToken).toBe('var(--status-orange-dot)');
    expect(Object.keys(SEMANTIC_STATUS_COLORS)).toEqual([
      'success',
      'teal',
      'info',
      'warning',
      'orange',
      'danger',
      'neutral',
    ]);
  });

  it('defines non-empty semantic meaning for every registered status', () => {
    for (const [mod, entries] of Object.entries(STATUS_REGISTRY)) {
      for (const [key, def] of Object.entries(entries)) {
        expect(def.label.length, `${mod}.${key} label`).toBeGreaterThan(0);
        expect(def.semanticMeaning.length, `${mod}.${key} meaning`).toBeGreaterThan(0);
      }
    }
  });

  it('guarantees zero page files bypass statusRegistry with hardcoded info status overrides', () => {
    const entries = Object.entries(pageSources);
    expect(entries.length).toBeGreaterThanOrEqual(16);

    for (const [file, content] of entries) {
      expect(content, `${file} must not hardcode tone="info" for dynamic status/bookingStatus/accountStatus`).not.toMatch(
        /<StatusBadge\s+tone="info"\s+label=\{(?:[a-z]+\.(?:status|bookingStatus|accountStatus)|selected[A-Za-z]+\.accountStatus)\}/
      );
      expect(content, `${file} must not contain old inline Ongoing/Completed ternary`).not.toContain(
        "r.status === 'Ongoing' ? 'success' : r.status === 'Cancelled'"
      );
    }
  });
});
