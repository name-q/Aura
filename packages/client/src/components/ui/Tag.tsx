import React from 'react';

export interface TagProps {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
  className?: string;
}

const variantClasses: Record<string, string> = {
  default: 'bg-surface-container-lowest text-on-surface-variant',
  primary: 'bg-primary-fixed text-on-primary-fixed',
  success: 'bg-green-50 text-green-700',
  warning: 'bg-yellow-50 text-yellow-700',
  error: 'bg-error-container text-on-error-container',
};

export const Tag: React.FC<TagProps> = ({ children, variant = 'default', className = '' }) => {
  return (
    <span
      className={`font-caption text-caption px-2 py-1 inline-block w-max rounded ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
