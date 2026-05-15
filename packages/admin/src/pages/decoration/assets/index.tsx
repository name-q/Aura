import React from 'react';
import { Empty, Card } from 'antd';

const DecorationAssets: React.FC = () => {
  return (
    <div style={{ padding: 24 }}>
      <h2 style={{ marginBottom: 24 }}>素材管理</h2>
      <Card>
        <Empty
          description="素材管理功能开发中"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
        <p style={{ textAlign: 'center', color: '#999', marginTop: 12 }}>
          后续将支持图片、视频等素材的统一管理，方便在装修时快速引用。
        </p>
      </Card>
    </div>
  );
};

export default DecorationAssets;
