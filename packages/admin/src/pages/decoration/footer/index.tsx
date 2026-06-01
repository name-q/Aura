import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Button,
  Input,
  Switch,
  message,
  Popconfirm,
  Empty,
  Spin,
  Space,
  Typography,
} from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  HolderOutlined,
  FileTextOutlined,
  FolderOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import RichEditor from '@/components/RichEditor';
import {
  getFooterCategories,
  createFooterCategory,
  updateFooterCategory,
  deleteFooterCategory,
  sortFooterCategories,
  createFooterArticle,
  updateFooterArticle,
  deleteFooterArticle,
  sortFooterArticles,
  getFooterConfig,
  updateFooterConfig,
  type FooterCategory,
  type FooterArticle,
} from '@/services/footer';
import './index.less';

const { Title } = Typography;

// ==================== 可拖拽分类项 ====================
const SortableCategoryItem: React.FC<{
  category: FooterCategory;
  isActive: boolean;
  editingId: string | null;
  editingName: string;
  onSelect: (cat: FooterCategory) => void;
  onStartEdit: (cat: FooterCategory) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onEditingNameChange: (v: string) => void;
  onDelete: (id: string) => void;
  onAddArticle: (catId: string) => void;
}> = ({
  category,
  isActive,
  editingId,
  editingName,
  onSelect,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onEditingNameChange,
  onDelete,
  onAddArticle,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: category.id,
  });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`footer-category-item ${isActive ? 'active' : ''}`}
      onClick={() => onSelect(category)}
    >
      <div className="category-header">
        <span className="drag-handle" {...attributes} {...listeners}>
          <HolderOutlined />
        </span>
        {editingId === category.id ? (
          <Input
            size="small"
            value={editingName}
            onChange={(e) => onEditingNameChange(e.target.value)}
            onPressEnter={onSaveEdit}
            onKeyDown={(e) => { if (e.key === "Escape") onCancelEdit(); }}
            onBlur={onSaveEdit}
            onClick={(e) => e.stopPropagation()}
            autoFocus
            style={{ flex: 1 }}
          />
        ) : (
          <>
            <FolderOutlined className="category-icon" />
            <span className="category-name">{category.name}</span>
            <span className="article-count">{category.articles?.length || 0}</span>
          </>
        )}
        <Space size={4} className="category-actions" onClick={(e) => e.stopPropagation()}>
          <Button
            type="text"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => onAddArticle(category.id)}
            title="添加文章"
          />
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => onStartEdit(category)}
            title="编辑名称"
          />
          <Popconfirm
            title="删除分类"
            description="将同时删除该分类下所有文章，确定删除？"
            onConfirm={() => onDelete(category.id)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" size="small" icon={<DeleteOutlined />} danger title="删除" />
          </Popconfirm>
        </Space>
      </div>
    </div>
  );
};

// ==================== 可拖拽文章项 ====================
const SortableArticleItem: React.FC<{
  article: FooterArticle;
  isActive: boolean;
  onSelect: (article: FooterArticle) => void;
  onDelete: (id: string) => void;
}> = ({ article, isActive, onSelect, onDelete }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: article.id,
  });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`footer-article-item ${isActive ? 'active' : ''}`}
      onClick={() => onSelect(article)}
    >
      <span className="drag-handle" {...attributes} {...listeners}>
        <HolderOutlined />
      </span>
      <FileTextOutlined className="article-icon" />
      <span className="article-title">{article.title}</span>
      {!article.showInFooter && <span className="hidden-badge">隐藏</span>}
      <Popconfirm
        title="确定删除该文章？"
        onConfirm={(e) => {
          e?.stopPropagation();
          onDelete(article.id);
        }}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <Button
          type="text"
          size="small"
          icon={<DeleteOutlined />}
          danger
          className="article-delete"
          onClick={(e) => e.stopPropagation()}
        />
      </Popconfirm>
    </div>
  );
};

