import React from 'react';
import { Link } from 'react-router-dom';
import type { HeroBannerTextConfig } from './types';
import { getLinkUrl } from './types';
import { getImageUrl } from '../../utils/image';

interface Props {
  config: HeroBannerTextConfig;
}

const HeroBannerText: React.FC<Props> = ({ config }) => {
  const { heading, description, primaryBtnText, primaryBtnLink, secondaryBtnText, secondaryBtnLink, image } = config;

  const primaryUrl = getLinkUrl(primaryBtnLink);
  const secondaryUrl = getLinkUrl(secondaryBtnLink);

  return (
    <section className="max-w-[1280px] mx-auto px-[32px] py-[64px]">
      <div className="flex flex-col md:flex-row items-center gap-[24px] bg-surface-bright rounded-xl overflow-hidden">
        {/* 左侧文字 */}
        <div className="flex-1 p-[32px] md:p-[64px] space-y-[16px]">
          {heading && (
            <h1 className="font-h1 text-h1 text-primary">{heading}</h1>
          )}
          {description && (
            <p className="font-body-lg text-body-lg text-secondary max-w-lg">{description}</p>
          )}
          <div className="pt-[8px] flex gap-[8px]">
            {primaryBtnText && (
              primaryUrl ? (
                <Link
                  to={primaryUrl}
                  className="bg-primary text-on-primary font-label-sm text-label-sm px-6 py-3 rounded-lg hover:bg-tertiary-container transition-colors"
                >
                  {primaryBtnText}
                </Link>
              ) : (
                <button className="bg-primary text-on-primary font-label-sm text-label-sm px-6 py-3 rounded-lg hover:bg-tertiary-container transition-colors">
                  {primaryBtnText}
                </button>
              )
            )}
            {secondaryBtnText && (
              secondaryUrl ? (
                <Link
                  to={secondaryUrl}
                  className="border border-outline-variant text-primary font-label-sm text-label-sm px-6 py-3 rounded-lg hover:bg-surface-container-lowest transition-colors"
                >
                  {secondaryBtnText}
                </Link>
              ) : (
                <button className="border border-outline-variant text-primary font-label-sm text-label-sm px-6 py-3 rounded-lg hover:bg-surface-container-lowest transition-colors">
                  {secondaryBtnText}
                </button>
              )
            )}
          </div>
        </div>

        {/* 右侧图片 */}
        <div className="flex-1 w-full h-[400px] md:h-[500px] bg-surface relative">
          {image ? (
            <img
              src={getImageUrl(image)}
              alt={heading || ''}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full bg-surface-container" />
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroBannerText;
