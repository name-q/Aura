import React from 'react';
import type { Editor } from '@tiptap/react';
import { AlignLeft, AlignCenter, AlignRight } from 'lucide-react';
import { ColorPicker } from 'antd';

interface TextBlockMenuProps {
  editor: Editor | null;
  visible: boolean;
  position: { top: number; left: number };
}

const HIGHLIGHT_COLORS = ['#FFF3BF', '#D3F9D8', '#D0EBFF', '#FFE3E3', '#E8DEFF'];

const TextBlockMenu: React.FC<TextBlockMenuProps> = ({ editor, visible, position }) => {
  if (!editor || !visible) return null;

  const handleColorChange = (color: string) => {
    editor.chain().focus().setColor(color).run();
  };

  const handleHighlight = (color: string) => {
    editor.chain().focus().toggleHighlight({ color }).run();
  };

  return (
    <div
      className="text-block-menu"
      style={{ top: position.top, left: position.left }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="text-block-menu-section">
        <span className="text-block-menu-label">段落</span>
        <div className="heading-options">
          <button
            className={`heading-btn ${!editor.isActive('heading') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().setParagraph().run()}
          >
            正文
          </button>
          <button
            className={`heading-btn ${editor.isActive('heading', { level: 1 }) ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            标题1
          </button>
          <button
            className={`heading-btn ${editor.isActive('heading', { level: 2 }) ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            标题2
          </button>
          <button
            className={`heading-btn ${editor.isActive('heading', { level: 3 }) ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            标题3
          </button>
        </div>
      </div>

      <div className="text-block-menu-section">
        <span className="text-block-menu-label">文字颜色</span>
        <div className="color-picker-row">
          <ColorPicker
            size="small"
            value={editor.getAttributes('textStyle').color || '#000000'}
            onChange={(color) => handleColorChange(color.toHexString())}
          />
        </div>
      </div>

      <div className="text-block-menu-section">
        <span className="text-block-menu-label">对齐</span>
        <div className="align-options">
          <button onClick={() => editor.chain().focus().setTextAlign('left').run()}>
            <AlignLeft size={14} />
          </button>
          <button onClick={() => editor.chain().focus().setTextAlign('center').run()}>
            <AlignCenter size={14} />
          </button>
          <button onClick={() => editor.chain().focus().setTextAlign('right').run()}>
            <AlignRight size={14} />
          </button>
        </div>
      </div>

      <div className="text-block-menu-section">
        <span className="text-block-menu-label">高亮</span>
        <div className="color-picker-row">
          <ColorPicker
            size="small"
            value={editor.getAttributes('highlight').color || '#FFF3BF'}
            presets={[
              {
                label: '推荐',
                colors: HIGHLIGHT_COLORS,
              },
            ]}
            onChange={(color) => handleHighlight(color.toHexString())}
          />
        </div>
      </div>
    </div>
  );
};

export default TextBlockMenu;
