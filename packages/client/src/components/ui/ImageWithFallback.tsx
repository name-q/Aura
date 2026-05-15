import React, { useState } from 'react';

interface Props {
  src?: string;
  alt?: string;
  className?: string;
  fallbackClassName?: string;
}

/**
 * 图片组件，加载失败时显示占位图
 */
const ImageWithFallback: React.FC<Props> = ({ src, alt = '', className = '', fallbackClassName = '' }) => {
  const [error, setError] = useState(false);

  if (!src || error) {
    return (
      <div className={`flex items-center justify-center bg-surface-container ${fallbackClassName || className}`}>
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="text-on-surface-variant opacity-40"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setError(true)}
      loading="lazy"
    />
  );
};

export default ImageWithFallback;
