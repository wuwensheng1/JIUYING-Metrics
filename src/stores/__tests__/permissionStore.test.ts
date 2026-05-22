import { describe, it, expect, beforeEach } from 'vitest';
import { usePermissionStore } from '../permissionStore';

describe('permissionStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('initial state contains all four roles', () => {
    const { permissions } = usePermissionStore.getState();
    expect(permissions).toHaveLength(4);
    const roles = permissions.map((r) => r.role);
    expect(roles).toContain('super_admin');
    expect(roles).toContain('data_admin');
    expect(roles).toContain('analyst');
    expect(roles).toContain('business_user');
  });

  it('getRolePermissions returns correct permissions for super_admin', () => {
    const perms = usePermissionStore.getState().getRolePermissions('super_admin');
    expect(perms).toContain('user:manage');
    expect(perms).toContain('system:config');
    expect(perms).toContain('metric:create');
    expect(perms.length).toBeGreaterThan(0);
  });

  it('getRolePermissions returns empty array for unknown role', () => {
    const perms = usePermissionStore.getState().getRolePermissions('unknown_role' as any);
    expect(perms).toEqual([]);
  });

  it('hasPermission returns true for existing permission', () => {
    expect(usePermissionStore.getState().hasPermission('super_admin', 'user:manage')).toBe(true);
    expect(usePermissionStore.getState().hasPermission('analyst', 'metric:view')).toBe(true);
  });

  it('hasPermission returns false for non-existing permission', () => {
    expect(usePermissionStore.getState().hasPermission('business_user', 'user:manage')).toBe(false);
    expect(usePermissionStore.getState().hasPermission('analyst', 'system:config')).toBe(false);
  });

  it('super_admin has all permissions including system:config', () => {
    const { hasPermission } = usePermissionStore.getState();
    expect(hasPermission('super_admin', 'system:config')).toBe(true);
    expect(hasPermission('super_admin', 'user:manage')).toBe(true);
    expect(hasPermission('super_admin', 'role:assign')).toBe(true);
    expect(hasPermission('super_admin', 'metric:delete')).toBe(true);
  });

  it('business_user has limited permissions', () => {
    const { hasPermission } = usePermissionStore.getState();
    expect(hasPermission('business_user', 'metric:view')).toBe(true);
    expect(hasPermission('business_user', 'ask:query')).toBe(true);
    expect(hasPermission('business_user', 'dashboard:view')).toBe(true);
    expect(hasPermission('business_user', 'metric:create')).toBe(false);
    expect(hasPermission('business_user', 'user:manage')).toBe(false);
  });

  it('getAllPermissions returns all 22 permission definitions', () => {
    const allPerms = usePermissionStore.getState().getAllPermissions();
    expect(allPerms).toHaveLength(22);
    expect(allPerms[0].code).toBe('user:manage');
    expect(allPerms[allPerms.length - 1].code).toBe('system:config');
  });

  it('getRoles returns all role definitions with correct names', () => {
    const roles = usePermissionStore.getState().getRoles();
    expect(roles).toHaveLength(4);
    const superAdmin = roles.find((r) => r.role === 'super_admin');
    expect(superAdmin?.roleName).toBe('超级管理员');
    const dataAdmin = roles.find((r) => r.role === 'data_admin');
    expect(dataAdmin?.roleName).toBe('数据管理员');
  });
});
