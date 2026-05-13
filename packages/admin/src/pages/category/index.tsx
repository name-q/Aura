import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Tree, Button, Space, Card, message, Modal, Form, Input, Switch, Upload } from 'antd';
import { Plus, Edit3, Trash2, FolderTree, GripVertical, Image as ImageIcon } from 'lucide-react';
import { getCategories, getCategoryTree, createCategory, updateCategory, deleteCategory, reorderCategories, uploadImage, type Category } from '@/services/product';
import IconPicker from '@/components/IconPicker';
import * as LucideIcons from 'lucide-react';
import type { DataNode } from 'antd/es/tree';
import type { UploadFile, UploadProps } from 'antd/es/upload';
import './index.less';

const MAX_DEPTH = 3;
const MAX_NAME_LENGTH = 50;

const CategoryList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [treeData, setTreeData] = useState<Category[]>([]);
  const [flatData, setFlatData] = useState<Category[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [parentIdForAdd, setParentIdForAdd] = useState<string | undefined>();
  const [imageUrl, setImageUrl] = useState<string>('');
  const [uploading, setUploading] = useState(false);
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
      const allIds = flatRes.data.map((c: Category) => c.id);
      setExpandedKeys(allIds);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  /** 计算某个节点的深度 */
  const getNodeDepth = useCallback((nodeId: string, data: Category[]): number => {
    const findDepth = (cats: Category[], depth: number): number => {
      for (const cat of cats) {
        if (cat.id === nodeId) return depth;
        if (cat.children && cat.children.length > 0) {
          const found = findDepth(cat.children, depth + 1);
          if (found > 0) return found;
        }
      }
      return 0;
    };
    return findDepth(data, 1);
  }, []);

  // Convert to antd Tree DataNode format with drag support
  const antTreeData: DataNode[] = useMemo(() => {
    const convert = (cats: Category[], depth: number = 1): DataNode[] =>
      cats.map((cat) => ({
        key: cat.id,
        title: (
          <div className="tree-node-content">
            <span className="tree-node-drag-handle">
              <GripVertical size={12} />
            </span>
            {cat.image ? (
              <span className="tree-node-image">
                <img src={cat.image} alt={cat.name} />
              </span>
            ) : (
              <span className="tree-node-icon">
                {renderIcon(cat.icon)}
              </span>
            )}
            <span className="tree-node-name">{cat.name}</span>
            <span className="tree-node-meta">
              {!cat.status && <span className="status-badge disabled">已禁用</span>}
            </span>
            <Space size={4} className="tree-node-actions">
              {depth < MAX_DEPTH && (
                <button className="tree-action-btn" onClick={(e) => { e.stopPropagation(); openAdd(cat.id); }} title="添加子分类">
                  <Plus size={13} />
                </button>
              )}
              <button className="tree-action-btn" onClick={(e) => { e.stopPropagation(); openEdit(cat); }} title="编辑">
                <Edit3 size={13} />
              </button>
              <button className="tree-action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(cat.id); }} title="删除">
                <Trash2 size={13} />
              </button>
            </Space>
          </div>
        ),
        children: cat.children && cat.children.length > 0 ? convert(cat.children, depth + 1) : undefined,
      }));
    return convert(treeData);
  }, [treeData]);

  /** 拖拽排序处理 */
  const handleDrop = async (info: any) => {
    const dropKey = info.node.key;
    const dragKey = info.dragNode.key;
    const dropPos = info.node.pos.split('-');
    const dropPosition = info.dropPosition - Number(dropPos[dropPos.length - 1]);

    // 深拷贝树数据
    const data = JSON.parse(JSON.stringify(treeData));

    // 找到拖拽节点并从原位置移除
    let dragObj: Category | null = null;
    const loop = (items: Category[], key: string, callback: (item: Category, index: number, arr: Category[]) => void) => {
      for (let i = 0; i < items.length; i++) {
        if (items[i].id === key) {
          callback(items[i], i, items);
          return;
        }
        if (items[i].children) {
          loop(items[i].children!, key, callback);
        }
      }
    };

    loop(data, dragKey, (item, index, arr) => {
      arr.splice(index, 1);
      dragObj = item;
    });

    if (!dragObj) return;

    // 计算拖拽节点的子树深度
    const getMaxDepth = (node: Category): number => {
      if (!node.children || node.children.length === 0) return 1;
      return 1 + Math.max(...node.children.map(getMaxDepth));
    };
    const dragSubtreeDepth = getMaxDepth(dragObj);

    if (info.dropToGap) {
      // 放在同级
      let targetParentId: string | undefined;
      let targetArr: Category[] = data;

      // 找到目标节点的父级
      const findParent = (items: Category[], key: string, parent?: Category): Category | undefined => {
        for (const item of items) {
          if (item.id === key) return parent;
          if (item.children) {
            const found = findParent(item.children, key, item);
            if (found !== undefined) return found;
          }
        }
        return undefined;
      };

      const targetParent = findParent(data, dropKey);
      if (targetParent) {
        targetParentId = targetParent.id;
        targetArr = targetParent.children!;
      }

      // 计算目标深度
      const targetDepth = targetParent ? getNodeDepth(targetParent.id, data) + 1 : 1;
      if (targetDepth - 1 + dragSubtreeDepth > MAX_DEPTH) {
        message.error('移动后层级超过3级限制');
        return;
      }

      // 插入到目标位置
      let dropIdx = targetArr.findIndex((item) => item.id === dropKey);
      if (dropPosition === 1) dropIdx++;
      (dragObj as Category).parentId = targetParentId || undefined;
      targetArr.splice(dropIdx, 0, dragObj);
    } else {
      // 放入目标节点内部（作为子节点）
      const targetDepth = getNodeDepth(dropKey, data);
      if (targetDepth + dragSubtreeDepth > MAX_DEPTH) {
        message.error('移动后层级超过3级限制');
        return;
      }

      loop(data, dropKey, (item) => {
        item.children = item.children || [];
        (dragObj as Category).parentId = item.id;
        item.children.unshift(dragObj!);
      });
    }

    setTreeData(data);

    // 收集所有需要更新排序的节点
    const collectSortUpdates = (items: Category[]): { id: string; sort: number }[] => {
      const updates: { id: string; sort: number }[] = [];
      items.forEach((item, index) => {
        updates.push({ id: item.id, sort: index });
        if (item.children && item.children.length > 0) {
          updates.push(...collectSortUpdates(item.children));
        }
      });
      return updates;
    };

    const sortUpdates = collectSortUpdates(data);

    try {
      // 更新拖拽节点的 parentId
      await updateCategory((dragObj as Category).id, {
        parentId: (dragObj as Category).parentId || null,
      });
      // 批量更新排序
      await reorderCategories(sortUpdates);
      message.success('排序已更新');
      fetchData();
    } catch (e: any) {
      message.error(e.message || '排序更新失败');
      fetchData();
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        parentId: parentIdForAdd || values.parentId || null,
        image: imageUrl || null,
      };
      // 移除 fileList 字段（Upload 组件产生的）
      delete payload.fileList;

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
      setParentIdForAdd(undefined);
      setImageUrl('');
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
    setParentIdForAdd(undefined);
    setImageUrl(record.image || '');
    form.setFieldsValue({
      name: record.name,
      icon: record.icon,
      status: record.status,
    });
    setModalVisible(true);
  };

  const openAdd = (parentId?: string) => {
    setEditingId(null);
    setParentIdForAdd(parentId);
    setImageUrl('');
    form.resetFields();
    form.setFieldsValue({ status: true });
    setModalVisible(true);
  };

  /** 获取父级分类名称路径 */
  const getParentPath = (parentId?: string): string => {
    if (!parentId) return '一级分类';
    const findPath = (cats: Category[], targetId: string, path: string[]): string[] | null => {
      for (const cat of cats) {
        if (cat.id === targetId) return [...path, cat.name];
        if (cat.children) {
          const found = findPath(cat.children, targetId, [...path, cat.name]);
          if (found) return found;
        }
      }
      return null;
    };
    const path = findPath(treeData, parentId, []);
    return path ? path.join(' / ') : '一级分类';
  };

  /** 图片上传处理 */
  const handleUpload: UploadProps['customRequest'] = async (options) => {
    const { file, onSuccess, onError } = options;
    setUploading(true);
    try {
      const res: any = await uploadImage(file as File);
      setImageUrl(res.data.url);
      onSuccess?.(res.data);
    } catch (e: any) {
      onError?.(e);
      message.error('图片上传失败');
    } finally {
      setUploading(false);
    }
  };

  const uploadFileList: UploadFile[] = imageUrl
    ? [{ uid: '-1', name: 'image', status: 'done', url: imageUrl }]
    : [];

  return (
    <Card bordered={false} className="category-page">
      <div className="category-header">
        <div className="category-title">
          <FolderTree size={20} />
          <h3>分类管理</h3>
          <span className="category-count">{flatData.length} 个分类</span>
          <span className="category-hint">拖拽节点可调整排序和层级</span>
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
            draggable={{ icon: false, nodeDraggable: () => true }}
            onDrop={handleDrop}
          />
        )}
      </div>

      <Modal
        title={editingId ? '编辑分类' : '新增分类'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => { setModalVisible(false); form.resetFields(); setEditingId(null); setParentIdForAdd(undefined); setImageUrl(''); }}
        okText="保存"
        cancelText="取消"
        confirmLoading={uploading}
      >
        <Form form={form} layout="vertical">
          {!editingId && parentIdForAdd && (
            <div className="parent-path-info">
              <span className="label">父级：</span>
              <span className="path">{getParentPath(parentIdForAdd)}</span>
            </div>
          )}
          <Form.Item
            name="name"
            label="分类名称"
            rules={[
              { required: true, message: '请输入分类名称' },
              { max: MAX_NAME_LENGTH, message: `分类名称不能超过${MAX_NAME_LENGTH}个字符` },
            ]}
          >
            <Input placeholder="分类名称" maxLength={MAX_NAME_LENGTH} showCount />
          </Form.Item>
          <Form.Item name="icon" label="图标">
            <IconPicker />
          </Form.Item>
          <Form.Item label="分类图片">
            <Upload
              accept=".png,.jpg,.jpeg"
              listType="picture-card"
              fileList={uploadFileList}
              customRequest={handleUpload}
              onRemove={() => { setImageUrl(''); }}
              maxCount={1}
            >
              {!imageUrl && (
                <div className="upload-placeholder">
                  <ImageIcon size={20} />
                  <span>上传图片</span>
                </div>
              )}
            </Upload>
            <div className="upload-hint">支持 PNG/JPG/JPEG 格式</div>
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

export default CategoryList;
