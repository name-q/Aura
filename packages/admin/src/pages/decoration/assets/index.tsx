import React, { useState, useCallback, useEffect } from 'react';
import {
  Button,
  Input,
  Upload,
  message,
  Spin,
  Empty,
  Pagination,
  Tree,
  Dropdown,
  Modal,
  Tooltip,

  Space,
  Typography,
} from 'antd';
import type { UploadProps, MenuProps } from 'antd';
import {
  CloudUploadOutlined,
  FolderOutlined,
  FolderOpenOutlined,
  FolderAddOutlined,
  DeleteOutlined,
  EditOutlined,
  CopyOutlined,
  MoreOutlined,
  FileImageOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import {
  getAssets,
  getAssetFolders,
  uploadAsset,

  deleteAsset,
  deleteAssetBatch,
  createAssetFolder,
  renameAssetFolder,
  deleteAssetFolder,
  type AssetItem,
  type AssetFolder,
} from '@/services/asset';
import './index.less';

const { Text } = Typography;

const DecorationAssets: React.FC = () => {
  const [folders, setFolders] = useState<AssetFolder[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [uploading, setUploading] = useState(false);
  const [folderModalVisible, setFolderModalVisible] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [editingFolder, setEditingFolder] = useState<AssetFolder | null>(null);

  const pageSize = 24;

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
      const params: any = { page: p, pageSize };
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
    fetchFolders();
    fetchAssets(1, null, '');
  }, []);

  const handleFolderSelect = (keys: React.Key[]) => {
    const fId = keys[0] as string || null;
    const actualId = fId === 'all' ? null : fId;
    setSelectedFolderId(actualId);
    setPage(1);
    setSelectedAssets([]);
    fetchAssets(1, actualId, keyword);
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

  const handleRefresh = () => {
    fetchAssets(page, selectedFolderId, keyword);
  };

  // 上传
  const handleUpload: UploadProps['customRequest'] = async (options) => {
    const file = options.file as File;
    setUploading(true);
    try {
      await uploadAsset(file, selectedFolderId);
      message.success('上传成功');
      fetchAssets(page, selectedFolderId, keyword);
    } catch (e: any) {
      message.error(e.message || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  // 批量上传

  // 复制链接
  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url).then(() => {
      message.success('链接已复制');
    }).catch(() => {
      message.error('复制失败');
    });
  };

  // 删除素材
  const handleDelete = async (id: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '删除后不可恢复，确定要删除这个素材吗？',
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteAsset(id);
          message.success('删除成功');
          fetchAssets(page, selectedFolderId, keyword);
        } catch (e: any) {
          message.error(e.message || '删除失败');
        }
      },
    });
  };

  // 批量删除
  const handleBatchDelete = () => {
    if (selectedAssets.length === 0) return;
    Modal.confirm({
      title: '批量删除',
      content: `确定要删除选中的 ${selectedAssets.length} 个素材吗？`,
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteAssetBatch(selectedAssets);
          message.success('删除成功');
          setSelectedAssets([]);
          fetchAssets(page, selectedFolderId, keyword);
        } catch (e: any) {
          message.error(e.message || '删除失败');
        }
      },
    });
  };

  // 选择素材
  const toggleSelect = (id: string) => {
    setSelectedAssets((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // 文件夹操作
  const handleCreateFolder = () => {
    setEditingFolder(null);
    setFolderName('');
    setFolderModalVisible(true);
  };

  const handleRenameFolder = (folder: AssetFolder) => {
    setEditingFolder(folder);
    setFolderName(folder.name);
    setFolderModalVisible(true);
  };

  const handleFolderSubmit = async () => {
    if (!folderName.trim()) {
      message.warning('请输入文件夹名称');
      return;
    }
    try {
      if (editingFolder) {
        await renameAssetFolder(editingFolder.id, folderName.trim());
        message.success('重命名成功');
      } else {
        await createAssetFolder({ name: folderName.trim(), parentId: selectedFolderId });
        message.success('创建成功');
      }
      setFolderModalVisible(false);
      fetchFolders();
    } catch (e: any) {
      message.error(e.message || '操作失败');
    }
  };

  const handleDeleteFolder = (folder: AssetFolder) => {
    Modal.confirm({
      title: '删除文件夹',
      content: `确定要删除文件夹"${folder.name}"吗？文件夹内的素材将移到根目录。`,
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteAssetFolder(folder.id);
          message.success('删除成功');
          if (selectedFolderId === folder.id) {
            setSelectedFolderId(null);
            fetchAssets(1, null, keyword);
          }
          fetchFolders();
        } catch (e: any) {
          message.error(e.message || '删除失败');
        }
      },
    });
  };

  // 构建树数据
  const buildTreeData = (list: AssetFolder[]): any[] => {
    return list.map((f) => ({
      key: f.id,
      title: (
        <div className="asset-folder-node">
          <span className="asset-folder-node-name">{f.name}</span>
          <Dropdown
            menu={{
              items: [
                { key: 'rename', icon: <EditOutlined />, label: '重命名', onClick: () => handleRenameFolder(f) },
                { key: 'delete', icon: <DeleteOutlined />, label: '删除', danger: true, onClick: () => handleDeleteFolder(f) },
              ] as MenuProps['items'],
            }}
            trigger={['click']}
          >
            <MoreOutlined className="asset-folder-node-more" onClick={(e) => e.stopPropagation()} />
          </Dropdown>
        </div>
      ),
      icon: <FolderOutlined />,
      children: f.children && f.children.length > 0 ? buildTreeData(f.children) : undefined,
    }));
  };

  const treeData = [
    { key: 'all', title: '全部素材', icon: <FolderOpenOutlined />, selectable: true },
    ...buildTreeData(folders),
  ];

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  return (
    <div className="asset-page">
      {/* 左侧文件夹树 */}
      <div className="asset-page-sidebar">
        <div className="asset-page-sidebar-header">
          <span style={{ fontWeight: 500, fontSize: 14 }}>文件夹</span>
          <Tooltip title="新建文件夹">
            <Button type="text" size="small" icon={<FolderAddOutlined />} onClick={handleCreateFolder} />
          </Tooltip>
        </div>
        <Tree
          treeData={treeData}
          selectedKeys={[selectedFolderId || 'all']}
          onSelect={handleFolderSelect}
          showIcon
          defaultExpandAll
          blockNode
        />
      </div>

      {/* 右侧素材网格 */}
      <div className="asset-page-content">
        {/* 工具栏 */}
        <div className="asset-page-toolbar">
          <Space>
            <Upload
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.mp4,.mp3"
              showUploadList={false}
              customRequest={handleUpload}
              multiple
            >
              <Button type="primary" icon={<CloudUploadOutlined />} loading={uploading}>
                上传文件
              </Button>
            </Upload>
            {selectedAssets.length > 0 && (
              <Button danger icon={<DeleteOutlined />} onClick={handleBatchDelete}>
                删除 ({selectedAssets.length})
              </Button>
            )}
          </Space>
          <Space>
            <Input.Search
              placeholder="搜索素材"
              allowClear
              style={{ width: 220 }}
              onSearch={handleSearch}
            />
            <Tooltip title="刷新">
              <Button icon={<ReloadOutlined />} onClick={handleRefresh} />
            </Tooltip>
          </Space>
        </div>

        {/* 素材网格 */}
        <Spin spinning={loading}>
          {assets.length === 0 ? (
            <Empty
              description={keyword ? '未找到匹配的素材' : '暂无素材，点击上方按钮上传'}
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              style={{ marginTop: 100 }}
            />
          ) : (
            <div className="asset-grid">
              {assets.map((asset) => {
                const isImage = asset.mimeType?.startsWith('image/');
                const isSelected = selectedAssets.includes(asset.id);
                return (
                  <div
                    key={asset.id}
                    className={`asset-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => toggleSelect(asset.id)}
                  >
                    <div className="asset-card-thumb">
                      {isImage ? (
                        <img src={asset.url} alt={asset.name} />
                      ) : (
                        <FileImageOutlined style={{ fontSize: 36, color: '#ccc' }} />
                      )}
                      {isSelected && (
                        <div className="asset-card-check">✓</div>
                      )}
                    </div>
                    <div className="asset-card-info">
                      <Text className="asset-card-name" ellipsis={{ tooltip: asset.name }}>
                        {asset.name}
                      </Text>
                      <div className="asset-card-meta">{formatSize(asset.size)}</div>
                    </div>
                    <div className="asset-card-actions" onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="复制链接">
                        <Button
                          type="text"
                          size="small"
                          icon={<CopyOutlined />}
                          onClick={() => handleCopyUrl(asset.url)}
                        />
                      </Tooltip>
                      <Tooltip title="删除">
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => handleDelete(asset.id)}
                        />
                      </Tooltip>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Spin>

        {/* 分页 */}
        {total > pageSize && (
          <div className="asset-page-pagination">
            <Pagination
              current={page}
              total={total}
              pageSize={pageSize}
              onChange={handlePageChange}
              showSizeChanger={false}
              showTotal={(t) => `共 ${t} 个素材`}
            />
          </div>
        )}
      </div>

      {/* 新建/重命名文件夹弹窗 */}
      <Modal
        title={editingFolder ? '重命名文件夹' : '新建文件夹'}
        open={folderModalVisible}
        onCancel={() => setFolderModalVisible(false)}
        onOk={handleFolderSubmit}
        okText={editingFolder ? '保存' : '创建'}
        destroyOnHidden
      >
        <Input
          placeholder="请输入文件夹名称"
          value={folderName}
          onChange={(e) => setFolderName(e.target.value)}
          maxLength={30}
          showCount
          onPressEnter={handleFolderSubmit}
          autoFocus
        />
      </Modal>
    </div>
  );
};

export default DecorationAssets;
