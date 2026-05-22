import { useAuthStore } from '../stores/authStore';

export const usePermission = () => {
  const { user } = useAuthStore();

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    if (user.permissions.includes('*')) return true;
    return user.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some((permission) => hasPermission(permission));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every((permission) => hasPermission(permission));
  };

  const hasRole = (role: 'admin' | 'data_admin' | 'analyst' | 'business_user'): boolean => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return user.role === role;
  };

  const isAdmin = (): boolean => {
    return user?.role === 'admin';
  };

  const isViewer = (): boolean => {
    return user?.role === 'business_user';
  };

  const canWrite = (): boolean => {
    return hasPermission('metric:write') || hasRole('admin');
  };

  const canDelete = (): boolean => {
    return hasPermission('metric:delete') || hasRole('admin');
  };

  const canApprove = (): boolean => {
    return hasPermission('approval:write') || hasRole('admin');
  };

  const canManageUsers = (): boolean => {
    return hasRole('admin');
  };

  const canExport = (): boolean => {
    return hasPermission('metric:read') || hasRole('admin');
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
    isAdmin,
    isViewer,
    canWrite,
    canDelete,
    canApprove,
    canManageUsers,
    canExport,
  };
};
