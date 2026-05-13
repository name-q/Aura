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
  const [isHovering, setIsHovering] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = useCallback(() => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    setIsHovering(true);
    onHoverChange?.(true);
  }, [onHoverChange]);

  const handleMouseLeave = useCallback(() => {
    if (dropdownOpen) return;
    hideTimer.current = setTimeout(() => {
      setIsHovering(false);
      onHoverChange?.(false);
    }, 300);
  }, [dropdownOpen, onHoverChange]);

  const show = visible || isHovering;
  if (!show) return null;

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
      style={{ top: centeredTop }}
      contentEditable={false}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Dropdown
        menu={{ items: menuItems }}
        trigger={['click']}
        placement="bottomLeft"
        onOpenChange={(open) => setDropdownOpen(open)}
      >
        <button className="drag-handle-btn" draggable data-drag-handle>
          <GripVertical size={14} />
        </button>
      </Dropdown>
    </div>
  );
};

export default DragHandle;
