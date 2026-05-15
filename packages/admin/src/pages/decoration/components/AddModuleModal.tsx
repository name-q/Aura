import React from 'react';
import { Modal } from 'antd';
import { Image, Grid2x2, Package, Sparkles, LayoutTemplate, Navigation, Star, Minus } from 'lucide-react';
import { MODULE_TYPES, createDefaultModule } from '../types';
import type { DecorationModule } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  onAdd: (module: DecorationModule) => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  image: <Image size={24} />,
  layout: <LayoutTemplate size={24} />,
  'grid-2x2': <Grid2x2 size={24} />,
  navigation: <Navigation size={24} />,
  sparkles: <Sparkles size={24} />,
  package: <Package size={24} />,
  star: <Star size={24} />,
  minus: <Minus size={24} />,};

const AddModuleModal: React.FC<Props> = ({ open, onClose, onAdd }) => {
  const handleAdd = (type: DecorationModule['type']) => {
    const module = createDefaultModule(type);
    onAdd(module);
    onClose();
  };

  return (
    <Modal
      title="添加组件"
      open={open}
      onCancel={onClose}
      footer={null}
      width={480}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '12px 0' }}>
        {MODULE_TYPES.map((meta) => (
          <div
            key={meta.type}
            onClick={() => handleAdd(meta.type)}
            style={{
              border: '1px solid #e5e5e5',
              borderRadius: 8,
              padding: 16,
              cursor: 'pointer',
              transition: 'all 0.15s',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#111';
              e.currentTarget.style.background = '#fafafa';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e5e5e5';
              e.currentTarget.style.background = '';
            }}
          >
            <div style={{ color: '#333' }}>{ICON_MAP[meta.icon]}</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{meta.name}</div>
              <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>{meta.description}</div>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
};

export default AddModuleModal;
