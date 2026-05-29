import React from 'react';

export interface TabItem {
  key: string;
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ items, activeKey, onChange, className = '' }) => {
  return (
    <div className={`flex overflow-x-auto hide-scrollbar border-b border-surface-container ${className}`}>
      {items.map((item) => (
        <button
          key={item.key}
          onClick={() => onChange(item.key)}
          className={`px-4 py-3 font-label-sm text-label-sm transition-colors relative whitespace-nowrap flex-shrink-0 ${
            activeKey === item.key
              ? 'text-primary font-bold border-b-2 border-primary'
              : 'text-on-surface-variant hover:text-primary'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
};
