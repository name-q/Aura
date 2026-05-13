import React, { useState } from 'react';
import type { UploadFile } from 'antd/es/upload';
import type { SkuRow, SpecDimension } from '@/components/SkuMatrix';
import './MobilePreview.less';

interface MobilePreviewProps {
  name: string;
  description: string;
  images: UploadFile[];
  skuData: { specs: SpecDimension[]; skus: SkuRow[] };
  detail: string;
}

const MobilePreview: React.FC<MobilePreviewProps> = ({
  name,
  description,
  images,
  skuData,
  detail,
}) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({});

  const validImages = images.filter((f) => f.status === 'done' && (f.url || f.thumbUrl));

  // Find matching SKU based on selected specs
  const matchedSku = skuData.skus.find((sku) =>
    Object.entries(selectedSpecs).every(([k, v]) => sku.specs[k] === v),
  );

  const displayPrice = matchedSku?.price ?? (skuData.skus[0]?.price || null);

  return (
    <div className="mobile-preview">
      <div className="preview-label">
        <span className="preview-line" />
        <span className="preview-text">终端呈现预览</span>
        <span className="preview-line" />
      </div>

      <div className="phone-frame">
        <div className="phone-notch" />
        <div className="phone-content">
          {/* Image Carousel */}
          {validImages.length > 0 && (
            <div className="preview-carousel">
              <img
                src={validImages[currentImageIndex]?.url || validImages[currentImageIndex]?.thumbUrl}
                alt=""
                className="carousel-image"
              />
              {validImages.length > 1 && (
                <div className="carousel-dots">
                  {validImages.map((_, idx) => (
                    <span
                      key={idx}
                      className={`dot ${idx === currentImageIndex ? 'active' : ''}`}
                      onClick={() => setCurrentImageIndex(idx)}
                    />
                  ))}
                </div>
              )}
              <span className="carousel-counter">
                {currentImageIndex + 1}/{validImages.length}
              </span>
            </div>
          )}

          {/* Product Info */}
          <div className="preview-product-info">
            {displayPrice !== null && (
              <div className="preview-price-row">
                <span className="price-current">¥{displayPrice}</span>
              </div>
            )}
            <h4 className="preview-name">{name || '商品名称'}</h4>
            <p className="preview-desc">{description || '商品描述将显示在这里'}</p>
          </div>

          {/* Spec Selection */}
          {skuData.specs.length > 0 && (
            <div className="preview-specs">
              <div className="specs-title">规格选择</div>
              {skuData.specs.map((dim) => (
                <div key={dim.name} className="spec-group">
                  <span className="spec-label">{dim.name}</span>
                  <div className="spec-options">
                    {dim.values.map((val) => (
                      <button
                        key={val}
                        className={`spec-option ${selectedSpecs[dim.name] === val ? 'selected' : ''}`}
                        onClick={() =>
                          setSelectedSpecs((prev) => ({ ...prev, [dim.name]: val }))
                        }
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Detail HTML */}
          {detail && (
            <div className="preview-detail-section">
              <div className="detail-divider">
                <span>图文详情</span>
              </div>
              <div
                className="preview-detail-html"
                dangerouslySetInnerHTML={{ __html: detail }}
              />
            </div>
          )}

          {/* Bottom Buy Bar */}
          <div className="preview-buy-bar">
            <div className="buy-bar-price">
              {displayPrice !== null ? `¥${displayPrice}` : '待定价'}
            </div>
            <button className="buy-bar-btn">立即购买</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MobilePreview;
