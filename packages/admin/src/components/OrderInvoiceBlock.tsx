import React from 'react';
import { Card, Tag, Button, Space, Descriptions, Timeline, Empty } from 'antd';
import { FileTextOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { Invoice } from '@/services/invoice';
import dayjs from 'dayjs';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING: { text: '待审核', color: 'processing' },
  APPROVED: { text: '已通过', color: 'success' },
  REJECTED: { text: '已拒绝', color: 'error' },
  ISSUED: { text: '已开具', color: 'cyan' },
};

const typeMap: Record<string, string> = {
  NORMAL: '普通发票',
  SPECIAL: '专用发票',
};

interface OrderInvoiceBlockProps {
  invoice?: Invoice | null;
  loading?: boolean;
}

const OrderInvoiceBlock: React.FC<OrderInvoiceBlockProps> = ({ invoice, loading }) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <Card title="发票信息" bordered={false} style={{ marginTop: 16 }}>
        <div style={{ textAlign: 'center', padding: '20px 0', color: '#999' }}>加载中...</div>
      </Card>
    );
  }

  if (!invoice) {
    return (
      <Card title="发票信息" bordered={false} style={{ marginTop: 16 }}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="该订单暂无关联发票"
        />
      </Card>
    );
  }

  const statusItem = statusMap[invoice.status];

  return (
    <Card
      title={
        <Space>
          <FileTextOutlined />
          <span>发票信息</span>
          <Tag color={statusItem?.color}>{statusItem?.text}</Tag>
        </Space>
      }
      bordered={false}
      style={{ marginTop: 16 }}
      extra={
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/invoices/${invoice.id}`)}
        >
          查看详情
        </Button>
      }
    >
      <Descriptions column={2} size="small">
        <Descriptions.Item label="发票抬头">{invoice.title}</Descriptions.Item>
        <Descriptions.Item label="税号">{invoice.taxNo}</Descriptions.Item>
        <Descriptions.Item label="类型">{typeMap[invoice.type]}</Descriptions.Item>
        <Descriptions.Item label="金额">
          <span style={{ fontWeight: 600 }}>¥{Number(invoice.amount).toFixed(2)}</span>
        </Descriptions.Item>
        <Descriptions.Item label="申请时间">
          {dayjs(invoice.createdAt).format('YYYY-MM-DD HH:mm')}
        </Descriptions.Item>
        {invoice.remark && (
          <Descriptions.Item label="备注">{invoice.remark}</Descriptions.Item>
        )}
      </Descriptions>

      {/* 简要轨迹 */}
      {invoice.logs && invoice.logs.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8, color: '#555' }}>操作轨迹</div>
          <Timeline
            items={invoice.logs.slice(0, 3).map((log) => ({
              color: log.action === 'REJECTED' ? 'red' : log.action === 'APPROVED' ? 'green' : 'blue',
              children: (
                <div style={{ fontSize: 12 }}>
                  <span style={{ color: '#333' }}>{log.operatorName || '系统'}</span>
                  {' - '}
                  <span>{log.action}</span>
                  <span style={{ color: '#999', marginLeft: 8 }}>
                    {dayjs(log.createdAt).format('MM-DD HH:mm')}
                  </span>
                </div>
              ),
            }))}
          />
          {invoice.logs.length > 3 && (
            <Button type="link" size="small" onClick={() => navigate(`/invoices/${invoice.id}`)}>
              查看全部轨迹 →
            </Button>
          )}
        </div>
      )}
    </Card>
  );
};

export default OrderInvoiceBlock;
