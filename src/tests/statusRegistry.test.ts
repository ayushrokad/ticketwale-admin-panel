import { describe, expect, it } from 'vitest';
import { STATUS_REGISTRY, resolveModuleStatus } from '../config/statusRegistry';
import { resolveStatusTone } from '../utils/statusTone';

describe('Centralized Status Registry & Semantic Consistency', () => {
  it('distinguishes Event lifecycle statuses cleanly (Upcoming vs Ongoing vs Completed vs Draft vs Cancelled vs Paused)', () => {
    expect(resolveStatusTone('Upcoming', 'event')).toBe('info');
    expect(resolveStatusTone('Ongoing', 'event')).toBe('success');
    expect(resolveStatusTone('Published', 'event')).toBe('success');
    expect(resolveStatusTone('Completed', 'event')).toBe('neutral');
    expect(resolveStatusTone('Draft', 'event')).toBe('neutral');
    expect(resolveStatusTone('Paused', 'event')).toBe('warning');
    expect(resolveStatusTone('Cancelled', 'event')).toBe('danger');
  });

  it('preserves module-specific semantic distinctions without color collisions', () => {
    // Event finished ('Completed') is neutral grey; Refund/Payout completed is green success
    expect(resolveStatusTone('Completed', 'event')).toBe('neutral');
    expect(resolveStatusTone('Completed', 'refund')).toBe('success');
    expect(resolveStatusTone('Completed', 'payout')).toBe('success');

    // Open support conversation is informational blue; Open unresolved alert is danger red
    expect(resolveStatusTone('Open', 'support')).toBe('info');
    expect(resolveStatusTone('Open', 'alert')).toBe('danger');

    // Processing/Scheduled are informational blue; Pending states are amber warning
    expect(resolveStatusTone('Processing', 'payout')).toBe('info');
    expect(resolveStatusTone('Scheduled', 'payout')).toBe('info');
    expect(resolveStatusTone('Pending', 'payout')).toBe('warning');
    expect(resolveStatusTone('Pending Verification', 'booking')).toBe('warning');
  });

  it('handles inventory anomalies and unknown fallback values safely', () => {
    expect(resolveStatusTone('-4 Anomaly', 'ticket')).toBe('danger');
    expect(resolveStatusTone('Sold Out', 'ticket')).toBe('danger');
    expect(resolveStatusTone('Low Inventory', 'ticket')).toBe('warning');
    expect(resolveStatusTone('Active', 'ticket')).toBe('success');
    expect(resolveModuleStatus('event', 'SomeUnknownStatus').tone).toBe('neutral');
  });

  it('defines non-empty semantic meaning for every registered status', () => {
    for (const [mod, entries] of Object.entries(STATUS_REGISTRY)) {
      for (const [key, def] of Object.entries(entries)) {
        expect(def.label.length, `${mod}.${key} label`).toBeGreaterThan(0);
        expect(def.semanticMeaning.length, `${mod}.${key} meaning`).toBeGreaterThan(0);
      }
    }
  });
});
