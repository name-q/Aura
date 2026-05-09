import React, { useState, useEffect, useCallback } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Loading } from '../../../components/ui/Loading';
import { toast } from '../../../components/ui/Toast';
import { addressService, type AddressParams } from '../../../services/address';
import type { Address } from '../../../types';

const emptyForm: AddressParams = {
  name: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  detail: '',
  isDefault: false,
};

const AddressPage: React.FC = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AddressParams>(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchAddresses = useCallback(async () => {
    setLoading(true);
    try {
      const list = await addressService.getList();
      setAddresses(list);
    } catch {
      toast.error('获取地址列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (addr: Address) => {
    setEditingId(addr.id);
    setFormData({
      name: addr.name,
      phone: addr.phone,
      province: addr.province,
      city: addr.city,
      district: addr.district,
      detail: addr.detail,
      isDefault: addr.isDefault,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.phone.trim() || !formData.detail.trim()) {
      toast.warning('请填写完整的地址信息');
      return;
    }
    setSubmitting(true);
    try {
      if (editingId) {
        await addressService.update(editingId, formData);
        toast.success('地址已更新');
      } else {
        await addressService.create(formData);
        toast.success('地址已添加');
      }
      setModalOpen(false);
      fetchAddresses();
    } catch {
      toast.error(editingId ? '更新地址失败' : '添加地址失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('确定要删除该地址吗？')) return;
    try {
      await addressService.remove(id);
      toast.success('地址已删除');
      fetchAddresses();
    } catch {
      toast.error('删除地址失败');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await addressService.setDefault(id);
      toast.success('已设为默认地址');
      fetchAddresses();
    } catch {
      toast.error('设置默认地址失败');
    }
  };

  const handleChange = (field: keyof AddressParams, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return <Loading fullscreen />;
  }

  return (
    <div className="flex flex-col gap-stack-md">
      <div className="flex justify-between items-center">
        <h2 className="font-h3 text-h3 text-primary">收货地址</h2>
        <Button variant="primary" onClick={openCreateModal}>
          <Icon name="add" size={18} className="mr-1" />
          新增地址
        </Button>
      </div>

      <div className="flex flex-col gap-4">
        {addresses.length === 0 ? (
          <div className="text-center py-16 text-on-surface-variant bg-surface-container-lowest border border-surface-variant rounded-lg">
            <Icon name="location_off" size={48} className="mx-auto mb-4 text-outline" />
            <p className="font-body-md text-body-md">暂无收货地址</p>
          </div>
        ) : (
          addresses.map((addr) => (
            <div
              key={addr.id}
              className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-label-sm text-label-sm text-primary font-medium">
                    {addr.name}
                  </span>
                  <span className="font-caption text-caption text-on-surface-variant">
                    {addr.phone}
                  </span>
                  {addr.isDefault && (
                    <span className="font-caption text-caption bg-primary text-on-primary px-2 py-0.5 rounded">
                      默认
                    </span>
                  )}
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {addr.province} {addr.city} {addr.district} {addr.detail}
                </p>
              </div>
              <div className="flex items-center gap-4">
                {!addr.isDefault && (
                  <button
                    className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary hover:underline flex items-center gap-1"
                    onClick={() => handleSetDefault(addr.id)}
                  >
                    设为默认
                  </button>
                )}
                <button
                  className="font-label-sm text-label-sm text-primary hover:underline flex items-center gap-1"
                  onClick={() => openEditModal(addr)}
                >
                  <Icon name="edit" size={16} /> 编辑
                </button>
                <button
                  className="font-label-sm text-label-sm text-error hover:underline flex items-center gap-1"
                  onClick={() => handleDelete(addr.id)}
                >
                  <Icon name="delete" size={16} /> 删除
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Address Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? '编辑地址' : '新增地址'}
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface">收货人</label>
              <input
                className="w-full h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                placeholder="姓名"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface">手机号</label>
              <input
                className="w-full h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                placeholder="手机号码"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface">省份</label>
              <input
                className="w-full h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                placeholder="省份"
                value={formData.province}
                onChange={(e) => handleChange('province', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface">城市</label>
              <input
                className="w-full h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                placeholder="城市"
                value={formData.city}
                onChange={(e) => handleChange('city', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface">区县</label>
              <input
                className="w-full h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                placeholder="区县"
                value={formData.district}
                onChange={(e) => handleChange('district', e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm text-on-surface">详细地址</label>
            <input
              className="w-full h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              placeholder="街道、门牌号等"
              value={formData.detail}
              onChange={(e) => handleChange('detail', e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isDefault || false}
              onChange={(e) => handleChange('isDefault', e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <span className="font-label-sm text-label-sm text-on-surface">设为默认地址</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleSubmit}>
              {editingId ? '保存' : '添加'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AddressPage;
