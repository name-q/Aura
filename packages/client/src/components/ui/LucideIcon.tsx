import React from 'react';
import * as LucideIcons from 'lucide-react';

interface LucideIconProps {
  name: string;
  size?: number;
  className?: string;
}

/**
 * 渲染 lucide-react 图标
 * 如果图标名称无效则返回 null
 */
export const LucideIcon: React.FC<LucideIconProps> = ({ name, size = 24, className = '' }) => {
  const IconComponent = (LucideIcons as any)[name];
  if (!IconComponent) return null;
  return <IconComponent size={size} className={className} />;
};

export default LucideIcon;
