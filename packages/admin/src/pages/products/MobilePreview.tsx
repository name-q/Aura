import React, { useEffect, useRef, useCallback } from 'react';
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

// Client preview URL (same host, different port in dev)
const CLIENT_BASE = import.meta.env.VITE_CLIENT_URL || (import.meta.env.DEV ? 'http://localhost:5678' : '');
const PREVIEW_URL = CLIENT_BASE + '/preview/product';

const MobilePreview: React.FC<MobilePreviewProps> = ({
  name,
  description,
  images,
  skuData,
  detail,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);

  const sendPreviewData = useCallback(() => {
    if (!iframeRef.current?.contentWindow || !readyRef.current) return;

    const validImages = images
      .filter((f) => f.status === 'done' && (f.url || f.thumbUrl))
      .map((f) => f.url || f.thumbUrl || '');

    const payload = {
      name,
      description,
      images: validImages,
      specs: skuData.specs,
      skus: skuData.skus.map((sku) => ({
        specs: sku.specs,
        price: sku.price,
        stock: sku.stock,
        image: sku.image,
        status: sku.status,
      })),
      detail,
    };

    iframeRef.current.contentWindow.postMessage(
      { type: 'PRODUCT_PREVIEW_UPDATE', payload },
      '*',
    );
  }, [name, description, images, skuData, detail]);

  // Listen for iframe ready signal
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PREVIEW_READY') {
        readyRef.current = true;
        sendPreviewData();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [sendPreviewData]);

  // Send data whenever props change
  useEffect(() => {
    sendPreviewData();
  }, [sendPreviewData]);

  return (
    <div className="mobile-preview">
      <div className="preview-label">
        <span className="preview-line" />
        <span className="preview-text">终端呈现预览</span>
        <span className="preview-line" />
      </div>

      <div className="phone-frame">
        <div className="phone-notch" />
        <iframe
          ref={iframeRef}
          src={PREVIEW_URL}
          className="phone-iframe"
          title="商品预览"
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
    </div>
  );
};

export default MobilePreview;
