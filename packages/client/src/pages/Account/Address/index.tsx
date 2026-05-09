import React, { useState } from 'react';
import { Button, Modal, Form, Input, Select, message, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, EnvironmentOutlined } from '@ant-design/icons';
import type { Address } from '@/types';
import './index.less';

const initialAddresses: Address[] = [
  {
    id: '1',
    name: '张三',
    phone: '13888888888',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    detail: '科技园南区A栋1001室',
    isDefault: true,
    tag: '公司',
  },
  {
    id: '2',
    name: '张三',
    phone: '13888888888',
    province: '广东省',
    city: '深圳市',
    district: '福田区',
    detail: '华强北路1号赛格大厦15楼',
    isDefault: false,
    tag: '家',
  },
  {
    id: '3',
    name: '李四',
    phone: '13999999999',
    province: '上海市',
    city: '上海市',
    district: '浦东新区',
    detail: '张江高科技园区博云路2号',
    isDefault: false,
    tag: '仓库',
  },
];

const AddressPage: React.FC = () => {
  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [form] = Form.useForm();

  const handleAdd = () => {
    setEditingAddress(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    form.setFieldsValue(address);
    setModalOpen(true);
  };

  const handleDelete = (id: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个地址吗？',
      okText: '删除',
      cancelText: '取消',
      onOk: () => {
        setAddresses((prev) => prev.filter((a) => a.id !== id));
        message.success('地址已删除');
      },
    });
  };

  const handleSetDefault = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === id }))
    );
    message.success('已设为默认地址');
  };

  const handleSave = (values: Record<string, unknown>) => {
    if (editingAddress) {
      setAddresses((prev) =>
        prev.map((a) => (a.id === editingAddress.id ? { ...a, ...values } as Address : a))
      );
      message.success('地址已更新');
    } else {
      const newAddress: Address = {
        ...values,
        id: `addr-${Date.now()}`,
        isDefault: false,
      } as Address;
      setAddresses((prev) => [...prev, newAddress]);
      message.success('地址已添加');
    }
    setModalOpen(false);
  };

  return (
    <div className="address-page">
      <div className="address-header">
        <h2 className="address-title">地址管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增地址
        </Button>
      </div>

      <div className="address-list">
        {addresses.map((address) => (
          <div key={address.id} className={`address-card ${address.isDefault ? 'is-default' : ''}`}>
            <div className="address-card-main">
              <div className="address-card-icon">
                <EnvironmentOutlined />
              </div>
              <div className="address-card-info">
                <div className="address-card-top">
                  <span className="address-name">{address.name}</span>
                  <span className="address-phone">{address.phone}</span>
                  {address.tag && <Tag className="address-tag">{address.tag}</Tag>}
                  {address.isDefault && <Tag color="black" className="default-tag">默认</Tag>}
                </div>
                <p className="address-full">
                  {address.province}{address.city}{address.district}{address.detail}
                </p>
              </div>
            </div>
            <div className="address-card-actions">
              {!address.isDefault && (
                <button
                  className="action-link"
                  onClick={() => handleSetDefault(address.id)}
                >
                  设为默认
                </button>
              )}
              <button className="action-link" onClick={() => handleEdit(address)}>
                <EditOutlined /> 编辑
              </button>
              <button
                className="action-link danger"
                onClick={() => handleDelete(address.id)}
              >
                <DeleteOutlined /> 删除
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        title={editingAddress ? '编辑地址' : '新增地址'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        width={520}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          className="address-form"
        >
          <div className="form-row">
            <Form.Item
              label="收货人"
              name="name"
              rules={[{ required: true, message: '请输入收货人姓名' }]}
            >
              <Input placeholder="请输入收货人姓名" />
            </Form.Item>
            <Form.Item
              label="手机号"
              name="phone"
              rules={[{ required: true, message: '请输入手机号' }]}
            >
              <Input placeholder="请输入手机号" />
            </Form.Item>
          </div>
          <div className="form-row-3">
            <Form.Item
              label="省份"
              name="province"
              rules={[{ required: true, message: '请选择' }]}
            >
              <Select placeholder="省份">
                <Select.Option value="广东省">广东省</Select.Option>
                <Select.Option value="上海市">上海市</Select.Option>
                <Select.Option value="北京市">北京市</Select.Option>
                <Select.Option value="浙江省">浙江省</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item
              label="城市"
              name="city"
              rules={[{ required: true, message: '请选择' }]}
            >
              <Select placeholder="城市">
                <Select.Option value="深圳市">深圳市</Select.Option>
                <Select.Option value="广州市">广州市</Select.Option>
                <Select.Option value="上海市">上海市</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item
              label="区/县"
              name="district"
              rules={[{ required: true, message: '请选择' }]}
            >
              <Select placeholder="区/县">
                <Select.Option value="南山区">南山区</Select.Option>
                <Select.Option value="福田区">福田区</Select.Option>
                <Select.Option value="浦东新区">浦东新区</Select.Option>
              </Select>
            </Form.Item>
          </div>
          <Form.Item
            label="详细地址"
            name="detail"
            rules={[{ required: true, message: '请输入详细地址' }]}
          >
            <Input.TextArea placeholder="请输入详细地址（街道、门牌号等）" rows={2} />
          </Form.Item>
          <Form.Item label="标签" name="tag">
            <Select placeholder="选择标签（可选）" allowClear>
              <Select.Option value="家">家</Select.Option>
              <Select.Option value="公司">公司</Select.Option>
              <Select.Option value="仓库">仓库</Select.Option>
            </Select>
          </Form.Item>
          <div className="modal-actions">
            <Button onClick={() => setModalOpen(false)}>取消</Button>
            <Button type="primary" htmlType="submit">保存</Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default AddressPage;
