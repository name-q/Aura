import React, { useState, useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Heading1,
  Heading2,
  Heading3,
  Image,
  Minus,
} from 'lucide-react';
import { message } from 'antd';
import request from '@/services/request';

export interface SlashCommandItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  command: (editor: Editor) => void;
}

/** 上传图片到服务器，返回 URL */
async function uploadImageFile(file: File): Promise<string | null> {
  const formData = new FormData();
  formData.append('file', file);
  try {
    const res = await request.post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const url = res.data?.data?.url || res.data?.url;
    return url || null;
  } catch {
    message.error('图片上传失败');
    return null;
  }
}

const defaultCommands: SlashCommandItem[] = [
  {
    title: '标题 1',
    description: '大标题',
    icon: <Heading1 size={15} />,
    command: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    title: '标题 2',
    description: '中标题',
    icon: <Heading2 size={15} />,
    command: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    title: '标题 3',
    description: '小标题',
    icon: <Heading3 size={15} />,
    command: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    title: '图片',
    description: '插入图片',
    icon: <Image size={15} />,
    command: (editor) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const url = await uploadImageFile(file);
        if (url) {
          editor.chain().focus().setImage({ src: url }).run();
        }
      };
      input.click();
    },
  },
  {
    title: '分割线',
    description: '水平分割线',
    icon: <Minus size={15} />,
    command: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
];

interface SlashCommandMenuProps {
  editor: Editor;
  isOpen: boolean;
  position: { top: number; left: number };
  query: string;
  onClose: () => void;
}

const SlashCommandMenu: React.FC<SlashCommandMenuProps> = ({
  editor,
  isOpen,
  position,
  query,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  const filteredCommands = defaultCommands.filter(
    (cmd) =>
      cmd.title.toLowerCase().includes(query.toLowerCase()) ||
      cmd.description.toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (i - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const cmd = filteredCommands[selectedIndex];
        if (cmd) {
          const { from } = editor.state.selection;
          const slashPos = from - query.length - 1;
          editor.chain().focus().deleteRange({ from: slashPos, to: from }).run();
          cmd.command(editor);
          onClose();
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, selectedIndex, filteredCommands, editor, query, onClose]);

  if (!isOpen || filteredCommands.length === 0) return null;

  return (
    <div
      ref={menuRef}
      className="slash-command-menu"
      style={{ top: position.top, left: position.left }}
    >
      {filteredCommands.map((cmd, index) => (
        <div
          key={cmd.title}
          className={`slash-command-item ${index === selectedIndex ? 'selected' : ''}`}
          onClick={() => {
            const { from } = editor.state.selection;
            const slashPos = from - query.length - 1;
            editor.chain().focus().deleteRange({ from: slashPos, to: from }).run();
            cmd.command(editor);
            onClose();
          }}
          onMouseEnter={() => setSelectedIndex(index)}
        >
          <span className="slash-command-icon">{cmd.icon}</span>
          <div className="slash-command-text">
            <span className="slash-command-title">{cmd.title}</span>
            <span className="slash-command-desc">{cmd.description}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SlashCommandMenu;
