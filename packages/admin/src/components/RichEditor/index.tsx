import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent, Extension } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Highlight from '@tiptap/extension-highlight';
import Typography from '@tiptap/extension-typography';
import Dropcursor from '@tiptap/extension-dropcursor';
import Gapcursor from '@tiptap/extension-gapcursor';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';

import { Plugin, PluginKey } from '@tiptap/pm/state';
import { message } from 'antd';
import request from '@/services/request';
import { ImageResize } from './extensions/ImageResize';
import Toolbar from './Toolbar';
import SlashCommandMenu from './SlashCommand';
import TextBlockMenu from './TextBlockMenu';
import './RichEditor.less';

export interface RichEditorProps {
  value?: string;
  onChange?: (html: string) => void;
  placeholder?: string;
  maxLength?: number;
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

/** 自定义扩展：拦截粘贴/拖拽的图片，走上传接口而非 base64 */
const ImageUploadPaste = Extension.create({
  name: 'imageUploadPaste',

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey('imageUploadPaste'),
        props: {
          handlePaste(_view, event) {
            const items = event.clipboardData?.items;
            if (!items) return false;

            for (let i = 0; i < items.length; i++) {
              const item = items[i];
              if (item.type.startsWith('image/')) {
                event.preventDefault();
                const file = item.getAsFile();
                if (file) {
                  uploadImageFile(file).then((url) => {
                    if (url) {
                      editor.chain().focus().setImage({ src: url }).run();
                    }
                  });
                }
                return true;
              }
            }
            return false;
          },
          handleDrop(_view, event) {
            const files = event.dataTransfer?.files;
            if (!files || files.length === 0) return false;

            const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
            if (imageFiles.length === 0) return false;

            event.preventDefault();
            imageFiles.forEach((file) => {
              uploadImageFile(file).then((url) => {
                if (url) {
                  editor.chain().focus().setImage({ src: url }).run();
                }
              });
            });
            return true;
          },
        },
      }),
    ];
  },
});

const RichEditor: React.FC<RichEditorProps> = ({
  value,
  onChange,
  placeholder = '在这里输入商品详情图文描述...',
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
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const isInternalUpdate = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        dropcursor: false,
        gapcursor: false,
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        blockquote: false,
        bulletList: false,
        orderedList: false,
        listItem: false,
      }),
      Placeholder.configure({ placeholder }),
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
      ImageUploadPaste,
      Table.configure({
        resizable: true,
        handleWidth: 5,
        cellMinWidth: 80,
        lastColumnResizable: true,
      }),
      TableRow,
      TableCell,
      TableHeader,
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

  return (
    <div className="rich-editor" ref={editorContainerRef}>
      <div className="rich-editor-header">
        <Toolbar editor={editor} />
      </div>

      <div className="rich-editor-body">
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
