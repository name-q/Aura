import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Loading } from '../../../components/ui/Loading';
import { toast } from '../../../components/ui/Toast';
import { RegionPicker, type RegionValue } from '../../../components/ui/RegionPicker';
import { addressService, type AddressParams } from '../../../services/address';
import { getErrorMessage } from '../../../services/api';
import type { Address } from '../../../types';

const emptyForm: AddressParams = {
  name: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  provinceCode: '',
  cityCode: '',
  districtCode: '',
  detail: '',
  isDefault: false,
};

// ==================== 拖拽排序 Hook ====================

interface DragState {
  dragging: boolean;
  dragIndex: number;
  overIndex: number;
  startY: number;
  currentY: number;
}

function useDragSort(
  items: Address[],
  onReorder: (newItems: Address[]) => void
) {
  const [dragState, setDragState] = useState<DragState>({
    dragging: false,
    dragIndex: -1,
    overIndex: -1,
    startY: 0,
    currentY: 0,
  });
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dragStateRef = useRef(dragState);
  dragStateRef.current = dragState;

  const getItemIndexFromY = useCallback((clientY: number): number => {
    const rects = itemRefs.current.map((el) => el?.getBoundingClientRect());
    for (let i = 0; i < rects.length; i++) {
      const rect = rects[i];
      if (!rect) continue;
      const midY = rect.top + rect.height / 2;
      if (clientY < midY) return i;
    }
    return rects.length - 1;
  }, []);

  const handleDragStart = useCallback((index: number, clientY: number) => {
    setDragState({
      dragging: true,
      dragIndex: index,
      overIndex: index,
      startY: clientY,
      currentY: clientY,
    });
  }, []);

  const handleDragMove = useCallback((clientY: number) => {
    if (!dragStateRef.current.dragging) return;
    const overIndex = getItemIndexFromY(clientY);
    setDragState((prev) => ({
      ...prev,
      currentY: clientY,
      overIndex,
    }));
  }, [getItemIndexFromY]);

  const handleDragEnd = useCallback(() => {
    const { dragging, dragIndex, overIndex } = dragStateRef.current;
    if (!dragging) return;

    if (dragIndex !== overIndex) {
      const newItems = [...items];
      const [moved] = newItems.splice(dragIndex, 1);
      newItems.splice(overIndex, 0, moved);
      onReorder(newItems);
    }

    setDragState({
      dragging: false,
      dragIndex: -1,
      overIndex: -1,
      startY: 0,
      currentY: 0,
    });
  }, [items, onReorder]);

  // Mouse events
  const handleMouseDown = useCallback((index: number, e: React.MouseEvent) => {
    e.preventDefault();
    handleDragStart(index, e.clientY);
  }, [handleDragStart]);

  // Touch events
  const handleTouchStart = useCallback((index: number, e: React.TouchEvent) => {
    const touch = e.touches[0];
    handleDragStart(index, touch.clientY);
  }, [handleDragStart]);

  // Global move/end listeners
  useEffect(() => {
    if (!dragState.dragging) return;

    const onMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      handleDragMove(e.clientY);
    };
    const onMouseUp = () => handleDragEnd();
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      handleDragMove(e.touches[0].clientY);
    };
    const onTouchEnd = () => handleDragEnd();

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
    };
  }, [dragState.dragging, handleDragMove, handleDragEnd]);

  return {
    dragState,
    listRef,
    itemRefs,
    handleMouseDown,
    handleTouchStart,
  };
}

// ==================== 主组件 ====================

