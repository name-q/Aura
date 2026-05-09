import React from 'react';


const mockRecords = [
  { id: '1', amount: 10000, method: '企业网银', status: '成功', date: '2024-01-10 14:30' },
  { id: '2', amount: 5000, method: '支付宝', status: '成功', date: '2024-01-05 09:15' },
  { id: '3', amount: 20000, method: '企业网银', status: '成功', date: '2023-12-20 16:45' },
  { id: '4', amount: 2000, method: '微信支付', status: '失败', date: '2023-12-15 11:20' },
];

const RechargeRecordsPage: React.FC = () => {
  return (
    <div className="flex flex-col gap-stack-md">
      <h2 className="font-h3 text-h3 text-primary">充值记录</h2>

      <section className="bg-surface-container-lowest border border-surface-variant rounded-lg overflow-hidden">
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-5 gap-4 px-6 py-4 bg-surface-container-low border-b border-surface-variant">
          <span className="font-label-sm text-label-sm text-on-surface-variant">日期</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">金额</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">支付方式</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">状态</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">操作</span>
        </div>

        {/* Table Body */}
        {mockRecords.map((record) => (
          <div
            key={record.id}
            className="grid grid-cols-1 md:grid-cols-5 gap-2 md:gap-4 px-6 py-4 border-b border-surface-variant last:border-b-0 hover:bg-surface-container-low transition-colors"
          >
            <span className="font-body-md text-body-md text-on-surface-variant">{record.date}</span>
            <span className="font-body-md text-body-md text-primary font-medium">
              +¥{record.amount.toLocaleString()}
            </span>
            <span className="font-body-md text-body-md text-on-surface-variant">{record.method}</span>
            <span className={`font-label-sm text-label-sm ${
              record.status === '成功' ? 'text-green-600' : 'text-error'
            }`}>
              {record.status}
            </span>
            <button className="font-label-sm text-label-sm text-primary hover:underline text-left">
              查看详情
            </button>
          </div>
        ))}
      </section>
    </div>
  );
};

export default RechargeRecordsPage;
