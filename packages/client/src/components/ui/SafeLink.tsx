import React from 'react';
import { Link } from 'react-router-dom';

interface Props {
  to?: string;
  className?: string;
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
}

/**
 * 安全链接组件：链接无效时不跳转
 */
const SafeLink: React.FC<Props> = ({ to, className = '', children, onClick }) => {
  if (!to || to === '#' || to === '') {
    return (
      <span className={className} style={{ cursor: 'default' }}>
        {children}
      </span>
    );
  }

  return (
    <Link to={to} className={className} onClick={onClick}>
      {children}
    </Link>
  );
};

export default SafeLink;
