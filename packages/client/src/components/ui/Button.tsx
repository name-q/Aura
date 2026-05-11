import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'icon' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<string, string> = {
  primary:
    'bg-primary text-on-primary font-label-sm text-label-sm py-3 px-8 rounded-DEFAULT hover:bg-tertiary-container transition-colors inline-flex items-center justify-center',
  outline:
    'border border-outline text-primary font-label-sm text-label-sm py-3 px-8 rounded-DEFAULT hover:bg-surface-container-low transition-colors inline-flex items-center justify-center',
  icon: 'text-black p-2 hover:bg-gray-50 rounded-full transition-all duration-200 ease-in-out flex items-center justify-center',
  ghost:
    'text-primary font-label-sm text-label-sm py-2 px-4 hover:bg-surface-container-low rounded-DEFAULT transition-colors inline-flex items-center justify-center',
};

const sizeClasses: Record<string, string> = {
  sm: 'py-2 px-4 text-caption',
  md: '',
  lg: 'py-4 px-10 text-body-md',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  disabled,
  children,
  ...props
}) => {
  return (
    <button
      className={`${variantClasses[variant]} ${size !== 'md' ? sizeClasses[size] : ''} ${
        disabled || loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="inline-flex items-center gap-2">
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          {children}
        </span>
      ) : (
        children
      )}
    </button>
  );
};
