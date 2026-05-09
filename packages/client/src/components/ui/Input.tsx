import React, { forwardRef } from 'react';
import { Icon } from './Icon';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  icon?: string;
  suffix?: React.ReactNode;
  inputSize?: 'sm' | 'md' | 'lg';
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, suffix, inputSize = 'md', className = '', ...props }, ref) => {
    const sizeClasses = {
      sm: 'h-9 text-caption',
      md: 'h-12 text-body-md',
      lg: 'h-14 text-body-lg',
    };

    return (
      <div className={`flex flex-col gap-1.5 ${className}`}>
        {label && (
          <label className="font-label-sm text-label-sm text-on-surface">{label}</label>
        )}
        <div className="relative">
          {icon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
              <Icon name={icon} size={20} />
            </span>
          )}
          <input
            ref={ref}
            className={`w-full ${sizeClasses[inputSize]} ${icon ? 'pl-10' : 'pl-4'} ${
              suffix ? 'pr-10' : 'pr-4'
            } border ${
              error ? 'border-error' : 'border-outline-variant'
            } rounded-lg bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all`}
            {...props}
          />
          {suffix && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2">{suffix}</span>
          )}
        </div>
        {error && <span className="text-caption text-error">{error}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
