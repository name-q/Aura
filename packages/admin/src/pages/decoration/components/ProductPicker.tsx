import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Input, List, Avatar, Checkbox, Button, Spin, Empty, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { getProducts, type Product } from '@/services/product';

interface ProductPickerProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (products: { id: string; name: string; image?: string; price?: number }[]) => void;
  multiple?: boolean;
  selectedIds?: string[];
}

const ProductPicker: React.FC<ProductPickerProps> = ({
  open,
  onClose,
  onConfirm,
  multiple = false,
  selectedIds = [],
}) => {
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Map<string, Product>>(new Map());
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchProducts = useCallback(async (search: string, p: number) => {
    setLoading(true);
    try {
      const res: any = await getProducts({ keyword: search, page: p, pageSize: 10 });
      const data = res?.data || res;
      const list = Array.isArray(data?.items) ? data.items : Array.isArray(data?.list) ? data.list : [];
      setProducts(list);
      setTotal(data?.total || data?.pagination?.total || list.length);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchProducts('', 1);
      // 初始化已选
      const initMap = new Map<string, Product>();
      selectedIds.forEach((id) => initMap.set(id, { id, name: '' } as any));
      setSelected(initMap);
      setKeyword('');
      setPage(1);
    }
  }, [open]);

  const handleSearch = () => {
    setPage(1);
    fetchProducts(keyword, 1);
  };

  const handlePageChange = (p: number) => {
    setPage(p);
    fetchProducts(keyword, p);
  };

  const toggleSelect = (product: Product) => {
    const newSelected = new Map(selected);
    if (multiple) {
      if (newSelected.has(product.id)) {
        newSelected.delete(product.id);
      } else {
        newSelected.set(product.id, product);
      }
    } else {
      newSelected.clear();
      newSelected.set(product.id, product);
    }
    setSelected(newSelected);
  };

  const handleConfirm = () => {
    const result = Array.from(selected.values()).map((p) => ({
      id: p.id,
      name: p.name,
      image: p.images?.[0]?.url || p.images?.[0] as any,
      price: p.skus?.[0]?.price,
    }));
    onConfirm(result);
    onClose();
  };

  const getProductImage = (product: Product) => {
    const img = product.images?.[0];
    if (!img) return undefined;
    return typeof img === 'string' ? img : (img as any).url;
  };

  const getProductPrice = (product: Product) => {
    if (!product.skus?.length) return null;
    const prices = product.skus.map((s) => s.price).filter(Boolean);
    if (!prices.length) return null;
    const min = Math.min(...prices);
    return `¥${(min / 100).toFixed(2)}`;
  };

  return (
    <Modal
      title={multiple ? '选择商品（多选）' : '选择商品'}
      open={open}
      onCancel={onClose}
      width={560}
      footer={[
        <Button key="cancel" onClick={onClose}>取消</Button>,
        <Button key="confirm" type="primary" onClick={handleConfirm} disabled={selected.size === 0}>
          确定{selected.size > 0 ? ` (${selected.size})` : ''}
        </Button>,
      ]}
      styles={{ body: { padding: '16px 24px', maxHeight: 500, overflow: 'hidden', display: 'flex', flexDirection: 'column' } }}
    >
      {/* 搜索栏 */}
      <Input
        placeholder="搜索商品名称"
        prefix={<SearchOutlined />}
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onPressEnter={handleSearch}
        allowClear
        style={{ marginBottom: 12 }}
      />

      {/* 已选标签 */}
      {multiple && selected.size > 0 && (
        <div style={{ marginBottom: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {Array.from(selected.values()).map((p) => (
            <Tag
              key={p.id}
              closable
              onClose={() => {
                const newSelected = new Map(selected);
                newSelected.delete(p.id);
                setSelected(newSelected);
              }}
            >
              {p.name || p.id}
            </Tag>
          ))}
        </div>
      )}

      {/* 商品列表 */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Spin spinning={loading}>
          {products.length === 0 && !loading ? (
            <Empty description="暂无商品" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <List
              dataSource={products}
              renderItem={(product) => {
                const isSelected = selected.has(product.id);
                return (
                  <List.Item
                    onClick={() => toggleSelect(product)}
                    style={{
                      cursor: 'pointer',
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: isSelected ? '#f6f6f6' : 'transparent',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
                      {multiple && <Checkbox checked={isSelected} />}
                      <Avatar
                        shape="square"
                        size={48}
                        src={getProductImage(product)}
                        style={{ flexShrink: 0, background: '#f0f0f0' }}
                      >
                        {product.name?.[0]}
                      </Avatar>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {product.name}
                        </div>
                        <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>
                          {product.category?.name && <span>{product.category.name}</span>}
                          {getProductPrice(product) && (
                            <span style={{ marginLeft: 8, color: '#111', fontWeight: 500 }}>
                              {getProductPrice(product)}
                            </span>
                          )}
                        </div>
                      </div>
                      {!multiple && isSelected && (
                        <Tag color="blue">已选</Tag>
                      )}
                    </div>
                  </List.Item>
                );
              }}
              pagination={
                total > 10
                  ? {
                      current: page,
                      pageSize: 10,
                      total,
                      size: 'small',
                      onChange: handlePageChange,
                      showSizeChanger: false,
                    }
                  : false
              }
            />
          )}
        </Spin>
      </div>
    </Modal>
  );
};

export default ProductPicker;
