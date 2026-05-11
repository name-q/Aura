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

// 8列 x 8行 = 64 个图标一页，刚好铺满不需要滚动
const PAGE_SIZE = 64;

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
    return <IconComponent size={22} />;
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
        width={720}
        destroyOnClose
        centered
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
                gridTemplateColumns: 'repeat(8, 1fr)',
                gap: 8,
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
                    padding: '10px 4px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    border: value === name ? '2px solid #1677ff' : '1px solid #f0f0f0',
                    background: value === name ? '#e6f4ff' : '#fff',
                    transition: 'all 0.2s',
                    minHeight: 60,
                  }}
                  onMouseEnter={(e) => {
                    if (value !== name) {
                      e.currentTarget.style.background = '#f5f5f5';
                      e.currentTarget.style.borderColor = '#d9d9d9';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (value !== name) {
                      e.currentTarget.style.background = '#fff';
                      e.currentTarget.style.borderColor = '#f0f0f0';
                    }
                  }}
                >
                  {renderIcon(name)}
                  <span
                    style={{
                      fontSize: 10,
                      marginTop: 4,
                      color: '#888',
                      textAlign: 'center',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      width: '100%',
                      whiteSpace: 'nowrap',
                      padding: '0 2px',
                    }}
                    title={name}
                  >
                    {name.replace(/Icon$/, '')}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: 16 }}>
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
