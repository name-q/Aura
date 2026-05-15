import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Input, Tree, Button, Spin, Empty } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { getCategoryTree } from '@/services/product';
import type { DataNode } from 'antd/es/tree';

interface CategoryPickerProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (category: { id: string; name: string }) => void;
}

interface CategoryNode {
  id: string;
  name: string;
  image?: string;
  children?: CategoryNode[];
}

function buildTreeData(nodes: CategoryNode[], searchText: string): DataNode[] {
  return nodes
    .filter((node) => {
      if (!searchText) return true;
      const matchSelf = node.name.toLowerCase().includes(searchText.toLowerCase());
      const matchChildren = node.children?.some((c) =>
        c.name.toLowerCase().includes(searchText.toLowerCase()) ||
        c.children?.some((gc) => gc.name.toLowerCase().includes(searchText.toLowerCase()))
      );
      return matchSelf || matchChildren;
    })
    .map((node) => ({
      key: node.id,
      title: node.name,
      children: node.children ? buildTreeData(node.children, searchText) : undefined,
      isLeaf: !node.children?.length,
    }));
}

function flattenCategories(nodes: CategoryNode[]): { id: string; name: string }[] {
  const result: { id: string; name: string }[] = [];
  const walk = (list: CategoryNode[]) => {
    for (const node of list) {
      result.push({ id: node.id, name: node.name });
      if (node.children) walk(node.children);
    }
  };
  walk(nodes);
  return result;
}

const CategoryPicker: React.FC<CategoryPickerProps> = ({ open, onClose, onConfirm }) => {
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string>('');

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await getCategoryTree();
      const data = res?.data || res;
      const tree = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
      setCategories(tree);
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchCategories();
      setKeyword('');
      setSelectedKey(null);
      setSelectedName('');
    }
  }, [open]);

  const treeData = buildTreeData(categories, keyword);

  const handleSelect = (keys: React.Key[]) => {
    if (keys.length > 0) {
      const id = keys[0] as string;
      setSelectedKey(id);
      const flat = flattenCategories(categories);
      const found = flat.find((c) => c.id === id);
      setSelectedName(found?.name || '');
    } else {
      setSelectedKey(null);
      setSelectedName('');
    }
  };

  const handleConfirm = () => {
    if (selectedKey) {
      onConfirm({ id: selectedKey, name: selectedName });
      onClose();
    }
  };

  return (
    <Modal
      title="选择分类"
      open={open}
      onCancel={onClose}
      width={440}
      footer={[
        <Button key="cancel" onClick={onClose}>取消</Button>,
        <Button key="confirm" type="primary" onClick={handleConfirm} disabled={!selectedKey}>
          确定{selectedName ? ` - ${selectedName}` : ''}
        </Button>,
      ]}
      styles={{ body: { padding: '16px 24px', maxHeight: 450, overflow: 'hidden', display: 'flex', flexDirection: 'column' } }}
    >
      {/* 搜索 */}
      <Input
        placeholder="搜索分类名称"
        prefix={<SearchOutlined />}
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        allowClear
        style={{ marginBottom: 12 }}
      />

      {/* 分类树 */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Spin spinning={loading}>
          {treeData.length === 0 && !loading ? (
            <Empty description="暂无分类" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <Tree
              treeData={treeData}
              selectedKeys={selectedKey ? [selectedKey] : []}
              onSelect={handleSelect}
              defaultExpandAll
              blockNode
              showLine={{ showLeafIcon: false }}
            />
          )}
        </Spin>
      </div>
    </Modal>
  );
};

export default CategoryPicker;
