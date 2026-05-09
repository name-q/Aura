import React from 'react';
import { Icon } from './Icon';

export interface EmptyProps {
  icon?: string;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}

export const Empty: React.FC<EmptyProps> = ({
  icon = 'inbox',
  title = '暂无数据',
  description,
  children,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-16 ${className}`}>
      <Icon name={icon} size={48} className="text-on-surface-variant/40 mb-4" />
      <h4 className="font-label-sm text-label-sm text-on-surface mb-1">{title}</h4>
      {description && (
        <p className="font-caption text-caption text-on-surface-variant">{description}</p>
      )}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
};
