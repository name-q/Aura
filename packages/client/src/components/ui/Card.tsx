import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  padding = true,
  hover = false,
}) => {
  return (
    <div
      className={`bg-surface rounded-lg border border-outline-variant/30 ${
        padding ? 'p-6' : ''
      } ${hover ? 'hover:bg-surface-container-low transition-colors cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
