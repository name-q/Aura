import React, { useState, useRef, useCallback } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import ReactCrop, { type Crop } from 'react-image-crop';
import { Modal } from 'antd';
import 'react-image-crop/dist/ReactCrop.css';

type Alignment = 'left' | 'center' | 'right' | 'full';

export const ImageBlockView: React.FC<NodeViewProps> = ({ node, updateAttributes, selected }) => {
  const { src, alt, width, alignment = 'center', rotation = 0 } = node.attrs;
  const [isResizing, setIsResizing] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [crop, setCrop] = useState<Crop>();
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const startPos = useRef({ x: 0, y: 0, width: 0 });

  const alignmentStyle: React.CSSProperties = {
    left: { marginRight: 'auto' },
    center: { margin: '0 auto' },
    right: { marginLeft: 'auto' },
    full: { width: '100%' },
  }[alignment as Alignment] || { margin: '0 auto' };

  const handleResizeStart = useCallback((e: React.MouseEvent, _direction: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    const currentWidth = containerRef.current?.offsetWidth || width || 400;
    startPos.current = { x: e.clientX, y: e.clientY, width: currentWidth };

    const handleMouseMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startPos.current.x;
      const newWidth = Math.max(100, startPos.current.width + dx);
      updateAttributes({ width: newWidth });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [width, updateAttributes]);

  const handleRotate = useCallback(() => {
    updateAttributes({ rotation: ((rotation || 0) + 90) % 360 });
  }, [rotation, updateAttributes]);

  const handleAlignment = useCallback((align: Alignment) => {
    updateAttributes({ alignment: align });
  }, [updateAttributes]);

  const handleCropConfirm = useCallback(async () => {
    if (!crop || !imgRef.current) return;
    const image = imgRef.current;
    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    canvas.width = crop.width * scaleX;
    canvas.height = crop.height * scaleY;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0, 0,
      canvas.width,
      canvas.height,
    );
    const croppedUrl = canvas.toDataURL('image/png');
    updateAttributes({ src: croppedUrl });
    setCropModalOpen(false);
    setCrop(undefined);
  }, [crop, updateAttributes]);

  return (
    <NodeViewWrapper className="rich-editor-image-block" data-drag-handle>
      <div
        ref={containerRef}
        className={`rich-editor-image-wrapper ${selected ? 'selected' : ''}`}
        style={{
          ...alignmentStyle,
          width: alignment === 'full' ? '100%' : (width ? `${width}px` : 'auto'),
          maxWidth: '100%',
          position: 'relative',
          display: 'flex',
        }}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt || ''}
          style={{
            width: '100%',
            transform: rotation ? `rotate(${rotation}deg)` : undefined,
            transition: isResizing ? 'none' : 'transform 0.2s',
          }}
          draggable={false}
        />

        {selected && (
          <>
            {/* Resize handles */}
            {(['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'] as const).map((dir) => (
              <div
                key={dir}
                className={`resize-handle resize-handle-${dir}`}
                onMouseDown={(e) => handleResizeStart(e, dir)}
              />
            ))}

            {/* Image toolbar */}
            <div className="image-toolbar">
              <button onClick={() => setCropModalOpen(true)} title="裁剪">
                <span className="anticon">✂</span>
              </button>
              <button onClick={handleRotate} title="旋转">
                <span className="anticon">↻</span>
              </button>
              <span className="toolbar-divider" />
              <button onClick={() => handleAlignment('left')} title="左对齐" className={alignment === 'left' ? 'active' : ''}>
                <span className="anticon">⫷</span>
              </button>
              <button onClick={() => handleAlignment('center')} title="居中" className={alignment === 'center' ? 'active' : ''}>
                <span className="anticon">⫿</span>
              </button>
              <button onClick={() => handleAlignment('right')} title="右对齐" className={alignment === 'right' ? 'active' : ''}>
                <span className="anticon">⫸</span>
              </button>
              <button onClick={() => handleAlignment('full')} title="全宽" className={alignment === 'full' ? 'active' : ''}>
                <span className="anticon">⟷</span>
              </button>
            </div>
          </>
        )}
      </div>

      <Modal
        title="裁剪图片"
        open={cropModalOpen}
        onOk={handleCropConfirm}
        onCancel={() => { setCropModalOpen(false); setCrop(undefined); }}
        width={640}
        okText="确认裁剪"
        cancelText="取消"
      >
        {src && (
          <ReactCrop crop={crop} onChange={(c) => setCrop(c)}>
            <img src={src} alt="crop" style={{ maxWidth: '100%' }} />
          </ReactCrop>
        )}
      </Modal>
    </NodeViewWrapper>
  );
};
