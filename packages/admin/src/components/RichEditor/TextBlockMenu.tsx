import React from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
} from '@ant-design/icons';

interface TextBlockMenuProps {
  editor: Editor | null;
  visible: boolean;
  position: { top: number; left: number };
}

const COLORS = [
  '#000000', '#434343', '#666666', '#999999',
  '#B7B7B7', '#D9D9D9', '#E8533F', '#F5A623',
  '#7ED321', '#4A90D9', '#9013FE', '#BD10E0',
];

const FONT_SIZES = [12, 13, 14, 16, 18, 20, 24, 28, 32];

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
    >
      <div className="text-block-menu-section">
        <span className="text-block-menu-label">颜色</span>
        <div className="color-grid">
          {COLORS.map((color) => (
            <button
              key={color}
              className="color-swatch"
              style={{ backgroundColor: color }}
              onClick={() => handleColorChange(color)}
            />
          ))}
        </div>
      </div>

      <div className="text-block-menu-section">
        <span className="text-block-menu-label">字号</span>
        <div className="font-size-options">
          {FONT_SIZES.map((size) => (
            <button
              key={size}
              className="font-size-btn"
              onClick={() => {
                editor.chain().focus().setMark('textStyle', { fontSize: `${size}px` }).run();
              }}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div className="text-block-menu-section">
        <span className="text-block-menu-label">对齐</span>
        <div className="align-options">
          <button onClick={() => editor.chain().focus().setTextAlign('left').run()}>
            <AlignLeftOutlined />
          </button>
          <button onClick={() => editor.chain().focus().setTextAlign('center').run()}>
            <AlignCenterOutlined />
          </button>
          <button onClick={() => editor.chain().focus().setTextAlign('right').run()}>
            <AlignRightOutlined />
          </button>
        </div>
      </div>

      <div className="text-block-menu-section">
        <span className="text-block-menu-label">高亮</span>
        <div className="color-grid">
          {['#FFF3BF', '#D3F9D8', '#D0EBFF', '#FFE3E3', '#E8DEFF'].map((color) => (
            <button
              key={color}
              className="color-swatch highlight-swatch"
              style={{ backgroundColor: color }}
              onClick={() => handleHighlight(color)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default TextBlockMenu;
