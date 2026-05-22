import React, { useState } from 'react';
import { Modal, Form, Input, message } from 'antd';
import { createTemplate } from '@/services/template';
import type { DecorationModule } from '../types';

interface SaveTemplateModalProps {
  open: boolean;
  onClose: () => void;
  modules: DecorationModule[];
}

const SaveTemplateModal: React.FC<SaveTemplateModalProps> = ({ open, onClose, modules }) => {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);

      await createTemplate({
        name: values.name,
        description: values.description || '',
        modules: modules,
      });

      message.success('模板保存成功');
      onClose();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error(e.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="保存为模板"
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={saving}
      okText="确认保存"
      cancelText="取消"
      width={480}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item
          name="name"
          label="模板名称"
          rules={[{ required: true, message: '请输入模板名称' }]}
        >
          <Input placeholder="请输入模板名称，如：2024春季上新" maxLength={50} />
        </Form.Item>
        <Form.Item
          name="description"
          label={
            <span>
              模板描述 <span style={{ color: '#999', fontWeight: 400, marginLeft: 4 }}>(选填)</span>
            </span>
          }
        >
          <Input.TextArea
            placeholder="简要描述该模板的适用场景或特色..."
            rows={3}
            maxLength={200}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default SaveTemplateModal;
