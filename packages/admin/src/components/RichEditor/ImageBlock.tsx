import React, { useState, useRef, useCallback } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import ReactCrop, { type Crop } from 'react-image-crop';
import { Modal } from 'antd';
import {
  Crop as CropIcon,
  RotateCw,
  RotateCcw,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Maximize2,
} from 'lucide-react';
import 'react-image-crop/dist/ReactCrop.css';

type Alignment = 'left' | 'center' | 'right' | 'full';

export const ImageBlockView: React.FC<NodeViewProps> = ({ node, updateAttributes, selected }) => {
  const { src, alt, width, alignment = 'center', rotation = 0 } = node.attrs;
  const [isResizing, setIsResizing] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [crop, setCrop] = useState<Crop>();
  const containerRef = useRef<HTMLDivElement>(null);
  const cropImgRef = useRef<HTMLImageElement>(null);
  const startPos = useRef({ x: 0, y: 0, width: 0 });

  const alignmentStyle: React.CSSProperties = {
    left: { marginRight: 'auto' },
    center: { margin: '0 auto' },
    right: { marginLeft: 'auto' },
    full: { width: '100%' },
  }[alignment as Alignment] || { margin: '0 auto' };

  const handleResizeStart = useCallback((e: React.MouseEvent, direction: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    // Use getBoundingClientRect for accurate width (works even after rotation)
    const currentWidth = containerRef.current?.getBoundingClientRect().width || width || 400;
    startPos.current = { x: e.clientX, y: e.clientY, width: currentWidth };

    const handleMouseMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startPos.current.x;
      const isLeftHandle = direction.includes('w');
      // Left handle: drag left (negative dx) = expand, drag right (positive dx) = shrink
      // Right handle: drag right (positive dx) = expand, drag left (negative dx) = shrink
      const effectiveDx = isLeftHandle ? -dx : dx;
      const newWidth = Math.max(100, Math.round(startPos.current.width + effectiveDx));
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

  // Fix: rotation accumulates without % 360, so CSS transition animates correctly
  const handleRotateRight = useCallback(() => {
    updateAttributes({ rotation: (rotation || 0) + 90 });
  }, [rotation, updateAttributes]);

  const handleRotateLeft = useCallback(() => {
    updateAttributes({ rotation: (rotation || 0) - 90 });
  }, [rotation, updateAttributes]);

  const handleAlignment = useCallback((align: Alignment) => {
    updateAttributes({ alignment: align });
  }, [updateAttributes]);

  const handleCropConfirm = useCallback(async () => {
    if (!crop || !cropImgRef.current) return;
    // Use the modal's image ref for accurate dimensions
    const image = cropImgRef.current;
    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    // Canvas size = cropped region in natural pixels
    const cropWidth = crop.width * scaleX;
    const cropHeight = crop.height * scaleY;
    canvas.width = cropWidth;
    canvas.height = cropHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight,
    );

    const croppedUrl = canvas.toDataURL('image/png');
    // Don't force width - let the cropped image display at natural size
    // but cap it at the current container width
    const displayWidth = Math.min(Math.round(cropWidth), containerRef.current?.getBoundingClientRect().width || 800);
    updateAttributes({ src: croppedUrl, width: displayWidth });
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
          src={src}
          alt={alt || ''}
          style={{
            width: '100%',
            transform: rotation ? `rotate(${rotation}deg)` : undefined,
            transition: isResizing ? 'none' : 'transform 0.3s ease',
          }}
          draggable={false}
        />

        {selected && (
          <>
            {/* Resize handles */}
            {(['nw', 'ne', 'sw', 'se', 'e', 'w'] as const).map((dir) => (
              <div
                key={dir}
                className={`resize-handle resize-handle-${dir}`}
                onMouseDown={(e) => handleResizeStart(e, dir)}
              />
            ))}

            {/* Image toolbar */}
            <div className="image-toolbar">
              <button onClick={() => setCropModalOpen(true)} title="裁剪">
                <CropIcon size={15} />
              </button>
              <button onClick={handleRotateLeft} title="左旋转90°">
                <RotateCcw size={15} />
              </button>
              <button onClick={handleRotateRight} title="右旋转90°">
                <RotateCw size={15} />
              </button>
              <span className="toolbar-divider" />
              <button
                onClick={() => handleAlignment('left')}
                title="左对齐"
                className={alignment === 'left' ? 'active' : ''}
              >
                <AlignLeft size={15} />
              </button>
              <button
                onClick={() => handleAlignment('center')}
                title="居中"
                className={alignment === 'center' ? 'active' : ''}
              >
                <AlignCenter size={15} />
              </button>
              <button
                onClick={() => handleAlignment('right')}
                title="右对齐"
                className={alignment === 'right' ? 'active' : ''}
              >
                <AlignRight size={15} />
              </button>
              <button
                onClick={() => handleAlignment('full')}
                title="全宽"
                className={alignment === 'full' ? 'active' : ''}
              >
                <Maximize2 size={15} />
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
            <img
              ref={cropImgRef}
              src={src}
              alt="crop"
              style={{ maxWidth: '100%', display: 'block' }}
            />
          </ReactCrop>
        )}
      </Modal>
    </NodeViewWrapper>
  );
};
