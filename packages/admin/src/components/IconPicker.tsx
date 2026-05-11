import React, { useState, useMemo } from 'react';
import { Input, Modal, Button, Space, Pagination, Empty } from 'antd';
import { SearchOutlined, CloseCircleOutlined } from '@ant-design/icons';
import * as LucideIcons from 'lucide-react';

// 获取所有图标名称（排除非组件导出）
const allIconNames = Object.keys(LucideIcons).filter(
  (key) =>
    key !== 'default' &&
    key !== 'createLucideIcon' &&
    key !== 'icons' &&
    typeof (LucideIcons as any)[key] === 'object' &&
    (LucideIcons as any)[key].$$typeof
);

const PAGE_SIZE = 60;

interface IconPickerProps {
  value?: string;
  onChange?: (value: string) => void;
}

const IconPicker: React.FC<IconPickerProps> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filteredIcons = useMemo(() => {
    if (!search) return allIconNames;
    const lower = search.toLowerCase();
    return allIconNames.filter((name) => name.toLowerCase().includes(lower));
  }, [search]);

  const pagedIcons = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredIcons.slice(start, start + PAGE_SIZE);
  }, [filteredIcons, page]);

  const handleSelect = (name: string) => {
    onChange?.(name);
    setOpen(false);
  };

  const handleClear = () => {
    onChange?.('');
  };

  const renderIcon = (name: string) => {
    const IconComponent = (LucideIcons as any)[name];
    if (!IconComponent) return null;
    return <IconComponent size={20} />;
  };

  return (
    <div>
      <Space>
        <Button onClick={() => setOpen(true)} style={{ minWidth: 160, textAlign: 'left' }}>
          {value ? (
            <Space>
              {renderIcon(value)}
              <span>{value}</span>
            </Space>
          ) : (
            <span style={{ color: '#bfbfbf' }}>选择图标</span>
          )}
        </Button>
        {value && (
          <Button type="text" size="small" icon={<CloseCircleOutlined />} onClick={handleClear} />
        )}
      </Space>

      <Modal
        title="选择图标"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={560}
        destroyOnClose
        styles={{ body: { maxHeight: '60vh', overflowY: 'auto' } }}
      >
        <Input
          placeholder="搜索图标名称..."
          prefix={<SearchOutlined />}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          allowClear
          style={{ marginBottom: 16 }}
        />
        {pagedIcons.length > 0 ? (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: 8,
                marginBottom: 16,
              }}
            >
              {pagedIcons.map((name) => (
                <div
                  key={name}
                  onClick={() => handleSelect(name)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '12px 4px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    border: value === name ? '2px solid #111' : '1px solid #f0f0f0',
                    background: value === name ? '#fafafa' : '#fff',
                    transition: 'all 0.2s',
                    minHeight: 64,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#f5f5f5';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = value === name ? '#fafafa' : '#fff';
                  }}
                >
                  {renderIcon(name)}
                  <span
                    style={{
                      fontSize: 10,
                      marginTop: 6,
                      color: '#666',
                      textAlign: 'center',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      width: '100%',
                      whiteSpace: 'nowrap',
                      padding: '0 2px',
                    }}
                    title={name}
                  >
                    {name}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center' }}>
              <Pagination
                size="small"
                current={page}
                pageSize={PAGE_SIZE}
                total={filteredIcons.length}
                onChange={setPage}
                showSizeChanger={false}
              />
            </div>
          </>
        ) : (
          <Empty description="未找到匹配的图标" />
        )}
      </Modal>
    </div>
  );
};

export default IconPicker;
