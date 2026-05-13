import React from 'react';
import { HolderOutlined, CopyOutlined, ScissorOutlined, DeleteOutlined } from '@ant-design/icons';
import { Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import type { Editor } from '@tiptap/react';

interface DragHandleProps {
  editor: Editor;
  pos: number;
  visible: boolean;
  top: number;
}

const DragHandle: React.FC<DragHandleProps> = ({ editor, pos, visible, top }) => {
  if (!visible) return null;

  const menuItems: MenuProps['items'] = [
    {
      key: 'copy',
      icon: <CopyOutlined />,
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
      icon: <ScissorOutlined />,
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
      icon: <DeleteOutlined />,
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

  return (
    <div
      className="drag-handle"
      style={{ top }}
      contentEditable={false}
    >
      <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomLeft">
        <button className="drag-handle-btn" draggable data-drag-handle>
          <HolderOutlined />
        </button>
      </Dropdown>
    </div>
  );
};

export default DragHandle;
