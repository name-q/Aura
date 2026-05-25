import React from 'react';
import { Link } from 'react-router-dom';
import { LucideIcon } from '../../../components/ui/LucideIcon';
import { getImageUrl } from '../../../utils/image';

interface CategoryNavItem {
  id: string;
  name: string;
  icon: string;
  image: string;
  link: { type: string; value: string };
}

interface CategoryNavConfig {
  style: 'icon' | 'image';
  columns: number;
  items: CategoryNavItem[];
}

interface Props {
  config: CategoryNavConfig;
}

function getLinkUrl(link: { type: string; value: string }): string {
  switch (link.type) {
    case 'product': return `/products/${link.value}`;
    case 'category': return `/search?categoryId=${link.value}`;
    case 'search': return `/search?keyword=${link.value}`;
    case 'hot': return '/search?sortBy=sales';
    case 'new': return '/search?sortBy=newest';
    case 'url': return link.value;
    default: return '#';
  }
}

const CategoryNavRenderer: React.FC<Props> = ({ config }) => {
  const { items, style, columns } = config;

  if (!items.length) return null;

  const gridCols = {
    3: 'grid-cols-3',
    4: 'grid-cols-4',
    5: 'grid-cols-5',
  }[columns] || 'grid-cols-4';

  return (
    <section className="py-6 px-4 md:px-8">
      <div className={`grid ${gridCols} md:grid-cols-${Math.min(columns * 2, 10)} gap-4`}>
        {items.map((item) => (
          <Link
            key={item.id}
            to={getLinkUrl(item.link)}
            className="flex flex-col items-center gap-2 p-3 rounded-lg hover:bg-surface-container transition-colors group"
          >
            {style === 'image' && item.image ? (
              <img
                src={getImageUrl(item.image, { width: 400 })}
                alt={item.name}
                className="w-12 h-12 rounded-full object-cover group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center group-hover:bg-surface-container transition-colors">
                {item.icon ? (
                  <LucideIcon name={item.icon} size={24} />
                ) : (
                  <div className="w-6 h-6 rounded bg-surface-container" />
                )}
              </div>
            )}
            <span className="text-xs font-medium text-on-surface text-center leading-tight">
              {item.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default CategoryNavRenderer;
