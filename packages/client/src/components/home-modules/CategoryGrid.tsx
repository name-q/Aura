import React from 'react';
import { Link } from 'react-router-dom';
import type { CategoryGridConfig } from './types';
import { getLinkUrl } from './types';

interface Props {
  config: CategoryGridConfig;
}

// 圆角映射

function getRadiusStyle(radius?: string): string {
  switch (radius) {
    case 'none': return '0';
    case 'small': return '4px';
    case 'medium': return '8px';
    case 'large': return '16px';
    case 'full': return '50%';
    default: return '8px';
  }
}

const CategoryGrid: React.FC<Props> = ({ config }) => {
  const { sectionTitle, items } = config;

  if (!items.length) return null;

  // Split items by size
  const largeItem = items.find((i) => i.size === 'large');
  const mediumItems = items.filter((i) => i.size === 'medium');
  const smallItems = items.filter((i) => i.size === 'small');

  const renderCard = (item: typeof items[0], className: string, content: React.ReactNode) => {
    const url = getLinkUrl(item.link);
    const radiusStyle = getRadiusStyle((item as any).imageRadius);
    const inner = (
      <div
        className={`${className} bg-surface relative overflow-hidden group cursor-pointer border border-outline-variant/30`}
        style={{ borderRadius: radiusStyle }}
      >
        {content}
      </div>
    );
    return url ? <Link key={item.id} to={url} className="contents">{inner}</Link> : <div key={item.id}>{inner}</div>;
  };

  return (
    <section>
      <h2 className="font-h2 text-h2 text-primary mb-stack-sm">{sectionTitle}</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[240px]">
        {/* Large item - spans 2 cols and 2 rows */}
        {largeItem && renderCard(
          largeItem,
          'md:col-span-2 md:row-span-2',
          <>
            {largeItem.image && (
              <img
                src={largeItem.image}
                alt={largeItem.title}
                className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-90 transition-transform duration-700 group-hover:scale-105"
                style={{ borderRadius: getRadiusStyle((largeItem as any).imageRadius) }}
              />
            )}
            {!largeItem.image && (
              <div className="absolute inset-0 bg-gradient-to-br from-surface-container-low to-surface-container" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-surface/80 to-transparent flex flex-col justify-end p-8">
              <span className="font-caption text-caption bg-surface-container-lowest px-2 py-1 inline-block w-max mb-2">核心设备</span>
              <h3 className="font-h3 text-h3 text-primary mb-1">{largeItem.title}</h3>
              {largeItem.subtitle && (
                <p className="font-body-md text-body-md text-on-surface-variant">{largeItem.subtitle}</p>
              )}
            </div>
          </>
        )}

        {/* Medium items */}
        {mediumItems.map((item) => renderCard(
          item,
          'flex flex-col items-center justify-center p-6',
          <>
            {item.image ? (
              <img
                src={item.image}
                alt={item.title}
                className="w-32 h-32 object-contain mix-blend-multiply mb-4 transition-transform duration-500 group-hover:-translate-y-2"
                style={{ borderRadius: getRadiusStyle((item as any).imageRadius) }}
              />
            ) : (
              <div className="w-32 h-32 rounded-lg bg-surface-container-low mb-4" />
            )}
            <h4 className="font-label-sm text-label-sm text-primary text-center">{item.title}</h4>
            {item.subtitle && (
              <p className="font-caption text-caption text-on-surface-variant text-center">{item.subtitle}</p>
            )}
            {item.price && (
              <span className="font-label-sm text-label-sm text-primary mt-1">{item.price}</span>
            )}
          </>
        ))}

        {/* Small items */}
        {smallItems.map((item) => renderCard(
          item,
          'flex flex-col items-center justify-center p-6',
          <>
            {item.image ? (
              <img
                src={item.image}
                alt={item.title}
                className="w-32 h-32 object-contain mix-blend-multiply mb-4 transition-transform duration-500 group-hover:-translate-y-2"
                style={{ borderRadius: getRadiusStyle((item as any).imageRadius) }}
              />
            ) : (
              <div className="w-20 h-20 rounded-lg bg-surface-container-low mb-4" />
            )}
            <h4 className="font-label-sm text-label-sm text-primary text-center">{item.title}</h4>
            {item.subtitle && (
              <p className="font-caption text-caption text-on-surface-variant text-center">{item.subtitle}</p>
            )}
            {item.price && (
              <span className="font-label-sm text-label-sm text-primary mt-1">{item.price}</span>
            )}
          </>
        ))}
      </div>
    </section>
  );
};

export default CategoryGrid;
