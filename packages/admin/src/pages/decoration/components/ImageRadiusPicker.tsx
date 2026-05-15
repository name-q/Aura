import React from 'react';
import { Select } from 'antd';
import type { ImageRadius } from '../types';

const RADIUS_OPTIONS = [
  { value: 'none', label: '直角' },
  { value: 'small', label: '小圆角 (4px)' },
  { value: 'medium', label: '中圆角 (8px)' },
  { value: 'large', label: '大圆角 (16px)' },
  { value: 'full', label: '圆形' },
];

export const RADIUS_VALUE_MAP: Record<ImageRadius, string> = {
  none: '0',
  small: '4px',
  medium: '8px',
  large: '16px',
  full: '50%',
};

interface ImageRadiusPickerProps {
  value?: ImageRadius;
  onChange?: (value: ImageRadius) => void;
}

const ImageRadiusPicker: React.FC<ImageRadiusPickerProps> = ({ value = 'medium', onChange }) => {
  return (
    <Select
      size="small"
      value={value}
      onChange={onChange}
      options={RADIUS_OPTIONS}
      style={{ width: '100%' }}
    />
  );
};

export default ImageRadiusPicker;
