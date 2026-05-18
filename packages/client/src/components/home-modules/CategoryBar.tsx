import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';

import type { CategoryBarConfig } from './types';
import { getLinkUrl } from './types';

interface Props {
  config: CategoryBarConfig;
}

const CategoryBar: React.FC<Props> = ({ config }) => {
  const { items } = config;

  if (!items.length) return null;

  return (
    <section className="max-w-[1280px] mx-auto px-[32px]">
      <div className="flex items-center border-y border-outline-variant divide-x divide-outline-variant overflow-x-auto hide-scrollbar">
        {items.map((item) => {
          const url = getLinkUrl(item.link);
          const content = (
            <>
              <Icon
                name={item.icon || 'category'}
                size={32}
                className="text-secondary group-hover:text-primary transition-colors"
              />
              <span className="font-label-sm text-label-sm text-primary">{item.label}</span>
            </>
          );

          if (url) {
            return (
              <Link
                key={item.id}
                to={url}
                className="flex-1 min-w-[120px] py-4 flex flex-col items-center justify-center gap-2 hover:bg-surface-bright transition-colors cursor-pointer group"
              >
                {content}
              </Link>
            );
          }

          return (
            <div
              key={item.id}
              className="flex-1 min-w-[120px] py-4 flex flex-col items-center justify-center gap-2 hover:bg-surface-bright transition-colors cursor-pointer group"
            >
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default CategoryBar;