const AddressPage: React.FC = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AddressParams>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [reordering, setReordering] = useState(false);

  const fetchAddresses = useCallback(async () => {
    setLoading(true);
    try {
      const list = await addressService.getList();
      setAddresses(list);
    } catch (err) {
      toast.error(getErrorMessage(err, '获取地址列表失败'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  // 拖拽排序回调
  const handleReorder = useCallback(async (newItems: Address[]) => {
    const prevItems = [...addresses];
    setAddresses(newItems);
    setReordering(true);
    try {
      const ids = newItems.map((item) => item.id);
      const updatedList = await addressService.reorder(ids);
      setAddresses(updatedList);
    } catch (err) {
      // 回滚
      setAddresses(prevItems);
      toast.error(getErrorMessage(err, '排序更新失败'));
    } finally {
      setReordering(false);
    }
  }, [addresses]);

  const { dragState, listRef, itemRefs, handleMouseDown, handleTouchStart } =
    useDragSort(addresses, handleReorder);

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
      provinceCode: addr.provinceCode || '',
      cityCode: addr.cityCode || '',
      districtCode: addr.districtCode || '',
      detail: addr.detail,
      isDefault: addr.isDefault,
    });
    setModalOpen(true);
  };

  const handleRegionChange = (regionValue: RegionValue) => {
    setFormData((prev) => ({
      ...prev,
      province: regionValue.provinceName,
      city: regionValue.cityName,
      district: regionValue.districtName,
      provinceCode: regionValue.provinceCode,
      cityCode: regionValue.cityCode,
      districtCode: regionValue.districtCode,
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.phone.trim() || !formData.detail.trim()) {
      toast.warning('请填写完整的地址信息');
      return;
    }
    if (!formData.province || !formData.city || !formData.district) {
      toast.warning('请选择省/市/区');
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
    } catch (err) {
      toast.error(getErrorMessage(err, editingId ? '更新地址失败' : '添加地址失败'));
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
    } catch (err) {
      toast.error(getErrorMessage(err, '删除地址失败'));
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await addressService.setDefault(id);
      toast.success('已设为默认地址');
      fetchAddresses();
    } catch (err) {
      toast.error(getErrorMessage(err, '设置默认地址失败'));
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

      {addresses.length > 1 && (
        <p className="font-caption text-caption text-on-surface-variant">
          <Icon name="drag_indicator" size={14} className="inline-block mr-1 align-text-bottom" />
          拖拽左侧手柄可调整地址顺序
        </p>
      )}

      <div ref={listRef} className="flex flex-col gap-4">
        {addresses.length === 0 ? (
          <div className="text-center py-16 text-on-surface-variant bg-surface-container-lowest border border-surface-variant rounded-lg">
            <Icon name="location_off" size={48} className="mx-auto mb-4 text-outline" />
            <p className="font-body-md text-body-md">暂无收货地址</p>
          </div>
        ) : (
          addresses.map((addr, index) => {
            const isDragging = dragState.dragging && dragState.dragIndex === index;
            const isOver = dragState.dragging && dragState.overIndex === index && dragState.dragIndex !== index;

            return (
              <div
                key={addr.id}
                ref={(el) => { itemRefs.current[index] = el; }}
                className={`
                  bg-surface-container-lowest p-4 md:p-6 border rounded-lg
                  flex items-stretch gap-3 transition-all duration-150
                  ${isDragging ? 'opacity-50 scale-[0.98] border-primary shadow-lg z-10' : 'border-surface-variant'}
                  ${isOver ? 'border-primary border-dashed' : ''}
                  ${reordering ? 'pointer-events-none' : ''}
                `}
              >
                {/* 拖拽手柄 */}
                {addresses.length > 1 && (
                  <div
                    className="flex items-center cursor-grab active:cursor-grabbing touch-none select-none text-outline hover:text-primary transition-colors"
                    onMouseDown={(e) => handleMouseDown(index, e)}
                    onTouchStart={(e) => handleTouchStart(index, e)}
                    aria-label="拖拽排序"
                    role="button"
                    tabIndex={0}
                  >
                    <Icon name="drag_indicator" size={24} />
                  </div>
                )}

                {/* 地址内容 */}
                <div className="flex-1 flex flex-col md:flex-row justify-between gap-3">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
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
                  <div className="flex items-center gap-4 shrink-0">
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
              </div>
            );
          })
        )}
      </div>

      {/* Address Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? '编辑地址' : '新增地址'}
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

          {/* 省市区三级联动 */}
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm text-on-surface">所在地区</label>
            <RegionPicker
              value={{
                provinceCode: formData.provinceCode || '',
                provinceName: formData.province,
                cityCode: formData.cityCode || '',
                cityName: formData.city,
                districtCode: formData.districtCode || '',
                districtName: formData.district,
              }}
              onChange={handleRegionChange}
            />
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
          <div className="flex justify-end gap-3 mt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? '保存中...' : '保存'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AddressPage;
