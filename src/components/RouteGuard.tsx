import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore, usePermission } from '@/stores/authStore';
import { PageErrorFallback } from './ErrorBoundary';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  requiredPermissions?: string[];
  requiredRoles?: ('admin' | 'data_admin' | 'analyst' | 'business_user')[];
  fallbackPath?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredPermissions,
  requiredRoles,
  fallbackPath = '/login',
}) => {
  const { isAuthenticated } = useAuthStore();
  const { hasPermission, hasRole } = usePermission();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={fallbackPath} state={{ from: location }} replace />;
  }

  if (requiredRoles && !requiredRoles.some(role => hasRole(role))) {
    return (
      <PageErrorFallback
        title="权限不足"
        message="您没有权限访问该页面，请联系管理员申请权限。"
      />
    );
  }

  if (requiredPermissions && !requiredPermissions.some(perm => hasPermission(perm))) {
    return (
      <PageErrorFallback
        title="权限不足"
        message="您没有访问该页面的权限。"
      />
    );
  }

  return children ? <>{children}</> : <Outlet />;
};

interface PermissionRouteProps {
  permission: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PermissionRoute: React.FC<PermissionRouteProps> = ({
  permission,
  children,
  fallback = null,
}) => {
  const { hasPermission } = usePermission();

  if (!hasPermission(permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

interface RoleRouteProps {
  roles: ('admin' | 'data_admin' | 'analyst' | 'business_user')[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const RoleRoute: React.FC<RoleRouteProps> = ({
  roles,
  children,
  fallback = null,
}) => {
  const { hasRole } = usePermission();

  if (!roles.some(role => hasRole(role))) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { hasRole } = usePermission();

  if (!hasRole('admin')) {
    return (
      <PageErrorFallback
        title="管理员专属"
        message="该页面仅限管理员访问。"
      />
    );
  }

  return <>{children}</>;
};

export const GuestRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export const AuthGuard: React.FC<{
  children: React.ReactNode;
  permission?: string;
  permissions?: string[];
  requireAll?: boolean;
}> = ({ children, permission, permissions, requireAll }) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermission();

  if (permission && !hasPermission(permission)) {
    return null;
  }

  if (permissions) {
    if (requireAll && !hasAllPermissions(permissions)) {
      return null;
    }
    if (!requireAll && !hasAnyPermission(permissions)) {
      return null;
    }
  }

  return <>{children}</>;
};

export const RequireAuth: React.FC<{
  children: React.ReactNode;
  redirectTo?: string;
}> = ({ children, redirectTo = '/login' }) => {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
};

export const PermissionButton: React.FC<{
  permission: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  className?: string;
}> = ({ permission, children, fallback = null, className }) => {
  const { hasPermission } = usePermission();

  if (!hasPermission(permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
