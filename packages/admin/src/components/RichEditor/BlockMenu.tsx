import type { Editor } from '@tiptap/react';
import type { MenuProps } from 'antd';
import {
  CopyOutlined,
  ScissorOutlined,
  DeleteOutlined,
  LinkOutlined,
} from '@ant-design/icons';

export interface BlockMenuProps {
  editor: Editor | null;
}

export function getBlockMenuItems(editor: Editor): MenuProps['items'] {
  return [
    {
      key: 'copy',
      icon: <CopyOutlined />,
      label: '复制块',
      onClick: () => document.execCommand('copy'),
    },
    {
      key: 'cut',
      icon: <ScissorOutlined />,
      label: '剪切块',
      onClick: () => document.execCommand('cut'),
    },
    {
      key: 'link',
      icon: <LinkOutlined />,
      label: '复制链接',
      onClick: () => {
        const { from, to } = editor.state.selection;
        const text = editor.state.doc.textBetween(from, to);
        navigator.clipboard.writeText(text);
      },
    },
    { type: 'divider' as const },
    {
      key: 'delete',
      icon: <DeleteOutlined />,
      label: '删除块',
      danger: true,
      onClick: () => {
        editor.chain().focus().deleteSelection().run();
      },
    },
  ];
}

export default getBlockMenuItems;
