import React from 'react';
import { Link } from 'react-router-dom';
import type { Category } from '../../types';
import { getImageUrl } from '../../utils/image';

interface CategoryGroupProps {
  category: Category;
}

/**
 * 二级分类分组卡片组件
 * 展示二级分类标题 + 其下三级分类链接
 * 子分类有图片时显示图片卡片样式
 */
const CategoryGroup: React.FC<CategoryGroupProps> = ({ category }) => {
  const hasImageChildren = category.children?.some((c) => c.image);

  return (
    <div className="mb-8">
      <h3 className="text-lg font-semibold text-primary mb-3 pb-2 border-b border-surface-variant">
        {category.name}
      </h3>
      {category.children && category.children.length > 0 ? (
        hasImageChildren ? (
          // 图片卡片网格布局
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
            {category.children.map((child) => (
              <Link
                key={child.id}
                to={`/search?categoryId=${child.id}`}
                className="flex flex-col items-center gap-2 p-3 rounded-lg bg-surface-container-low hover:bg-surface-container hover:shadow-sm transition-all group"
              >
                {child.image ? (
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-surface-container flex-shrink-0">
                    <img
                      src={getImageUrl(child.image, { width: 400 })}
                      alt={child.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-surface-container flex items-center justify-center flex-shrink-0">
                    <span className="text-on-surface-variant text-lg">
                      {child.name.charAt(0)}
                    </span>
                  </div>
                )}
                <span className="text-xs text-on-surface-variant text-center leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                  {child.name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          // 纯文字标签布局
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
        )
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
