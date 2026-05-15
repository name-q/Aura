import React from 'react';
import { Empty, Card } from 'antd';

const DecorationTemplates: React.FC = () => {
  return (
    <div style={{ padding: 24 }}>
      <h2 style={{ marginBottom: 24 }}>模板管理</h2>
      <Card>
        <Empty
          description="模板管理功能开发中"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
        <p style={{ textAlign: 'center', color: '#999', marginTop: 12 }}>
          后续将支持保存当前装修配置为模板，以及从模板快速创建新页面。
        </p>
      </Card>
    </div>
  );
};

export default DecorationTemplates;