// ==================== 主页面 ====================
const FooterManagement: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<FooterCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<FooterCategory | null>(null);
  const [activeArticle, setActiveArticle] = useState<FooterArticle | null>(null);

  // 分类编辑状态
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');

  // 文章编辑表单
  const [articleTitle, setArticleTitle] = useState('');
  const [articleSlug, setArticleSlug] = useState('');
  const [articleContent, setArticleContent] = useState('');
  const [articleShowInFooter, setArticleShowInFooter] = useState(true);

  // 页脚标题配置
  const [footerTitle, setFooterTitle] = useState('');
  const [footerSubtitle, setFooterSubtitle] = useState('');
  const [configSaving, setConfigSaving] = useState(false);
  // 标记是否有未保存的修改
  const [dirty, setDirty] = useState(false);
  // 加载文章内容期间忽略 RichEditor 的 onChange，防止误报 dirty
  const isLoadingRef = useRef(false);





  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  // 加载数据
  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getFooterCategories();
      const data = res.data?.data || res.data || [];
      setCategories(data);
      return data;
    } catch {
      message.error('加载失败');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // 加载页脚配置
  const fetchFooterConfig = useCallback(async () => {
    try {
      const res = await getFooterConfig();
      const data = res.data?.data || res.data || {};
      setFooterTitle(data.title || '');
      setFooterSubtitle(data.subtitle || '');
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    fetchCategories();
    fetchFooterConfig();
  }, [fetchCategories, fetchFooterConfig]);
  // 选中分类
  const handleSelectCategory = (cat: FooterCategory) => {
    if (dirty) {
      if (!window.confirm('有未保存的修改，确定切换？')) return;
    }
    setActiveCategory(cat);
    setActiveArticle(null);
    setDirty(false);
    setTimeout(() => { isLoadingRef.current = false; }, 100);
    clearArticleForm();
  };

  // 选中文章
  const handleSelectArticle = (article: FooterArticle) => {
    if (dirty) {
      if (!window.confirm('有未保存的修改，确定切换？')) return;
    }
    isLoadingRef.current = true;
    setActiveArticle(article);
    setArticleTitle(article.title);
    setArticleSlug(article.slug);
    setArticleContent(article.content || '');
    setArticleShowInFooter(article.showInFooter);
    setDirty(false);
    setTimeout(() => { isLoadingRef.current = false; }, 100);
  };

  const clearArticleForm = () => {
    setArticleTitle('');
    setArticleSlug('');
    setArticleContent('');
    setArticleShowInFooter(true);
  };

  // ==================== 分类操作 ====================
  const handleAddCategory = async () => {
    try {
      await createFooterCategory({ name: '新分类' });
      const data = await fetchCategories();
      // 选中新创建的分类（最后一个）
      if (data.length > 0) {
        const newCat = data[data.length - 1];
        setActiveCategory(newCat);
        setEditingCategoryId(newCat.id);
        setEditingCategoryName(newCat.name);
      }
    } catch (e: any) {
      message.error(e.response?.data?.message || '创建失败');
    }
  };

  const handleStartEditCategory = (cat: FooterCategory) => {
    setEditingCategoryId(cat.id);
    setEditingCategoryName(cat.name);
  };

  const handleSaveEditCategory = async () => {
    if (!editingCategoryId || !editingCategoryName.trim()) {
      setEditingCategoryId(null);
      return;
    }
    try {
      await updateFooterCategory(editingCategoryId, { name: editingCategoryName.trim() });
      await fetchCategories();
      message.success('已保存');
    } catch (e: any) {
      message.error(e.response?.data?.message || '保存失败');
    }
    setEditingCategoryId(null);
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await deleteFooterCategory(id);
      if (activeCategory?.id === id) {
        setActiveCategory(null);
        setActiveArticle(null);
        clearArticleForm();
      }
      await fetchCategories();
      message.success('已删除');
    } catch (e: any) {
      message.error(e.response?.data?.message || '删除失败');
    }
  };

  const handleCategorySortEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = categories.findIndex((c) => c.id === active.id);
    const newIndex = categories.findIndex((c) => c.id === over.id);
    const newOrder = arrayMove(categories, oldIndex, newIndex);
    setCategories(newOrder);
    try {
      await sortFooterCategories(newOrder.map((c) => c.id));
    } catch {
      message.error('排序失败');
      fetchCategories();
    }
  };

  // ==================== 文章操作 ====================
  const handleAddArticle = async (categoryId: string) => {
    try {
      await createFooterArticle({
        categoryId,
        title: '新文章',
        slug: `article-${Date.now()}`,
        content: '',
        showInFooter: true,
      });
      const data = await fetchCategories();
      // 选中新文章
      const cat = data.find((c: FooterCategory) => c.id === categoryId);
      if (cat) {
        setActiveCategory(cat);
        const newArticle = cat.articles?.[cat.articles.length - 1];
        if (newArticle) {
          handleSelectArticle(newArticle as any);
        }
      }
      message.success('已创建');
    } catch (e: any) {
      message.error(e.response?.data?.message || '创建失败');
    }
  };

  const handleDeleteArticle = async (id: string) => {
    try {
      await deleteFooterArticle(id);
      if (activeArticle?.id === id) {
        setActiveArticle(null);
        clearArticleForm();
        setDirty(false);
    setTimeout(() => { isLoadingRef.current = false; }, 100);
      }
      await fetchCategories();
      message.success('已删除');
    } catch (e: any) {
      message.error(e.response?.data?.message || '删除失败');
    }
  };

  const handleSaveArticle = async () => {
    if (!activeArticle) return;
    if (!articleTitle.trim()) {
      message.warning('标题不能为空');
      return;
    }
    if (!articleSlug.trim()) {
      message.warning('URL Slug 不能为空');
      return;
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(articleSlug)) {
      message.warning('Slug 只允许英文小写、数字和连字符');
      return;
    }
    setSaving(true);
    try {
      await updateFooterArticle(activeArticle.id, {
        title: articleTitle.trim(),
        slug: articleSlug.trim(),
        content: articleContent,
        showInFooter: articleShowInFooter,
      });
      setDirty(false);
    setTimeout(() => { isLoadingRef.current = false; }, 100);
      await fetchCategories();
      message.success('保存成功');
    } catch (e: any) {
      message.error(e.response?.data?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleArticleSortEnd = async (event: DragEndEvent) => {
    if (!activeCategory) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const articles = activeCategory.articles || [];
    const oldIndex = articles.findIndex((a) => a.id === active.id);
    const newIndex = articles.findIndex((a) => a.id === over.id);
    const newOrder = arrayMove(articles, oldIndex, newIndex);
    // 乐观更新
    setActiveCategory({ ...activeCategory, articles: newOrder });
    setCategories((prev) =>
      prev.map((c) => (c.id === activeCategory.id ? { ...c, articles: newOrder } : c))
    );
    try {
      await sortFooterArticles(newOrder.map((a) => a.id));
    } catch {
      message.error('排序失败');
      fetchCategories();
    }
  };

  // 当前分类的文章列表
  const currentArticles = activeCategory?.articles || [];

  // 保存页脚标题配置
  const handleSaveFooterConfig = async () => {
    setConfigSaving(true);
    try {
      await updateFooterConfig({ title: footerTitle, subtitle: footerSubtitle });
      message.success('页脚配置已保存');
    } catch (e: any) {
      message.error(e.response?.data?.message || '保存失败');
    } finally {
      setConfigSaving(false);
    }
  };

  return (
    <div className="footer-management">
      {/* 左栏 */}
      <div className="footer-left">
        <div className="left-header">
          <Title level={5} style={{ margin: 0 }}>页脚文章</Title>
          <Button type="primary" size="small" icon={<PlusOutlined />} onClick={handleAddCategory}>
            新增分类
          </Button>
        </div>

        {/* 页脚标题配置 */}
        <div className="footer-config-section">
          <div className="config-item">
            <label>页脚标题</label>
            <Input
              value={footerTitle}
              onChange={(e) => setFooterTitle(e.target.value)}
              placeholder="如：Aura (灵光)"
              size="small"
            />
          </div>
          <div className="config-item">
            <label>页脚副标题</label>
            <Input.TextArea
              value={footerSubtitle}
              onChange={(e) => setFooterSubtitle(e.target.value)}
              placeholder="如：为您提供高品质、极简的办公设备与数字体验。"
              autoSize={{ minRows: 2, maxRows: 4 }}
              size="small"
            />
          </div>
          <Button
            type="primary"
            size="small"
            icon={<SaveOutlined />}
            loading={configSaving}
            onClick={handleSaveFooterConfig}
            block
          >
            保存页脚配置
          </Button>
        </div>

        <Spin spinning={loading}>
          {categories.length === 0 && !loading ? (
            <Empty description="暂无分类" style={{ marginTop: 40 }} />
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleCategorySortEnd}>
              <SortableContext items={categories.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                <div className="category-list">
                  {categories.map((cat) => (
                    <div key={cat.id}>
                      <SortableCategoryItem
                        category={cat}
                        isActive={activeCategory?.id === cat.id}
                        editingId={editingCategoryId}
                        editingName={editingCategoryName}
                        onSelect={handleSelectCategory}
                        onStartEdit={handleStartEditCategory}
                        onSaveEdit={handleSaveEditCategory}
                        onCancelEdit={() => setEditingCategoryId(null)}
                        onEditingNameChange={setEditingCategoryName}
                        onDelete={handleDeleteCategory}
                        onAddArticle={handleAddArticle}
                      />
                      {/* 展开当前分类的文章列表 */}
                      {activeCategory?.id === cat.id && currentArticles.length > 0 && (
                        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleArticleSortEnd}>
                          <SortableContext items={currentArticles.map((a) => a.id)} strategy={verticalListSortingStrategy}>
                            <div className="article-list">
                              {currentArticles.map((article) => (
                                <SortableArticleItem
                                  key={article.id}
                                  article={article as any}
                                  isActive={activeArticle?.id === article.id}
                                  onSelect={handleSelectArticle as any}
                                  onDelete={handleDeleteArticle}
                                />
                              ))}
                            </div>
                          </SortableContext>
                        </DndContext>
                      )}
                    </div>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </Spin>
      </div>

      {/* 右栏 - 文章编辑器 */}
      <div className="footer-right">
        {activeArticle ? (
          <div className="article-editor">
            <div className="editor-header">
              <Title level={5} style={{ margin: 0 }}>编辑文章</Title>
              <Button
                type="primary"
                icon={<SaveOutlined />}
                loading={saving}
                onClick={handleSaveArticle}
              >
                保存
              </Button>
            </div>

            <div className="editor-form">
              <div className="form-item">
                <label>文章标题</label>
                <Input
                  value={articleTitle}
                  onChange={(e) => { setArticleTitle(e.target.value); setDirty(true); }}
                  placeholder="输入文章标题"
                />
              </div>

              <div className="form-item">
                <label>URL Slug</label>
                <Input
                  value={articleSlug}
                  onChange={(e) => { setArticleSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); setDirty(true); }}
                  placeholder="about-us"
                  addonBefore="/pages/"
                />
              </div>

              <div className="form-item form-item-switch">
                <label>在页脚显示</label>
                <Switch
                  checked={articleShowInFooter}
                  onChange={(v) => { setArticleShowInFooter(v); setDirty(true); }}
                />
              </div>

              <div className="form-item form-item-editor">
                <label>文章内容</label>
                <RichEditor
                  value={articleContent}
                  onChange={(html) => { setArticleContent(html); if (isLoadingRef.current) { return; } setDirty(true); }}
                  placeholder="输入文章内容..."
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="editor-empty">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={activeCategory ? '选择或新建一篇文章开始编辑' : '选择一个分类查看文章'}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default FooterManagement;
