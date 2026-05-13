import React, { useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import {
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  StrikethroughOutlined,
  OrderedListOutlined,
  UnorderedListOutlined,
  LinkOutlined,
  CodeOutlined,
  PictureOutlined,
  LineOutlined,
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
} from '@ant-design/icons';
import { Dropdown, Tooltip, Upload } from 'antd';
import type { MenuProps } from 'antd';

interface ToolbarProps {
  editor: Editor | null;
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

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      if (src) {
        editor.chain().focus().setImage({ src }).run();
      }
    };
    reader.readAsDataURL(file);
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
          <span className="dropdown-arrow">▾</span>
        </button>
      </Dropdown>

      <span className="toolbar-divider" />

      <ToolBtn
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="加粗"
      >
        <BoldOutlined />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="斜体"
      >
        <ItalicOutlined />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('underline')}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        title="下划线"
      >
        <UnderlineOutlined />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="删除线"
      >
        <StrikethroughOutlined />
      </ToolBtn>

      <span className="toolbar-divider" />

      <ToolBtn
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="无序列表"
      >
        <UnorderedListOutlined />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="有序列表"
      >
        <OrderedListOutlined />
      </ToolBtn>

      <span className="toolbar-divider" />

      <ToolBtn
        active={editor.isActive('link')}
        onClick={handleInsertLink}
        title="链接"
      >
        <LinkOutlined />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        title="代码块"
      >
        <CodeOutlined />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        title="引用"
      >
        <span style={{ fontWeight: 700, fontSize: 16 }}>&ldquo;</span>
      </ToolBtn>

      <ToolBtn
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="分割线"
      >
        <LineOutlined />
      </ToolBtn>

      <span className="toolbar-divider" />

      <Upload
        accept="image/*"
        showUploadList={false}
        beforeUpload={handleImageUpload}
      >
        <ToolBtn title="插入图片">
          <PictureOutlined />
        </ToolBtn>
      </Upload>

      <span className="toolbar-divider" />

      <ToolBtn
        active={editor.isActive({ textAlign: 'left' })}
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        title="左对齐"
      >
        <AlignLeftOutlined />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive({ textAlign: 'center' })}
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        title="居中"
      >
        <AlignCenterOutlined />
      </ToolBtn>

      <ToolBtn
        active={editor.isActive({ textAlign: 'right' })}
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        title="右对齐"
      >
        <AlignRightOutlined />
      </ToolBtn>
    </div>
  );
};

export default Toolbar;
