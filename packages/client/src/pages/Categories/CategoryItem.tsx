import React from 'react';
import { LucideIcon } from '../../components/ui/LucideIcon';
import type { Category } from '../../types';

interface CategoryItemProps {
  category: Category;
  active: boolean;
  onClick: () => void;
}

/**
 * 一级分类列表项组件
 */
const CategoryItem: React.FC<CategoryItemProps> = ({ category, active, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 rounded transition-colors flex items-center gap-3 ${
        active
          ? 'bg-surface-container-high text-primary font-semibold'
          : 'text-on-surface-variant hover:bg-surface-container'
      }`}
      aria-current={active ? 'true' : undefined}
    >
      {category.icon && (
        <LucideIcon name={category.icon} size={18} className="flex-shrink-0" />
      )}
      <span className="truncate">{category.name}</span>
    </button>
  );
};

export default CategoryItem;
