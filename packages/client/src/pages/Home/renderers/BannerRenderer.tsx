import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../../../utils/image';

interface BannerItem {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  link: { type: string; value: string };
}

interface BannerConfig {
  autoPlay: boolean;
  interval: number;
  items: BannerItem[];
}

interface Props {
  config: BannerConfig;
}

function getLinkUrl(link: { type: string; value: string }): string | null {
  switch (link.type) {
    case 'product': return `/products/${link.value}`;
    case 'category': return `/search?categoryId=${link.value}`;
    case 'search': return `/search?keyword=${link.value}`;
    case 'hot': return '/search?sortBy=sales';
    case 'new': return '/search?sortBy=newest';
    case 'url': return link.value;
    default: return null;
  }
}

const BannerRenderer: React.FC<Props> = ({ config }) => {
  const [current, setCurrent] = useState(0);
  const { items, autoPlay, interval } = config;

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % items.length);
  }, [items.length]);

  useEffect(() => {
    if (!autoPlay || items.length <= 1) return;
    const timer = setInterval(next, interval * 1000);
    return () => clearInterval(timer);
  }, [autoPlay, interval, items.length, next]);

  if (!items.length) return null;

  const currentItem = items[current];
  const linkUrl = getLinkUrl(currentItem.link);

  const content = (
    <div className="relative w-full h-[320px] md:h-[420px] overflow-hidden">
      <img
        src={getImageUrl(currentItem.image)}
        alt={currentItem.title}
        className="w-full h-full object-cover transition-opacity duration-500"
      />
      {(currentItem.title || currentItem.subtitle) && (
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent flex items-center">
          <div className="px-8 md:px-16 max-w-xl">
            {currentItem.title && (
              <h2 className="text-white text-2xl md:text-4xl font-bold mb-2">{currentItem.title}</h2>
            )}
            {currentItem.subtitle && (
              <p className="text-white/80 text-sm md:text-base">{currentItem.subtitle}</p>
            )}
          </div>
        </div>
      )}
      {/* 指示器 */}
      {items.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === current ? 'w-6 bg-white' : 'w-1.5 bg-white/50'}`}
              onClick={() => setCurrent(i)}
            />
          ))}
        </div>
      )}
    </div>
  );

  if (linkUrl) {
    return <Link to={linkUrl} className="block">{content}</Link>;
  }
  return content;
};

export default BannerRenderer;
