import React, { useState, useEffect, useCallback } from 'react';
import { Table, Card, Select, Button, Tag, Typography, Space } from 'antd';
import {
  ShoppingCartOutlined,
  InboxOutlined,
  CreditCardOutlined,
  BankOutlined,
  UndoOutlined,
  BellOutlined,
  CheckOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  NotificationItem,
  NotificationType,
} from '@/services/notification';

const { Text } = Typography;

/** 通知类型图标映射 */
const typeIconMap: Record<NotificationType, React.ReactNode> = {
  ORDER: <ShoppingCartOutlined />,
  INVENTORY: <InboxOutlined />,
  RECHARGE: <CreditCardOutlined />,
  ENTERPRISE: <BankOutlined />,
  REFUND: <UndoOutlined />,
  SYSTEM: <BellOutlined />,
};

/** 通知类型标签 */
const typeLabelMap: Record<NotificationType, string> = {
  ORDER: '订单',
  INVENTORY: '库存',
  RECHARGE: '充值',
  ENTERPRISE: '企业',
  REFUND: '退款',
  SYSTEM: '系统',
};

const NotificationList: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<NotificationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [typeFilter, setTypeFilter] = useState<NotificationType | undefined>(undefined);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getNotifications({ page, pageSize, type: typeFilter });
      const resData = res?.data || res;
      const list = Array.isArray(resData?.list)
        ? resData.list
        : Array.isArray(resData?.items)
          ? resData.items
          : [];
      setData(list as NotificationItem[]);
      setTotal(typeof resData?.total === 'number' ? resData.total : list.length);
    } catch {
      // 静默处理
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, typeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      setData((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // 静默处理
    }
  };

  const handleClickNotification = async (record: NotificationItem) => {
    if (!record.isRead) {
      try {
        await markAsRead(record.id);
        setData((prev) =>
          prev.map((n) => (n.id === record.id ? { ...n, isRead: true } : n))
        );
      } catch {
        // 静默处理
      }
    }
    if (record.link) {
      navigate(record.link);
    }
  };

  const columns = [
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 80,
      render: (type: NotificationType) => (
        <Space>
          {typeIconMap[type]}
          <Tag>{typeLabelMap[type] || type}</Tag>
        </Space>
      ),
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: NotificationItem) => (
        <Space>
          {!record.isRead && (
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#1677ff', display: 'inline-block' }} />
          )}
          <Text
            strong={!record.isRead}
            style={{ cursor: record.link ? 'pointer' : 'default' }}
            onClick={() => handleClickNotification(record)}
          >
            {title}
          </Text>
        </Space>
      ),
    },
    {
      title: '内容',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
      render: (content: string) => (
        <Text type="secondary" ellipsis={{ tooltip: content }}>
          {content}
        </Text>
      ),
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: string) => (
        <Text type="secondary" style={{ fontSize: 13 }}>
          {new Date(date).toLocaleString('zh-CN')}
        </Text>
      ),
    },
    {
      title: '状态',
      dataIndex: 'isRead',
      key: 'isRead',
      width: 80,
      render: (isRead: boolean) =>
        isRead ? (
          <Tag icon={<CheckOutlined />} color="default">已读</Tag>
        ) : (
          <Tag color="blue">未读</Tag>
        ),
    },
  ];

  const hasUnread = data.some((n) => !n.isRead);

  return (
    <Card
      title="通知列表"
      extra={
        <Space>
          <Select
            placeholder="筛选类型"
            allowClear
            style={{ width: 120 }}
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val);
              setPage(1);
            }}
            options={Object.entries(typeLabelMap).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          {hasUnread && (
            <Button onClick={handleMarkAllRead}>全部标记已读</Button>
          )}
        </Space>
      }
    >
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />
    </Card>
  );
};

export default NotificationList;
