import React, { useState, useCallback, useEffect } from 'react';
import { Modal, Tabs, Input, Button, Upload, message, Spin, Empty, Pagination, Tree } from 'antd';
import type { UploadProps } from 'antd';
import {
  CloudUploadOutlined,
  LinkOutlined,
  PictureOutlined,
  FolderOutlined,
  FolderOpenOutlined,
  CheckCircleFilled,
} from '@ant-design/icons';
import { getAssets, getAssetFolders, uploadAsset, type AssetItem, type AssetFolder } from '@/services/asset';
import './index.less';

export interface ImagePickerProps {
  visible: boolean;
  onCancel: () => void;
  onSelect: (url: string) => void;
  title?: string;
}

type TabKey = 'library' | 'upload' | 'url';

const ImagePicker: React.FC<ImagePickerProps> = ({ visible, onCancel, onSelect, title = '选择图片' }) => {
  const [activeTab, setActiveTab] = useState<TabKey>('library');
  const [folders, setFolders] = useState<AssetFolder[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);

  const pageSize = 20;

  // 加载文件夹
  const fetchFolders = useCallback(async () => {
    try {
      const res: any = await getAssetFolders();
      setFolders(res?.data || []);
    } catch {
      // silent
    }
  }, []);

  // 加载素材
  const fetchAssets = useCallback(async (p = 1, fId?: string | null, kw?: string) => {
    setLoading(true);
    try {
      const params: any = { page: p, pageSize, mimeType: 'image' };
      if (fId) params.folderId = fId;
      if (kw) params.keyword = kw;
      const res: any = await getAssets(params);
      const data = res?.data || res;
      setAssets(data?.list || data?.items || []);
      setTotal(data?.total || 0);
    } catch {
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible && activeTab === 'library') {
      fetchFolders();
      fetchAssets(1, selectedFolderId, keyword);
    }
  }, [visible, activeTab]);

  const handleFolderSelect = (keys: React.Key[]) => {
    const fId = keys[0] as string || null;
    setSelectedFolderId(fId === 'all' ? null : fId);
    setPage(1);
    setSelectedAsset(null);
    fetchAssets(1, fId === 'all' ? null : fId, keyword);
  };

  const handleSearch = (value: string) => {
    setKeyword(value);
    setPage(1);
    fetchAssets(1, selectedFolderId, value);
  };

  const handlePageChange = (p: number) => {
    setPage(p);
    fetchAssets(p, selectedFolderId, keyword);
  };

  const handleAssetClick = (asset: AssetItem) => {
    setSelectedAsset(asset.url);
  };

  const handleConfirm = () => {
    if (activeTab === 'library' && selectedAsset) {
      onSelect(selectedAsset);
      resetState();
    } else if (activeTab === 'url' && urlInput.trim()) {
      onSelect(urlInput.trim());
      resetState();
    }
  };

  const handleUpload: UploadProps['customRequest'] = async (options) => {
    const file = options.file as File;
    setUploading(true);
    try {
      const res: any = await uploadAsset(file, selectedFolderId);
      const asset = res?.data;
      if (asset?.url) {
        message.success('上传成功');
        onSelect(asset.url);
        resetState();
      }
    } catch (e: any) {
      message.error(e.message || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const resetState = () => {
    setSelectedAsset(null);
    setUrlInput('');
    onCancel();
  };

  // 构建树数据
  const buildTreeData = (list: AssetFolder[]): any[] => {
    return list.map((f) => ({
      key: f.id,
      title: `${f.name}${f._count?.assets ? ` (${f._count.assets})` : ''}`,
      icon: <FolderOutlined />,
      children: f.children ? buildTreeData(f.children) : undefined,
    }));
  };

  const treeData = [
    { key: 'all', title: '全部素材', icon: <FolderOpenOutlined /> },
    ...buildTreeData(folders),
  ];

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  const libraryContent = (
    <div className="image-picker-library">
      <div className="image-picker-library-left">
        <Tree
          treeData={treeData}
          selectedKeys={[selectedFolderId || 'all']}
          onSelect={handleFolderSelect}
          showIcon
          defaultExpandAll
          blockNode
        />
      </div>
      <div className="image-picker-library-right">
        <div className="image-picker-library-toolbar">
          <Input.Search
            placeholder="搜索图片"
            allowClear
            size="small"
            style={{ width: 200 }}
            onSearch={handleSearch}
          />
        </div>
        <Spin spinning={loading}>
          {assets.length === 0 ? (
            <Empty description="暂无图片" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginTop: 60 }} />
          ) : (
            <div className="image-picker-grid">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className={`image-picker-card ${selectedAsset === asset.url ? 'selected' : ''}`}
                  onClick={() => handleAssetClick(asset)}
                >
                  <div className="image-picker-card-img">
                    <img src={asset.url} alt={asset.name} />
                    {selectedAsset === asset.url && (
                      <div className="image-picker-card-check">
                        <CheckCircleFilled />
                      </div>
                    )}
                  </div>
                  <div className="image-picker-card-info">
                    <div className="image-picker-card-name" title={asset.name}>{asset.name}</div>
                    <div className="image-picker-card-size">{formatSize(asset.size)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Spin>
        {total > pageSize && (
          <div className="image-picker-pagination">
            <Pagination
              size="small"
              current={page}
              total={total}
              pageSize={pageSize}
              onChange={handlePageChange}
              showSizeChanger={false}
            />
          </div>
        )}
      </div>
    </div>
  );

  const uploadContent = (
    <div className="image-picker-upload">
      <Upload.Dragger
        accept="image/*"
        showUploadList={false}
        customRequest={handleUpload}
        disabled={uploading}
      >
        <p className="ant-upload-drag-icon">
          {uploading ? <Spin /> : <CloudUploadOutlined style={{ fontSize: 48, color: '#999' }} />}
        </p>
        <p className="ant-upload-text">{uploading ? '上传中...' : '点击或拖拽图片到此处上传'}</p>
        <p className="ant-upload-hint">支持 JPG、PNG、GIF、WebP、SVG，最大 20MB</p>
      </Upload.Dragger>
    </div>
  );

  const urlContent = (
    <div className="image-picker-url">
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 13, marginBottom: 8, color: '#666' }}>输入图片链接地址</div>
        <Input
          placeholder="https://example.com/image.jpg"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          prefix={<LinkOutlined />}
          size="large"
        />
      </div>
      {urlInput && (
        <div className="image-picker-url-preview">
          <img
            src={urlInput}
            alt="预览"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            onLoad={(e) => { (e.target as HTMLImageElement).style.display = 'block'; }}
          />
        </div>
      )}
    </div>
  );

  const tabItems = [
    { key: 'library', label: <span><PictureOutlined /> 素材库</span>, children: libraryContent },
    { key: 'upload', label: <span><CloudUploadOutlined /> 直接上传</span>, children: uploadContent },
    { key: 'url', label: <span><LinkOutlined /> 图片链接</span>, children: urlContent },
  ];

  const canConfirm = (activeTab === 'library' && !!selectedAsset) || (activeTab === 'url' && !!urlInput.trim());

  return (
    <Modal
      title={title}
      open={visible}
      onCancel={resetState}
      width={800}
      destroyOnHidden
      footer={
        activeTab !== 'upload' ? (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={resetState}>取消</Button>
            <Button type="primary" disabled={!canConfirm} onClick={handleConfirm}>
              确认选择
            </Button>
          </div>
        ) : null
      }
    >
      <Tabs activeKey={activeTab} onChange={(k) => setActiveTab(k as TabKey)} items={tabItems} />
    </Modal>
  );
};

export default ImagePicker;

// 便捷 Hook：用于在编辑器中快速使用
export function useImagePicker() {
  const [visible, setVisible] = useState(false);
  const [callback, setCallback] = useState<((url: string) => void) | null>(null);

  const open = (onSelect: (url: string) => void) => {
    setCallback(() => onSelect);
    setVisible(true);
  };

  const close = () => {
    setVisible(false);
    setCallback(null);
  };

  const handleSelect = (url: string) => {
    callback?.(url);
    close();
  };

  const pickerProps: ImagePickerProps = {
    visible,
    onCancel: close,
    onSelect: handleSelect,
  };

  return { open, pickerProps };
}
