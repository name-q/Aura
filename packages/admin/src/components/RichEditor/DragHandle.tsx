import React, { useState, useRef, useCallback } from 'react';
import { GripVertical, Copy, Scissors, Trash2 } from 'lucide-react';
import { Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import type { Editor } from '@tiptap/react';

interface DragHandleProps {
  editor: Editor;
  pos: number;
  visible: boolean;
  top: number;
  height: number;
  onHoverChange?: (hovering: boolean) => void;
}

const DragHandle: React.FC<DragHandleProps> = ({ editor, pos, visible, top, height, onHoverChange }) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const isHoveringRef = useRef(false);

  const handleMouseEnter = useCallback(() => {
    isHoveringRef.current = true;
    onHoverChange?.(true);
  }, [onHoverChange]);

  const handleMouseLeave = useCallback(() => {
    if (dropdownOpen) return;
    isHoveringRef.current = false;
    onHoverChange?.(false);
  }, [dropdownOpen, onHoverChange]);

  const handleDropdownChange = useCallback((open: boolean) => {
    setDropdownOpen(open);
    if (!open && !isHoveringRef.current) {
      onHoverChange?.(false);
    }
  }, [onHoverChange]);

  const menuItems: MenuProps['items'] = [
    {
      key: 'copy',
      icon: <Copy size={14} />,
      label: '复制',
      onClick: () => {
        const node = editor.state.doc.nodeAt(pos);
        if (node) {
          const from = pos;
          const to = pos + node.nodeSize;
          editor.chain().focus().setTextSelection({ from, to }).run();
          document.execCommand('copy');
        }
      },
    },
    {
      key: 'cut',
      icon: <Scissors size={14} />,
      label: '剪切',
      onClick: () => {
        const node = editor.state.doc.nodeAt(pos);
        if (node) {
          const from = pos;
          const to = pos + node.nodeSize;
          editor.chain().focus().setTextSelection({ from, to }).run();
          document.execCommand('cut');
        }
      },
    },
    { type: 'divider' as const },
    {
      key: 'delete',
      icon: <Trash2 size={14} />,
      label: '删除',
      danger: true,
      onClick: () => {
        const node = editor.state.doc.nodeAt(pos);
        if (node) {
          editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
        }
      },
    },
  ];

  // Vertically center the handle relative to the block
  const handleHeight = 24;
  const centeredTop = top + (height - handleHeight) / 2;

  return (
    <div
      className="drag-handle"
      style={{
        top: centeredTop,
        // Use opacity + pointer-events instead of conditional render
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
      }}
      contentEditable={false}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Dropdown
        menu={{ items: menuItems }}
        trigger={['click']}
        placement="bottomLeft"
        onOpenChange={handleDropdownChange}
      >
        <button className="drag-handle-btn" draggable data-drag-handle>
          <GripVertical size={14} />
        </button>
      </Dropdown>
    </div>
  );
};

export default DragHandle;
