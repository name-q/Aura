import React, { useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Link as LinkIcon,
  Image,
  Minus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronDown,
  Table as TableIcon,
  Trash2,
  Columns,
  Rows,
  TableCellsMerge,
  TableCellsSplit,
} from 'lucide-react';
import { Dropdown, Tooltip, Upload, message } from 'antd';
import type { MenuProps } from 'antd';
import request from '@/services/request';

interface ToolbarProps {
  editor: Editor | null;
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

const Toolbar: React.FC<ToolbarProps> = ({ editor }) => {
  if (!editor) return null;

  const headingItems: MenuProps['items'] = [
    { key: 'p', label: '正文', onClick: () => editor.chain().focus().setParagraph().run() },
    { key: 'h1', label: '标题 1', onClick: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { key: 'h2', label: '标题 2', onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { key: 'h3', label: '标题 3', onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
  ];

  const getCurrentHeading = () => {
    if (editor.isActive('heading', { level: 1 })) return 'H1';
    if (editor.isActive('heading', { level: 2 })) return 'H2';
    if (editor.isActive('heading', { level: 3 })) return 'H3';
    return 'T';
  };

  const tableItems: MenuProps['items'] = [
    {
      key: 'insert',
      label: '插入表格 (3×3)',
      icon: <TableIcon size={14} />,
      onClick: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    { type: 'divider' },
    {
      key: 'addColBefore',
      label: '左侧插入列',
      icon: <Columns size={14} />,
      onClick: () => editor.chain().focus().addColumnBefore().run(),
      disabled: !editor.can().addColumnBefore(),
    },
    {
      key: 'addColAfter',
      label: '右侧插入列',
      icon: <Columns size={14} />,
      onClick: () => editor.chain().focus().addColumnAfter().run(),
      disabled: !editor.can().addColumnAfter(),
    },
    {
      key: 'deleteCol',
      label: '删除当前列',
      icon: <Trash2 size={14} />,
      onClick: () => editor.chain().focus().deleteColumn().run(),
      disabled: !editor.can().deleteColumn(),
      danger: true,
    },
    { type: 'divider' },
    {
      key: 'addRowBefore',
      label: '上方插入行',
      icon: <Rows size={14} />,
      onClick: () => editor.chain().focus().addRowBefore().run(),
      disabled: !editor.can().addRowBefore(),
    },
    {
      key: 'addRowAfter',
      label: '下方插入行',
      icon: <Rows size={14} />,
      onClick: () => editor.chain().focus().addRowAfter().run(),
      disabled: !editor.can().addRowAfter(),
    },
    {
      key: 'deleteRow',
      label: '删除当前行',
      icon: <Trash2 size={14} />,
      onClick: () => editor.chain().focus().deleteRow().run(),
      disabled: !editor.can().deleteRow(),
      danger: true,
    },
    { type: 'divider' },
    {
      key: 'mergeCells',
      label: '合并单元格',
      icon: <TableCellsMerge size={14} />,
      onClick: () => editor.chain().focus().mergeCells().run(),
      disabled: !editor.can().mergeCells(),
    },
    {
      key: 'splitCell',
      label: '拆分单元格',
      icon: <TableCellsSplit size={14} />,
      onClick: () => editor.chain().focus().splitCell().run(),
      disabled: !editor.can().splitCell(),
    },
    { type: 'divider' },
    {
      key: 'deleteTable',
      label: '删除表格',
      icon: <Trash2 size={14} />,
      onClick: () => editor.chain().focus().deleteTable().run(),
      disabled: !editor.can().deleteTable(),
      danger: true,
    },
  ];

  const handleImageUpload = useCallback(async (file: File) => {
    const url = await uploadImageFile(file);
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
    return false;
  }, [editor]);

  const handleInsertLink = useCallback(() => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('输入链接地址', previousUrl);
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  const handleToggleBold = useCallback(() => {
    if (editor.isActive('bold')) {
      editor.chain().focus().unsetBold().run();
    } else {
      editor.chain().focus().setBold().run();
    }
  }, [editor]);

  const handleToggleUnderline = useCallback(() => {
    if (editor.isActive('underline')) {
      editor.chain().focus().unsetUnderline().run();
    } else {
      editor.chain().focus().setUnderline().run();
    }
  }, [editor]);

  const ToolBtn: React.FC<{
    active?: boolean;
    onClick?: () => void;
    title: string;
    children: React.ReactNode;
    disabled?: boolean;
  }> = ({ active, onClick, title, children, disabled }) => (
    <Tooltip title={title} mouseEnterDelay={0.5}>
      <button
        type="button"
        className={`rich-editor-toolbar-btn ${active ? 'active' : ''} ${disabled ? 'disabled' : ''}`}
        onClick={onClick}
        disabled={disabled}
      >
        {children}
      </button>
    </Tooltip>
  );

  return (
    <div className="rich-editor-toolbar">
      <Dropdown menu={{ items: headingItems }} trigger={['click']}>
        <button type="button" className="rich-editor-toolbar-btn heading-btn">
          <span className="heading-label">{getCurrentHeading()}</span>
          <ChevronDown size={12} />
        </button>
      </Dropdown>

      <span className="toolbar-divider" />

      <ToolBtn
        active={editor.isActive('bold')}
        onClick={handleToggleBold}
        title="加粗"
      >
        <Bold size={15} />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="斜体"
      >
        <Italic size={15} />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('underline')}
        onClick={handleToggleUnderline}
        title="下划线"
      >
        <UnderlineIcon size={15} />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="删除线"
      >
        <Strikethrough size={15} />
      </ToolBtn>

      <span className="toolbar-divider" />

      <ToolBtn
        active={editor.isActive('link')}
        onClick={handleInsertLink}
        title="链接"
      >
        <LinkIcon size={15} />
      </ToolBtn>

      <ToolBtn
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="分割线"
      >
        <Minus size={15} />
      </ToolBtn>

      <span className="toolbar-divider" />

      <Upload
        accept="image/*"
        showUploadList={false}
        beforeUpload={handleImageUpload}
      >
        <ToolBtn title="插入图片">
          <Image size={15} />
        </ToolBtn>
      </Upload>

      <span className="toolbar-divider" />

      <Dropdown menu={{ items: tableItems }} trigger={['click']}>
        <Tooltip title="表格" mouseEnterDelay={0.5}>
          <button
            type="button"
            className={`rich-editor-toolbar-btn ${editor.isActive('table') ? 'active' : ''}`}
          >
            <TableIcon size={15} />
          </button>
        </Tooltip>
      </Dropdown>

      <span className="toolbar-divider" />

      <ToolBtn
        active={editor.isActive({ textAlign: 'left' })}
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        title="左对齐"
      >
        <AlignLeft size={15} />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive({ textAlign: 'center' })}
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        title="居中"
      >
        <AlignCenter size={15} />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive({ textAlign: 'right' })}
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        title="右对齐"
      >
        <AlignRight size={15} />
      </ToolBtn>
    </div>
  );
};

export default Toolbar;
