import React from 'react';

interface BadgeProps {
  status?: 'success' | 'warning' | 'error' | 'info' | 'default';
  children: React.ReactNode;
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  status = 'default',
  children,
  size = 'md',
  className = '',
}) => {
  const statusStyles = {
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    error: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800',
    default: 'bg-gray-100 text-gray-800',
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${statusStyles[status]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
};
