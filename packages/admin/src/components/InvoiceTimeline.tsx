import React from 'react';
import { Timeline, Tag } from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  FileAddOutlined,
  EditOutlined,
  UploadOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import type { InvoiceLog } from '@/services/invoice';
import dayjs from 'dayjs';

const actionConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  CREATED: { label: '创建申请', color: 'blue', icon: <FileAddOutlined /> },
  APPROVED: { label: '审核通过', color: 'green', icon: <CheckCircleOutlined /> },
  REJECTED: { label: '审核拒绝', color: 'red', icon: <CloseCircleOutlined /> },
  ISSUED: { label: '已开具', color: 'cyan', icon: <CheckCircleOutlined /> },
  UPDATED: { label: '信息修改', color: 'orange', icon: <EditOutlined /> },
  UPLOADED: { label: '上传文件', color: 'purple', icon: <UploadOutlined /> },
};

interface InvoiceTimelineProps {
  logs: InvoiceLog[];
}

const InvoiceTimeline: React.FC<InvoiceTimelineProps> = ({ logs }) => {
  if (!logs || logs.length === 0) {
    return <div style={{ color: '#999', fontSize: 13 }}>暂无操作记录</div>;
  }

  const items = logs.map((log) => {
    const config = actionConfig[log.action] || {
      label: log.action,
      color: 'gray',
      icon: <ClockCircleOutlined />,
    };

    let contentDesc = '';
    if (log.content) {
      if (typeof log.content === 'string') {
        contentDesc = log.content;
      } else if (log.content.remark) {
        contentDesc = log.content.remark;
      } else if (log.content.fileName) {
        contentDesc = `文件: ${log.content.fileName}`;
      }
    }

    return {
      color: config.color,
      dot: config.icon,
      children: (
        <div className="timeline-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Tag color={config.color} style={{ margin: 0 }}>{config.label}</Tag>
            <span style={{ fontSize: 12, color: '#999' }}>
              {dayjs(log.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </span>
          </div>
          {log.operatorName && (
            <div style={{ fontSize: 13, color: '#555' }}>
              操作人: {log.operatorName}
            </div>
          )}
          {contentDesc && (
            <div style={{ fontSize: 13, color: '#666', marginTop: 2 }}>
              {contentDesc}
            </div>
          )}
        </div>
      ),
    };
  });

  return <Timeline items={items} />;
};

export default InvoiceTimeline;
