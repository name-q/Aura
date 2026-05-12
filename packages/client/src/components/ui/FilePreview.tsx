import React, { useState } from 'react';
import { Icon } from './Icon';

export interface FileItem {
  id: string;
  fileUrl: string;
  fileName: string;
  uploadedAt?: string;
}

export interface FilePreviewProps {
  files: FileItem[];
  className?: string;
}

export const FilePreview: React.FC<FilePreviewProps> = ({ files, className = '' }) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  if (files.length === 0) return null;

  const isImage = (url: string) => /\.(jpg|jpeg|png|gif|webp|bmp)(\?|$)/i.test(url);
  const isPdf = (url: string) => /\.pdf(\?|$)/i.test(url);

  return (
    <>
      <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 ${className}`}>
        {files.map((file) => (
          <div
            key={file.id}
            className="group relative border border-outline-variant/30 rounded-lg overflow-hidden bg-surface-container-lowest cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => setPreviewUrl(file.fileUrl)}
          >
            {isImage(file.fileUrl) ? (
              <div className="aspect-[4/3] bg-surface-container-low">
                <img
                  src={file.fileUrl}
                  alt={file.fileName}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="aspect-[4/3] flex flex-col items-center justify-center bg-surface-container-low">
                <Icon
                  name={isPdf(file.fileUrl) ? 'picture_as_pdf' : 'description'}
                  size={32}
                  className="text-on-surface-variant/60"
                />
              </div>
            )}
            <div className="p-2">
              <p className="font-caption text-caption text-on-surface-variant truncate">
                {file.fileName}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Preview Modal */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <button
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"
            onClick={() => setPreviewUrl(null)}
          >
            <Icon name="close" size={24} />
          </button>
          <div className="max-w-[90vw] max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            {isImage(previewUrl) ? (
              <img src={previewUrl} alt="预览" className="max-w-full max-h-[85vh] object-contain" />
            ) : isPdf(previewUrl) ? (
              <iframe src={previewUrl} className="w-[80vw] h-[85vh] bg-white rounded-lg" />
            ) : (
              <div className="bg-white rounded-lg p-8 text-center">
                <Icon name="description" size={48} className="text-on-surface-variant mb-4" />
                <p className="font-body-md text-body-md text-on-surface-variant mb-4">无法预览此文件</p>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-label-sm text-label-sm"
                >
                  下载文件
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
