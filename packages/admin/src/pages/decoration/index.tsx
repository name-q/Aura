import React, { useState, useEffect, useCallback } from 'react';
import { Button, message, Space, Empty } from 'antd';
import {
  PlusOutlined,
  SaveOutlined,
  SendOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  DeleteOutlined,
  HolderOutlined,
} from '@ant-design/icons';
import { Image, Grid2x2, Package, Sparkles, LayoutTemplate, Navigation, Star } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { DecorationModule } from './types';
import { DEFAULT_HOME_TEMPLATE } from './types';
import AddModuleModal from './components/AddModuleModal';
import PhonePreview from './components/PhonePreview';
import HeroBannerEditor from './components/HeroBannerEditor';
import HeroBannerTextEditor from './components/HeroBannerTextEditor';
import CategoryGridEditor from './components/CategoryGridEditor';
import CategoryBarEditor from './components/CategoryBarEditor';
import NewArrivalsEditor from './components/NewArrivalsEditor';
import ProductGridEditor from './components/ProductGridEditor';
import ProductShowcaseEditor from './components/ProductShowcaseEditor';
import { getPageConfigs, createPageConfig, updatePageConfig, publishPageConfig } from '@/services/decoration';
import './index.less';

const MODULE_ICON_MAP: Record<string, React.ReactNode> = {
  hero_banner: <Image size={14} />,
  hero_banner_text: <LayoutTemplate size={14} />,
  category_grid: <Grid2x2 size={14} />,
  category_bar: <Navigation size={14} />,
  new_arrivals: <Sparkles size={14} />,
  product_grid: <Package size={14} />,
  product_showcase: <Star size={14} />,
};

const MODULE_LABEL_MAP: Record<string, string> = {
  hero_banner: 'Hero Banner',
  hero_banner_text: '图文Hero',
  category_grid: '大类精选',
  category_bar: '分类导航条',
  new_arrivals: '新品速递',
  product_grid: '商品推荐',
  product_showcase: '精选单品',
};

// 可排序模块项
interface SortableModuleItemProps {
  module: DecorationModule;
  isSelected: boolean;
  onSelect: () => void;
  onToggleVisible: () => void;
  onDelete: () => void;
}

const SortableModuleItem: React.FC<SortableModuleItemProps> = ({
  module,
  isSelected,
  onSelect,
  onToggleVisible,
  onDelete,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: module.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`module-list-item ${isSelected ? 'module-list-item-active' : ''} ${!module.visible ? 'module-list-item-hidden' : ''}`}
      onClick={onSelect}
    >
      <div className="module-list-item-left">
        <span className="module-drag-handle" {...attributes} {...listeners}>
          <HolderOutlined />
        </span>
        <span className="module-type-icon">{MODULE_ICON_MAP[module.type]}</span>
        <span className="module-title">{module.title || MODULE_LABEL_MAP[module.type]}</span>
      </div>
      <div className="module-list-item-actions">
        <Button
          type="text"
          size="small"
          icon={module.visible ? <EyeOutlined /> : <EyeInvisibleOutlined />}
          onClick={(e) => { e.stopPropagation(); onToggleVisible(); }}
        />
        <Button
          type="text"
          size="small"
          danger
          icon={<DeleteOutlined />}
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
        />
      </div>
    </div>
  );
};

