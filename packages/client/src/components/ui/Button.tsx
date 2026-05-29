import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'icon' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: React.ReactNode;
}

const baseClasses = 'inline-flex items-center justify-center leading-none';

const variantClasses: Record<string, string> = {
  primary:
    'bg-primary text-on-primary font-label-sm rounded-DEFAULT hover:bg-tertiary-container transition-colors',
  outline:
    'border border-outline text-primary font-label-sm rounded-DEFAULT hover:bg-surface-container-low transition-colors',
  icon: 'text-black hover:bg-gray-50 rounded-full transition-all duration-200 ease-in-out',
  ghost:
    'text-primary font-label-sm hover:bg-surface-container-low rounded-DEFAULT transition-colors',
};

const sizeClasses: Record<string, string> = {
  sm: 'py-2 px-4 text-caption',
  md: 'py-3 px-8 text-label-sm',
  lg: 'py-4 px-10 text-body-md',
};

const iconSizeClasses: Record<string, string> = {
  sm: 'p-1.5',
  md: 'p-2',
  lg: 'p-3',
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
  const sizeClass = variant === 'icon' ? iconSizeClasses[size] : sizeClasses[size];

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClass} ${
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
