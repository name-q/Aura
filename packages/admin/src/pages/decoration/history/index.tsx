import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, message, Popconfirm } from 'antd';
import { RollbackOutlined } from '@ant-design/icons';
import { getPageConfigs, getPageVersions, restoreVersion } from '@/services/decoration';

interface VersionRecord {
  id: string;
  version: number;
  status: 'DRAFT' | 'PUBLISHED';
  modules: any[];
  publishedAt?: string;
  createdAt: string;
}

const DecorationHistory: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [versions, setVersions] = useState<VersionRecord[]>([]);
  const [pageConfigId, setPageConfigId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await getPageConfigs();
      const list = res?.data?.items || res?.data || [];
      if (Array.isArray(list) && list.length > 0) {
        const config = list[0];
        setPageConfigId(config.id);
        // 尝试获取版本列表
        try {
          const vRes: any = await getPageVersions(config.id);
          const vList = vRes?.data?.items || vRes?.data || [];
          setVersions(Array.isArray(vList) ? vList : []);
        } catch {
          // 如果版本API不存在，用当前配置作为唯一版本
          setVersions([{
            id: config.id,
            version: config.version || 1,
            status: config.status || 'DRAFT',
            modules: config.modules || [],
            publishedAt: config.publishedAt,
            createdAt: config.createdAt || config.updatedAt,
          }]);
        }
      }
    } catch {
      // 无配置
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (versionId: string) => {
    if (!pageConfigId) return;
    try {
      await restoreVersion(pageConfigId, versionId);
      message.success('已恢复到该版本');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '恢复失败');
    }
  };

  const columns = [
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      render: (v: number) => `v${v}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'PUBLISHED' ? 'green' : 'default'}>
          {status === 'PUBLISHED' ? '已发布' : '草稿'}
        </Tag>
      ),
    },
    {
      title: '模块数',
      dataIndex: 'modules',
      key: 'modules',
      render: (modules: any[]) => modules?.length || 0,
    },
    {
      title: '发布时间',
      dataIndex: 'publishedAt',
      key: 'publishedAt',
      render: (t: string) => t ? new Date(t).toLocaleString('zh-CN') : '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (t: string) => t ? new Date(t).toLocaleString('zh-CN') : '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: VersionRecord) => (
        <Popconfirm title="确定恢复到此版本？" onConfirm={() => handleRestore(record.id)}>
          <Button type="link" size="small" icon={<RollbackOutlined />}>
            恢复
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <h2 style={{ marginBottom: 24 }}>历史记录</h2>
      <Table
        columns={columns}
        dataSource={versions}
        rowKey="id"
        loading={loading}
        pagination={false}
        locale={{ emptyText: '暂无历史版本' }}
      />
    </div>
  );
};

export default DecorationHistory;
