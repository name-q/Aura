import React from 'react';
import { Icon } from './Icon';

export interface StepItem {
  title: string;
  description?: string;
}

export interface StepsProps {
  items: StepItem[];
  current: number;
  className?: string;
}

export const Steps: React.FC<StepsProps> = ({ items, current, className = '' }) => {
  return (
    <div className={`flex items-center ${className}`}>
      {items.map((item, index) => (
        <React.Fragment key={index}>
          <div className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-caption font-bold ${
                index < current
                  ? 'bg-primary text-on-primary'
                  : index === current
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              {index < current ? <Icon name="check" size={16} /> : index + 1}
            </div>
            <span
              className={`font-label-sm text-label-sm ${
                index <= current ? 'text-primary' : 'text-on-surface-variant'
              }`}
            >
              {item.title}
            </span>
          </div>
          {index < items.length - 1 && (
            <div
              className={`flex-1 h-px mx-4 ${
                index < current ? 'bg-primary' : 'bg-surface-container'
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
