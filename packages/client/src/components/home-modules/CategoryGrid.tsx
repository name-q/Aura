import React from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../../utils/image';
import type { CategoryGridConfig } from './types';
import { getLinkUrl } from './types';

interface Props {
  config: CategoryGridConfig;
}

const CategoryGrid: React.FC<Props> = ({ config }) => {
  const { sectionTitle, items } = config;

  if (!items.length) return null;

  // Fixed layout: first item is large, rest are small
  const largeItem = items[0];
  const smallItems = items.slice(1, 3);

  const renderLargeCard = (item: (typeof items)[0]) => (
    <div className="h-full bg-surface rounded-lg relative overflow-hidden group cursor-pointer border border-outline-variant/30">
      {item.image ? (
        <img
          src={getImageUrl(item.image, { width: 800 })}
          alt={item.title}
          className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-90 transition-transform duration-700 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-gray-200 to-gray-300" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-surface/80 to-transparent flex flex-col justify-end p-6 md:p-8">
        {item.tag && (
          <span className="font-caption text-caption bg-surface-container-lowest px-2 py-1 inline-block w-max mb-2 rounded-sm">
            {item.tag}
          </span>
        )}
        <h3 className="font-h3 text-h3 text-primary mb-1">{item.title}</h3>
        {item.subtitle && (
          <p className="font-body-md text-body-md text-on-surface-variant">
            {item.subtitle}
          </p>
        )}
      </div>
    </div>
  );

  const renderSmallCard = (item: (typeof items)[0]) => (
    <div className="bg-surface rounded-lg relative overflow-hidden group cursor-pointer border border-outline-variant/30 flex flex-col items-center justify-center p-6 h-full">
      {item.image ? (
        <img
          src={getImageUrl(item.image, { width: 400 })}
          alt={item.title}
          className="w-24 h-24 md:w-32 md:h-32 object-contain mix-blend-multiply mb-4 transition-transform duration-500 group-hover:-translate-y-2"
        />
      ) : (
        <div className="w-24 h-24 md:w-32 md:h-32 bg-surface-container-low rounded mb-4" />
      )}
      <h4 className="font-label-sm text-label-sm text-primary text-center">{item.title}</h4>
      {item.subtitle && (
        <p className="font-caption text-caption text-on-surface-variant text-center mt-1">
          {item.subtitle}
        </p>
      )}
    </div>
  );

  const renderCard = (item: (typeof items)[0], className?: string) => {
    const url = getLinkUrl(item.link);
    const card = item.size === 'large' ? renderLargeCard(item) : renderSmallCard(item);

    return url ? (
      <Link key={item.id} to={url} className={`block ${className || ''}`}>
        {card}
      </Link>
    ) : (
      <div key={item.id} className={className}>
        {card}
      </div>
    );
  };

  return (
    <section>
      <h2 className="font-h2 text-h2 text-primary mb-4 md:mb-[16px]">{sectionTitle}</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 auto-rows-[200px] md:auto-rows-[240px]">
        {/* Large item - spans 2 cols and 2 rows on desktop */}
        {largeItem && renderCard(largeItem, 'md:col-span-2 md:row-span-2')}

        {/* Small items - 右侧小卡片 */}
        {smallItems.map((item) => renderCard(item))}
      </div>
    </section>
  );
};

export default CategoryGrid;
