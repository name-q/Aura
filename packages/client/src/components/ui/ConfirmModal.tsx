import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';

export interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  variant?: 'primary' | 'error';
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  onClose,
  onConfirm,
  title = '操作确认',
  message,
  confirmText = '确认',
  cancelText = '取消',
  loading = false,
  variant = 'primary',
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-sm">
      <div className="flex flex-col gap-6">
        <p className="font-body-md text-body-md text-on-surface-variant">{message}</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            variant={variant === 'error' ? 'primary' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            className={variant === 'error' ? '!bg-error hover:!bg-error/90' : ''}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
