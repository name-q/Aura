import React, { useState, useEffect } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { RegionPicker } from '../../../components/RegionPicker';
import type { RegionValue, RegionNames } from '../../../components/RegionPicker';
import api from '../../../services/api';

interface Address {
  id: string;
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  detail: string;
  provinceCode?: string;
  cityCode?: string;
  districtCode?: string;
  isDefault: boolean;
}

interface AddressFormData {
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  detail: string;
  provinceCode: string;
  cityCode: string;
  districtCode: string;
  isDefault: boolean;
}

const emptyForm: AddressFormData = {
  name: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  detail: '',
  provinceCode: '',
  cityCode: '',
  districtCode: '',
  isDefault: false,
};

const AddressPage: React.FC = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AddressFormData>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchAddresses = async () => {
    setLoading(true);
    try {
      const res = await api.get('/client/addresses');
      setAddresses(Array.isArray(res) ? res : []);
    } catch {
      // 静默处理
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setError('');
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
      provinceCode: addr.provinceCode || '',
      cityCode: addr.cityCode || '',
      districtCode: addr.districtCode || '',
      isDefault: addr.isDefault,
    });
    setError('');
    setModalOpen(true);
  };

  const handleRegionChange = (codes: RegionValue, names: RegionNames) => {
    setFormData((prev) => ({
      ...prev,
      provinceCode: codes.provinceCode,
      cityCode: codes.cityCode,
      districtCode: codes.districtCode,
      province: names.province,
      city: names.city,
      district: names.district,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('请输入收货人姓名');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      setError('请输入正确的手机号');
      return;
    }
    if (!formData.provinceCode || !formData.cityCode || !formData.districtCode) {
      setError('请选择完整的省市区');
      return;
    }
    if (!formData.detail.trim()) {
      setError('请输入详细地址');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone,
        provinceCode: formData.provinceCode,
        cityCode: formData.cityCode,
        districtCode: formData.districtCode,
        detail: formData.detail.trim(),
        isDefault: formData.isDefault,
      };

      if (editingId) {
        await api.put(`/client/addresses/${editingId}`, payload);
      } else {
        await api.post('/client/addresses', payload);
      }

      setModalOpen(false);
      fetchAddresses();
    } catch (err: any) {
      setError(err?.message || '操作失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除该地址？')) return;
    try {
      await api.delete(`/client/addresses/${id}`);
      fetchAddresses();
    } catch {
      // 静默处理
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await api.put(`/client/addresses/${id}/default`);
      fetchAddresses();
    } catch {
      // 静默处理
    }
  };

  return (
    <div className="flex flex-col gap-stack-md">
      <div className="flex justify-between items-center">
        <h2 className="font-h3 text-h3 text-primary">收货地址</h2>
        <Button variant="primary" onClick={openAddModal}>
          <Icon name="add" size={18} className="mr-1" />
          新增地址
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-on-surface-variant font-body-md text-body-md">
          加载中...
        </div>
      ) : addresses.length === 0 ? (
        <div className="text-center py-12 text-on-surface-variant font-body-md text-body-md">
          暂无收货地址，请添加
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {addresses.map((addr) => (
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
                    onClick={() => handleSetDefault(addr.id)}
                    className="font-label-sm text-label-sm text-secondary hover:underline flex items-center gap-1"
                  >
                    设为默认
                  </button>
                )}
                <button
                  onClick={() => openEditModal(addr)}
                  className="font-label-sm text-label-sm text-primary hover:underline flex items-center gap-1"
                >
                  <Icon name="edit" size={16} /> 编辑
                </button>
                <button
                  onClick={() => handleDelete(addr.id)}
                  className="font-label-sm text-label-sm text-error hover:underline flex items-center gap-1"
                >
                  <Icon name="delete" size={16} /> 删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 新增/编辑地址弹窗 */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? '编辑地址' : '新增地址'}
        width="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="收货人"
              placeholder="请输入姓名"
              value={formData.name}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="手机号"
              placeholder="请输入手机号"
              value={formData.phone}
              onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-sm text-label-sm text-on-surface">所在地区</label>
            <RegionPicker
              value={{
                provinceCode: formData.provinceCode,
                cityCode: formData.cityCode,
                districtCode: formData.districtCode,
              }}
              onChange={handleRegionChange}
            />
            {/* 旧数据无 code 时显示文本提示 */}
            {editingId && !formData.provinceCode && formData.province && (
              <p className="font-caption text-caption text-on-surface-variant">
                当前地区：{formData.province} {formData.city} {formData.district}（请重新选择以更新）
              </p>
            )}
          </div>

          <Input
            label="详细地址"
            placeholder="街道、门牌号等"
            value={formData.detail}
            onChange={(e) => setFormData((p) => ({ ...p, detail: e.target.value }))}
          />

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isDefault}
              onChange={(e) => setFormData((p) => ({ ...p, isDefault: e.target.checked }))}
              className="w-4 h-4 text-primary rounded focus:ring-primary"
            />
            <span className="font-label-sm text-label-sm text-on-surface">设为默认地址</span>
          </label>

          {error && (
            <p className="font-caption text-caption text-error">{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              {editingId ? '保存' : '添加'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AddressPage;
