import React from 'react';

export interface BadgeProps {
  count?: number;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ count, children, className = '' }) => {
  return (
    <span className={`relative inline-flex ${className}`}>
      {children}
      {count !== undefined && count > 0 && (
        <span className="absolute -top-1 -right-1 bg-error text-on-error text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full px-1">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </span>
  );
};
