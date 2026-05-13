import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import TextAlign from '@tiptap/extension-text-align';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Highlight from '@tiptap/extension-highlight';
import Typography from '@tiptap/extension-typography';
import Dropcursor from '@tiptap/extension-dropcursor';
import Gapcursor from '@tiptap/extension-gapcursor';
import { ImageResize } from './extensions/ImageResize';
import Toolbar from './Toolbar';
import SlashCommandMenu from './SlashCommand';
import TextBlockMenu from './TextBlockMenu';
import DragHandle from './DragHandle';
import './RichEditor.less';

export interface RichEditorProps {
  value?: string;
  onChange?: (html: string) => void;
  placeholder?: string;
  maxLength?: number;
}

const RichEditor: React.FC<RichEditorProps> = ({
  value,
  onChange,
  placeholder = '在这里输入商品详情图文描述...',
  maxLength,
}) => {
  const [slashMenu, setSlashMenu] = useState({
    isOpen: false,
    position: { top: 0, left: 0 },
    query: '',
  });
  const [textMenu, setTextMenu] = useState({
    visible: false,
    position: { top: 0, left: 0 },
  });
  const [dragHandle, setDragHandle] = useState({
    visible: false,
    pos: 0,
    top: 0,
    height: 0,
  });
  const [dragHandleHovering, setDragHandleHovering] = useState(false);
  const dragHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const isInternalUpdate = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        dropcursor: false,
        gapcursor: false,
        heading: { levels: [1, 2, 3] },
        codeBlock: false, // Remove code block
      }),
      Placeholder.configure({ placeholder }),
      CharacterCount.configure(maxLength ? { limit: maxLength } : {}),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      Underline,
      Link.configure({ openOnClick: false }),
      Highlight.configure({ multicolor: true }),
      Typography,
      Dropcursor.configure({ color: '#000', width: 2 }),
      Gapcursor,
      ImageResize,
    ],
    content: value || '',
    onUpdate: ({ editor: ed }) => {
      isInternalUpdate.current = true;
      onChange?.(ed.getHTML());
    },
    onSelectionUpdate: ({ editor: ed }) => {
      const { from, to } = ed.state.selection;
      if (from !== to && !ed.isActive('imageResize')) {
        const coords = ed.view.coordsAtPos(from);
        const containerRect = editorContainerRef.current?.getBoundingClientRect();
        if (containerRect) {
          setTextMenu({
            visible: true,
            position: {
              top: coords.top - containerRect.top - 10,
              left: coords.left - containerRect.left,
            },
          });
        }
      } else {
        setTextMenu({ visible: false, position: { top: 0, left: 0 } });
      }
    },
  });

  // Sync external value changes
  useEffect(() => {
    if (editor && value !== undefined && !isInternalUpdate.current) {
      const currentHTML = editor.getHTML();
      if (value !== currentHTML) {
        editor.commands.setContent(value);
      }
    }
    isInternalUpdate.current = false;
  }, [value, editor]);

  // Slash command detection
  useEffect(() => {
    if (!editor) return;

    const handleUpdate = () => {
      const { from } = editor.state.selection;
      const textBefore = editor.state.doc.textBetween(
        Math.max(0, from - 20),
        from,
        '\n',
      );
      const slashMatch = textBefore.match(/\/([^/\s]*)$/);

      if (slashMatch) {
        const coords = editor.view.coordsAtPos(from);
        const containerRect = editorContainerRef.current?.getBoundingClientRect();
        if (containerRect) {
          setSlashMenu({
            isOpen: true,
            position: {
              top: coords.bottom - containerRect.top + 4,
              left: coords.left - containerRect.left,
            },
            query: slashMatch[1],
          });
        }
      } else {
        setSlashMenu((prev) => ({ ...prev, isOpen: false }));
      }
    };

    editor.on('update', handleUpdate);
    return () => { editor.off('update', handleUpdate); };
  }, [editor]);

  // Drag handle on hover with delay
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!editor || !editorContainerRef.current) return;

      const pos = editor.view.posAtCoords({ left: e.clientX, top: e.clientY });
      if (!pos) {
        // Don't hide immediately if handle is being hovered
        if (!dragHandleHovering) {
          if (dragHideTimer.current) clearTimeout(dragHideTimer.current);
          dragHideTimer.current = setTimeout(() => {
            setDragHandle((prev) => ({ ...prev, visible: false }));
          }, 300);
        }
        return;
      }

      const resolvedPos = editor.state.doc.resolve(pos.pos);
      const depth = resolvedPos.depth;
      if (depth < 1) {
        if (!dragHandleHovering) {
          if (dragHideTimer.current) clearTimeout(dragHideTimer.current);
          dragHideTimer.current = setTimeout(() => {
            setDragHandle((prev) => ({ ...prev, visible: false }));
          }, 300);
        }
        return;
      }
      const blockPos = resolvedPos.before(1);
      const node = editor.state.doc.nodeAt(blockPos);
      if (!node) {
        if (!dragHandleHovering) {
          if (dragHideTimer.current) clearTimeout(dragHideTimer.current);
          dragHideTimer.current = setTimeout(() => {
            setDragHandle((prev) => ({ ...prev, visible: false }));
          }, 300);
        }
        return;
      }

      const dom = editor.view.nodeDOM(blockPos);
      if (dom && dom instanceof HTMLElement) {
        if (dragHideTimer.current) {
          clearTimeout(dragHideTimer.current);
          dragHideTimer.current = null;
        }
        const containerRect = editorContainerRef.current.getBoundingClientRect();
        const nodeRect = dom.getBoundingClientRect();
        setDragHandle({
          visible: true,
          pos: blockPos,
          top: nodeRect.top - containerRect.top,
          height: nodeRect.height,
        });
      }
    },
    [editor, dragHandleHovering],
  );

  const handleMouseLeave = useCallback(() => {
    if (!dragHandleHovering) {
      dragHideTimer.current = setTimeout(() => {
        setDragHandle((prev) => ({ ...prev, visible: false }));
      }, 300);
    }
  }, [dragHandleHovering]);

  const charCount = editor?.storage.characterCount?.characters() ?? 0;

  return (
    <div className="rich-editor" ref={editorContainerRef}>
      <div className="rich-editor-header">
        <Toolbar editor={editor} />
        <div className="rich-editor-meta">
          <span className="char-count">
            字数: {charCount}
            {maxLength ? ` / ${maxLength}` : ''}
          </span>
        </div>
      </div>

      <div
        className="rich-editor-body"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <DragHandle
          editor={editor!}
          pos={dragHandle.pos}
          visible={dragHandle.visible && !!editor}
          top={dragHandle.top}
          height={dragHandle.height}
          onHoverChange={setDragHandleHovering}
        />
        <EditorContent editor={editor} className="rich-editor-content" />
        <SlashCommandMenu
          editor={editor!}
          isOpen={slashMenu.isOpen && !!editor}
          position={slashMenu.position}
          query={slashMenu.query}
          onClose={() => setSlashMenu((prev) => ({ ...prev, isOpen: false }))}
        />
        <TextBlockMenu
          editor={editor}
          visible={textMenu.visible}
          position={textMenu.position}
        />
      </div>
    </div>
  );
};

export default RichEditor;
export { RichEditor };
