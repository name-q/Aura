import React from 'react';
import { Modal, Card, Row, Col } from 'antd';
import { Image, Grid2x2, Package } from 'lucide-react';
import { MODULE_TYPES, createDefaultModule } from '../types';
import type { DecorationModule } from '../types';

const ICON_MAP: Record<string, React.ReactNode> = {
  image: <Image size={28} />,
  'grid-2x2': <Grid2x2 size={28} />,
  package: <Package size={28} />,
};

interface AddModuleModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (module: DecorationModule) => void;
}

const AddModuleModal: React.FC<AddModuleModalProps> = ({ open, onClose, onAdd }) => {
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
      width={520}
    >
      <p style={{ color: '#666', marginBottom: 16 }}>选择要添加到页面的组件类型</p>
      <Row gutter={[12, 12]}>
        {MODULE_TYPES.map((meta) => (
          <Col span={8} key={meta.type}>
            <Card
              hoverable
              onClick={() => handleAdd(meta.type)}
              style={{ textAlign: 'center', cursor: 'pointer' }}
              bodyStyle={{ padding: '20px 12px' }}
            >
              <div style={{ marginBottom: 8, color: '#333' }}>
                {ICON_MAP[meta.icon]}
              </div>
              <div style={{ fontWeight: 500, marginBottom: 4 }}>{meta.name}</div>
              <div style={{ fontSize: 12, color: '#999' }}>{meta.description}</div>
            </Card>
          </Col>
        ))}
      </Row>
    </Modal>
  );
};

export default AddModuleModal;
