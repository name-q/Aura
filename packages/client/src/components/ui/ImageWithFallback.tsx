import React, { useState } from 'react';
import { getImageUrl } from '../../utils/image';

interface Props {
  src?: string;
  alt?: string;
  className?: string;
  fallbackClassName?: string;
  /** OSS 缩放宽度（像素），列表缩略图场景使用 */
  ossWidth?: number;
}

/**
 * 图片组件，加载失败时显示占位图
 * 自动对 OSS 图片应用质量压缩（90%）和可选的 resize
 */
const ImageWithFallback: React.FC<Props> = ({ src, alt = '', className = '', fallbackClassName = '', ossWidth }) => {
  const [error, setError] = useState(false);

  const processedSrc = getImageUrl(src, ossWidth ? { width: ossWidth } : undefined);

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
      src={processedSrc}
      alt={alt}
      className={className}
      onError={() => setError(true)}
      loading="lazy"
    />
  );
};

export default ImageWithFallback;