const DecorationPage: React.FC = () => {
  const [modules, setModules] = useState<DecorationModule[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [pageConfigId, setPageConfigId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // 加载已有配置
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const res: any = await getPageConfigs();
      const list = res?.data?.items || res?.data || [];
      if (Array.isArray(list) && list.length > 0) {
        const config = list[0];
        setPageConfigId(config.id);
        const mods = Array.isArray(config.modules) ? config.modules : [];
        if (mods.length > 0) {
          setModules(mods);
          return;
        }
      }
    } catch {
      // 首次使用，无配置
    }
    // 无配置时使用默认模板
    setModules(DEFAULT_HOME_TEMPLATE);
  };

  const selectedModule = modules.find((m) => m.id === selectedId) || null;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setModules((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleAddModule = (module: DecorationModule) => {
    setModules((prev) => [...prev, module]);
    setSelectedId(module.id);
  };

  const handleModuleChange = useCallback((updated: DecorationModule) => {
    setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  }, []);

  const handleToggleVisible = (id: string) => {
    setModules((prev) =>
      prev.map((m) => (m.id === id ? { ...m, visible: !m.visible } : m))
    );
  };

  const handleDeleteModule = (id: string) => {
    setModules((prev) => prev.filter((m) => m.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (pageConfigId) {
        await updatePageConfig(pageConfigId, { modules });
      } else {
        const res: any = await createPageConfig({ name: '首页配置', modules });
        const id = res?.data?.id;
        if (id) setPageConfigId(id);
      }
      message.success('保存成功');
    } catch (err: any) {
      message.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      // 先保存
      if (pageConfigId) {
        await updatePageConfig(pageConfigId, { modules });
      } else {
        const res: any = await createPageConfig({ name: '首页配置', modules });
        const id = res?.data?.id;
        if (id) setPageConfigId(id);
      }
      // 再发布
      if (pageConfigId) {
        await publishPageConfig(pageConfigId);
        message.success('发布成功，C端首页已更新');
      }
    } catch (err: any) {
      message.error(err?.message || '发布失败');
    } finally {
      setPublishing(false);
    }
  };

  const renderEditor = () => {
    if (!selectedModule) {
      return (
        <div className="editor-empty">
          <Empty description="选择左侧模块进行编辑" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        </div>
      );
    }

    switch (selectedModule.type) {
      case 'hero_banner':
        return <HeroBannerEditor module={selectedModule} onChange={handleModuleChange} />;
      case 'hero_banner_text':
        return <HeroBannerTextEditor module={selectedModule} onChange={handleModuleChange} />;
      case 'category_grid':
        return <CategoryGridEditor module={selectedModule} onChange={handleModuleChange} />;
      case 'category_bar':
        return <CategoryBarEditor module={selectedModule} onChange={handleModuleChange} />;
      case 'new_arrivals':
        return <NewArrivalsEditor module={selectedModule} onChange={handleModuleChange} />;
      case 'product_grid':
        return <ProductGridEditor module={selectedModule} onChange={handleModuleChange} />;
      case 'product_showcase':
        return <ProductShowcaseEditor module={selectedModule} onChange={handleModuleChange} />;
      default:
        return null;
    }
  };

  return (
    <div className="decoration-page">
      {/* 顶部操作栏 */}
      <div className="decoration-toolbar">
        <h2 className="decoration-title">首页装修</h2>
        <Space>
          <Button icon={<SaveOutlined />} onClick={handleSave} loading={saving}>
            保存草稿
          </Button>
          <Button type="primary" icon={<SendOutlined />} onClick={handlePublish} loading={publishing}>
            发布
          </Button>
        </Space>
      </div>

      {/* 三栏布局 */}
      <div className="decoration-workspace">
        {/* 左栏 - 模块列表 */}
        <div className="decoration-left">
          <div className="module-list-header">
            <span className="module-list-label">页面结构</span>
          </div>
          <div className="module-list-body">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={modules.map((m) => m.id)} strategy={verticalListSortingStrategy}>
                {modules.map((module) => (
                  <SortableModuleItem
                    key={module.id}
                    module={module}
                    isSelected={selectedId === module.id}
                    onSelect={() => setSelectedId(module.id)}
                    onToggleVisible={() => handleToggleVisible(module.id)}
                    onDelete={() => handleDeleteModule(module.id)}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>
          <div className="module-list-footer">
            <Button type="dashed" icon={<PlusOutlined />} block onClick={() => setAddModalOpen(true)}>
              添加组件
            </Button>
          </div>
        </div>

        {/* 中栏 - 实时预览 */}
        <div className="decoration-center">
          <PhonePreview modules={modules} selectedId={selectedId} onSelect={setSelectedId} />
        </div>

        {/* 右栏 - 属性编辑 */}
        <div className="decoration-right">
          <div className="editor-panel-header">
            <span>{selectedModule ? `编辑 - ${selectedModule.title || MODULE_LABEL_MAP[selectedModule.type]}` : '属性面板'}</span>
          </div>
          <div className="editor-panel-body">
            {renderEditor()}
          </div>
        </div>
      </div>

      {/* 添加组件弹窗 */}
      <AddModuleModal open={addModalOpen} onClose={() => setAddModalOpen(false)} onAdd={handleAddModule} />
    </div>
  );
};

export default DecorationPage;
