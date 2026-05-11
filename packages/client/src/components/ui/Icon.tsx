import React from 'react';

export interface IconProps {
  name: string;
  className?: string;
  filled?: boolean;
  size?: number;
  weight?: number;
}

export const Icon: React.FC<IconProps> = ({
  name,
  className = '',
  filled = false,
  size = 24,
  weight = 400,
}) => {
  const style: React.CSSProperties = {
    fontSize: size,
    lineHeight: 1,
    fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${size}`,
  };

  return (
    <span className={`material-symbols-outlined ${className}`} style={style}>
      {name}
    </span>
  );
};
