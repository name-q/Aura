import React, { useState, useEffect, useMemo } from 'react';
import { Tree, Button, Space, Card, message, Modal, Form, Input, InputNumber, Switch, Cascader } from 'antd';
import { Plus, Edit3, Trash2, FolderTree } from 'lucide-react';
import { getCategories, getCategoryTree, createCategory, updateCategory, deleteCategory, type Category } from '@/services/product';
import IconPicker from '@/components/IconPicker';
import * as LucideIcons from 'lucide-react';
import type { DataNode } from 'antd/es/tree';
import './index.less';

const CategoryList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [treeData, setTreeData] = useState<Category[]>([]);
  const [flatData, setFlatData] = useState<Category[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [treeRes, flatRes]: any[] = await Promise.all([
        getCategoryTree(),
        getCategories(),
      ]);
      setTreeData(treeRes.data);
      setFlatData(flatRes.data);
      // Auto-expand all
      const allIds = flatRes.data.map((c: Category) => c.id);
      setExpandedKeys(allIds);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Convert to antd Tree DataNode format
  const antTreeData: DataNode[] = useMemo(() => {
    const convert = (cats: Category[]): DataNode[] =>
      cats.map((cat) => ({
        key: cat.id,
        title: (
          <div className="tree-node-content">
            <span className="tree-node-icon">
              {renderIcon(cat.icon)}
            </span>
            <span className="tree-node-name">{cat.name}</span>
            <span className="tree-node-meta">
              {!cat.status && <span className="status-badge disabled">已禁用</span>}
              <span className="sort-badge">#{cat.sort}</span>
            </span>
            <Space size={4} className="tree-node-actions">
              <button className="tree-action-btn" onClick={(e) => { e.stopPropagation(); openAdd(cat.id); }} title="添加子分类">
                <Plus size={13} />
              </button>
              <button className="tree-action-btn" onClick={(e) => { e.stopPropagation(); openEdit(cat); }} title="编辑">
                <Edit3 size={13} />
              </button>
              <button className="tree-action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(cat.id); }} title="删除">
                <Trash2 size={13} />
              </button>
            </Space>
          </div>
        ),
        children: cat.children && cat.children.length > 0 ? convert(cat.children) : undefined,
      }));
    return convert(treeData);
  }, [treeData]);

  // Cascader options for parent selection (exclude self and descendants)
  const parentOptions = useMemo(() => {
    const convert = (cats: Category[], excludeId?: string): any[] =>
      cats
        .filter((c) => c.id !== excludeId)
        .map((cat) => ({
          value: cat.id,
          label: cat.name,
          children: cat.children && cat.children.length > 0
            ? convert(cat.children, excludeId)
            : undefined,
        }));
    return convert(treeData, editingId || undefined);
  }, [treeData, editingId]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      // Cascader returns array, we need the last value
      const parentId = values.parentId
        ? (Array.isArray(values.parentId) ? values.parentId[values.parentId.length - 1] : values.parentId)
        : null;

      const payload = { ...values, parentId };

      if (editingId) {
        await updateCategory(editingId, payload);
        message.success('更新成功');
      } else {
        await createCategory(payload);
        message.success('创建成功');
      }
      setModalVisible(false);
      form.resetFields();
      setEditingId(null);
      fetchData();
    } catch (e: any) {
      if (!e.errorFields) message.error(e.message);
    }
  };

  const handleDelete = async (id: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '删除后不可恢复，确定要删除该分类吗？',
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        try {
          await deleteCategory(id);
          message.success('删除成功');
          fetchData();
        } catch (e: any) {
          message.error(e.message);
        }
      },
    });
  };

  const openEdit = (record: Category) => {
    setEditingId(record.id);
    // Find parent path for cascader
    const parentPath = findParentPath(treeData, record.parentId || '');
    form.setFieldsValue({
      ...record,
      parentId: parentPath.length > 0 ? parentPath : undefined,
    });
    setModalVisible(true);
  };

  const openAdd = (parentId?: string) => {
    setEditingId(null);
    form.resetFields();
    if (parentId) {
      const parentPath = findParentPath(treeData, parentId);
      // Include the parentId itself
      form.setFieldsValue({ parentId: [...parentPath, parentId].filter(Boolean) });
    }
    setModalVisible(true);
  };

  return (
    <Card bordered={false} className="category-page">
      <div className="category-header">
        <div className="category-title">
          <FolderTree size={20} />
          <h3>分类管理</h3>
          <span className="category-count">{flatData.length} 个分类</span>
        </div>
        <Button
          type="primary"
          icon={<Plus size={14} />}
          onClick={() => openAdd()}
        >
          新增分类
        </Button>
      </div>

      <div className="category-tree-wrapper">
        {loading ? (
          <div className="tree-loading">加载中...</div>
        ) : treeData.length === 0 ? (
          <div className="tree-empty">暂无分类，点击上方按钮创建</div>
        ) : (
          <Tree
            treeData={antTreeData}
            expandedKeys={expandedKeys}
            onExpand={(keys) => setExpandedKeys(keys)}
            showLine={{ showLeafIcon: false }}
            blockNode
            selectable={false}
          />
        )}
      </div>

      <Modal
        title={editingId ? '编辑分类' : '新增分类'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => { setModalVisible(false); form.resetFields(); setEditingId(null); }}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="parentId" label="父级分类">
            <Cascader
              options={parentOptions}
              placeholder="选择父级分类（留空为一级分类）"
              changeOnSelect
              allowClear
            />
          </Form.Item>
          <Form.Item name="name" label="分类名称" rules={[{ required: true, message: '请输入分类名称' }]}>
            <Input placeholder="分类名称" />
          </Form.Item>
          <Form.Item name="icon" label="图标">
            <IconPicker />
          </Form.Item>
          <Form.Item name="sort" label="排序" initialValue={0}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="启用" valuePropName="checked" initialValue={true}>
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

// Helper: render lucide icon by name
function renderIcon(iconName: string | undefined) {
  if (!iconName) return <span style={{ color: '#ccc', fontSize: 12 }}>○</span>;
  const IconComponent = (LucideIcons as any)[iconName];
  if (IconComponent) {
    return <IconComponent size={16} />;
  }
  return <span style={{ color: '#999', fontSize: 12 }}>{iconName}</span>;
}

// Helper: find parent path (array of ancestor IDs) for cascader
function findParentPath(tree: Category[], targetId: string, path: string[] = []): string[] {
  for (const node of tree) {
    if (node.id === targetId) return path;
    if (node.children && node.children.length > 0) {
      const result = findParentPath(node.children, targetId, [...path, node.id]);
      if (result.length > 0 || node.children.some((c) => c.id === targetId)) {
        return node.children.some((c) => c.id === targetId) ? [...path, node.id] : result;
      }
    }
  }
  return [];
}

export default CategoryList;
