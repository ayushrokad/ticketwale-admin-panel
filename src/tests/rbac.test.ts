import { describe, expect, it } from 'vitest';
import { canViewFinancialAmounts, hasPermission, MASTER_NAVIGATION } from '../auth/permissions';

describe('RBAC permissions and 16-page navigation matrix', () => {
  it('allows Super Admin full dashboard, finance, and export access', () => {
    expect(hasPermission('super_admin', 'dashboard', 'view')).toBe(true);
    expect(hasPermission('super_admin', 'dashboard', 'export')).toBe(true);
    expect(hasPermission('super_admin', 'finance', 'reconcile')).toBe(true);
    expect(canViewFinancialAmounts('super_admin')).toBe(true);
  });

  it('restricts Support Executive from viewing financial amounts or exporting', () => {
    expect(hasPermission('support_executive', 'dashboard', 'view')).toBe(true);
    expect(hasPermission('support_executive', 'dashboard', 'export')).toBe(false);
    expect(hasPermission('support_executive', 'finance', 'view')).toBe(false);
    expect(canViewFinancialAmounts('support_executive')).toBe(false);
  });

  it('restricts Finance Manager from managing team or support while allowing finance reconciliation', () => {
    expect(hasPermission('finance_manager', 'finance', 'reconcile')).toBe(true);
    expect(hasPermission('finance_manager', 'team', 'manage')).toBe(false);
    expect(hasPermission('finance_manager', 'support', 'view')).toBe(false);
  });

  it('tracks all 16 Super Admin sidebar pages with zero placeholder routes remaining', () => {
    expect(MASTER_NAVIGATION).toHaveLength(16);
    const implemented = MASTER_NAVIGATION.filter((n) => n.implemented);
    expect(implemented).toHaveLength(16);
  });
});
