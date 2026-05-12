import React from 'react';

export interface TimelineItem {
  title: string;
  description?: string;
  time?: string;
  icon?: React.ReactNode;
  color?: 'primary' | 'success' | 'warning' | 'error' | 'default';
}

export interface TimelineProps {
  items: TimelineItem[];
  className?: string;
}

const colorMap: Record<string, string> = {
  primary: 'bg-primary',
  success: 'bg-green-500',
  warning: 'bg-yellow-500',
  error: 'bg-red-500',
  default: 'bg-outline-variant',
};

export const Timeline: React.FC<TimelineProps> = ({ items, className = '' }) => {
  if (items.length === 0) return null;

  return (
    <div className={`relative ${className}`}>
      {items.map((item, index) => (
        <div key={index} className="relative flex gap-4 pb-6 last:pb-0">
          {/* Vertical line */}
          {index < items.length - 1 && (
            <div className="absolute left-[9px] top-5 bottom-0 w-px bg-outline-variant/50" />
          )}
          {/* Dot */}
          <div className="relative flex-shrink-0 mt-1">
            {item.icon ? (
              <div className="w-5 h-5 flex items-center justify-center">{item.icon}</div>
            ) : (
              <div
                className={`w-[10px] h-[10px] rounded-full mt-[5px] ${colorMap[item.color || 'default']}`}
              />
            )}
          </div>
          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className="font-label-sm text-label-sm text-primary leading-5">{item.title}</p>
              {item.time && (
                <span className="font-caption text-caption text-on-surface-variant whitespace-nowrap flex-shrink-0">
                  {item.time}
                </span>
              )}
            </div>
            {item.description && (
              <p className="font-caption text-caption text-on-surface-variant mt-1">
                {item.description}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
