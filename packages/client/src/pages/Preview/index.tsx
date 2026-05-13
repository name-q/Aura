import React, { useEffect, useState } from 'react';

interface PreviewSpec {
  name: string;
  values: string[];
}

interface PreviewSku {
  specs: Record<string, string>;
  price: number | null;
  stock: number;
  image?: string;
  status: boolean;
}

interface PreviewData {
  name: string;
  description: string;
  images: string[];
  specs: PreviewSpec[];
  skus: PreviewSku[];
  detail: string;
}

/**
 * Product preview page for embedding in admin iframe.
 * Receives product data via postMessage from parent window.
 * No header/footer - pure product display in mobile style.
 */
const PreviewPage: React.FC = () => {
  const [data, setData] = useState<PreviewData | null>(null);
  const [currentImage, setCurrentImage] = useState(0);
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({});

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PRODUCT_PREVIEW_UPDATE') {
        setData(event.data.payload as PreviewData);
      }
    };

    window.addEventListener('message', handleMessage);

    // Notify parent that preview is ready
    window.parent.postMessage({ type: 'PREVIEW_READY' }, '*');

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  if (!data) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <div className="text-center text-on-surface-variant">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs">等待预览数据...</p>
        </div>
      </div>
    );
  }

  const matchedSku = data.skus.find((sku) =>
    Object.entries(selectedSpecs).every(([k, v]) => sku.specs[k] === v),
  );
  const displayPrice = matchedSku?.price ?? data.skus[0]?.price ?? null;
  const validImages = data.images.filter(Boolean);

  return (
    <div className="min-h-screen bg-white font-sans text-sm text-on-surface overflow-y-auto">
      {/* Image Carousel */}
      {validImages.length > 0 && (
        <div className="relative w-full aspect-square bg-surface-container-lowest overflow-hidden">
          <img
            src={validImages[currentImage]}
            alt=""
            className="w-full h-full object-cover"
          />
          {validImages.length > 1 && (
            <>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {validImages.map((_, idx) => (
                  <button
                    key={idx}
                    className={`w-1.5 h-1.5 rounded-full transition-all ${
                      idx === currentImage ? 'bg-primary w-4' : 'bg-white/60'
                    }`}
                    onClick={() => setCurrentImage(idx)}
                  />
                ))}
              </div>
              <span className="absolute bottom-3 right-3 bg-black/40 text-white text-[10px] px-1.5 py-0.5 rounded">
                {currentImage + 1}/{validImages.length}
              </span>
            </>
          )}
        </div>
      )}

      {/* Product Info */}
      <div className="px-4 py-3">
        {displayPrice !== null && (
          <div className="flex items-baseline gap-1 mb-2">
            <span className="text-xs text-error">¥</span>
            <span className="text-2xl font-bold text-error">{displayPrice}</span>
          </div>
        )}
        <h1 className="text-base font-semibold text-on-surface leading-tight mb-1">
          {data.name || '商品名称'}
        </h1>
        <p className="text-xs text-on-surface-variant leading-relaxed">
          {data.description || '商品描述'}
        </p>
      </div>

      {/* Spec Selection */}
      {data.specs.length > 0 && (
        <div className="px-4 py-3 border-t border-outline-variant/30">
          <div className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2">
            规格选择
          </div>
          {data.specs.map((dim) => (
            <div key={dim.name} className="mb-3 last:mb-0">
              <span className="text-xs text-on-surface-variant mb-1.5 block">{dim.name}</span>
              <div className="flex flex-wrap gap-2">
                {dim.values.map((val) => (
                  <button
                    key={val}
                    className={`px-3 py-1.5 text-xs rounded border transition-all ${
                      selectedSpecs[dim.name] === val
                        ? 'border-primary bg-primary/5 text-primary font-medium'
                        : 'border-outline-variant text-on-surface hover:border-primary/50'
                    }`}
                    onClick={() => setSelectedSpecs((prev) => ({ ...prev, [dim.name]: val }))}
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
      {data.detail && (
        <div className="border-t border-outline-variant/30">
          <div className="px-4 py-2 bg-surface-container-lowest">
            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              图文详情
            </span>
          </div>
          <div
            className="px-4 py-3 prose prose-sm max-w-none [&_img]:w-full [&_img]:rounded [&_img]:my-2"
            dangerouslySetInnerHTML={{ __html: data.detail }}
          />
        </div>
      )}

      {/* Bottom Buy Bar */}
      <div className="sticky bottom-0 left-0 right-0 flex items-center justify-between px-4 py-3 bg-white border-t border-outline-variant/30 shadow-sm">
        <div className="text-base font-bold text-error">
          {displayPrice !== null ? `¥${displayPrice}` : '待定价'}
        </div>
        <button className="px-6 py-2 bg-primary text-on-primary text-xs font-semibold rounded">
          立即购买
        </button>
      </div>
    </div>
  );
};

export default PreviewPage;
