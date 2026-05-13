import React from 'react';
import { Link } from 'react-router-dom';
import type { Category } from '../../types';

interface CategoryGroupProps {
  category: Category;
}

/**
 * 二级分类分组卡片组件
 * 展示二级分类标题 + 其下三级分类链接
 */
const CategoryGroup: React.FC<CategoryGroupProps> = ({ category }) => {
  return (
    <div className="mb-8">
      <h3 className="text-lg font-semibold text-primary mb-3 pb-2 border-b border-surface-variant">
        {category.name}
      </h3>
      {category.children && category.children.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {category.children.map((child) => (
            <Link
              key={child.id}
              to={`/search?categoryId=${child.id}`}
              className="px-4 py-2 text-sm text-on-surface-variant bg-surface-container-low rounded hover:bg-surface-container hover:text-primary transition-colors"
            >
              {child.name}
            </Link>
          ))}
        </div>
      ) : (
        <Link
          to={`/search?categoryId=${category.id}`}
          className="px-4 py-2 text-sm text-on-surface-variant bg-surface-container-low rounded hover:bg-surface-container hover:text-primary transition-colors inline-block"
        >
          查看全部
        </Link>
      )}
    </div>
  );
};

export default CategoryGroup;
