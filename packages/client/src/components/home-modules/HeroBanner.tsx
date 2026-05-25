import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { getImageUrl } from '../../utils/image';
import type { HeroBannerConfig } from './types';
import { getLinkUrl } from './types';

interface Props {
  config: HeroBannerConfig;
}

const HeroBanner: React.FC<Props> = ({ config }) => {
  const [current, setCurrent] = useState(0);
  const { slides, autoPlay, interval } = config;

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prev = useCallback(() => {
    setCurrent((p) => (p - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (!autoPlay || slides.length <= 1) return;
    const timer = setInterval(next, interval * 1000);
    return () => clearInterval(timer);
  }, [autoPlay, interval, slides.length, next]);

  if (!slides.length) return null;

  const slide = slides[current];
  const linkUrl = getLinkUrl(slide.ctaLink);

  // Banner 大图使用 quality,q_90 不 resize
  const bgImage = slide.image ? getImageUrl(slide.image) : '';

  // Placeholder gradient when no image
  const bgStyle: React.CSSProperties = bgImage
    ? { backgroundImage: `url('${bgImage}')`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)' };

  return (
    <section className="relative w-full h-[500px] flex items-center mb-stack-md overflow-hidden" style={bgStyle}>
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-surface-container-lowest/90 to-transparent" />

      {/* Content */}
      <div className="max-w-[1280px] mx-auto px-6 w-full relative z-10">
        <div className="max-w-xl">
          {slide.title && (
            <h1 className="font-h1 text-h1 text-primary mb-4">{slide.title}</h1>
          )}
          {slide.subtitle && (
            <p className="font-body-lg text-body-lg text-on-surface-variant mb-8">{slide.subtitle}</p>
          )}
          {slide.ctaText && (
            linkUrl ? (
              <Link
                to={linkUrl}
                className="inline-block bg-primary text-on-primary font-label-sm text-label-sm py-3 px-8 rounded hover:opacity-90 transition-opacity"
              >
                {slide.ctaText}
              </Link>
            ) : (
              <button className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-8 rounded hover:opacity-90 transition-opacity">
                {slide.ctaText}
              </button>
            )
          )}
        </div>
      </div>

      {/* Navigation arrows */}
      {slides.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/80 flex items-center justify-center hover:bg-white transition-colors shadow-sm"
            aria-label="上一张"
          >
            <Icon name="chevron_left" size={20} />
          </button>
          <button
            onClick={next}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/80 flex items-center justify-center hover:bg-white transition-colors shadow-sm"
            aria-label="下一张"
          >
            <Icon name="chevron_right" size={20} />
          </button>
        </>
      )}

      {/* Indicators */}
      {slides.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === current ? 'w-8 bg-primary' : 'w-2 bg-primary/30'
              }`}
              onClick={() => setCurrent(i)}
              aria-label={`切换到第${i + 1}张`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default HeroBanner;
