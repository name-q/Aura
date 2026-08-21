import { useSearchParams, useNavigate } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { useFinanceConfig } from '@/hooks/useFinanceConfig';

export default function PaymentPending() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { config: financeConfig, loading: financeLoading } = useFinanceConfig();

  const amount = searchParams.get('amount') || '0.00';
  const receiptId = searchParams.get('receiptId') || '';
  // 收款信息以后台「财务配置」为准，query 参数仅作为跳转方显式传入时的覆盖
  const bankName = searchParams.get('bankName') || financeConfig?.bankName || '';
  const accountName = searchParams.get('accountName') || financeConfig?.bankAccountName || '';
  const placeholder = financeLoading ? '加载中...' : '-';

  return (
    <div className="bg-background text-on-background antialiased min-h-screen flex flex-col items-center justify-center">
      <main className="w-full max-w-[600px] px-6 py-16 mx-auto flex flex-col items-center text-center">
        {/* Status Icon */}
        <div className="mb-8 relative">
          <div className="w-24 h-24 rounded-full bg-surface-container flex items-center justify-center">
            <Clock size={48} className="text-primary" />
          </div>
          {/* Subtle pulsing indicator */}
          <div className="absolute top-0 right-0 w-6 h-6 bg-surface-container-lowest rounded-full flex items-center justify-center border border-surface-container-high">
            <div className="w-3 h-3 bg-primary rounded-full animate-pulse"></div>
          </div>
        </div>

        {/* Headline & Subtext */}
        <h1 className="text-[32px] font-semibold leading-[1.3] tracking-[-0.01em] text-on-background mb-2 font-[Manrope]">
          支付凭证已上传
        </h1>
        <p className="text-base text-on-surface-variant max-w-[400px] mb-16">
          银行转账凭证审核中，审核通过后我们将第一时间通知您。
        </p>

        {/* Transaction Details Card */}
        <div className="w-full bg-surface-container-lowest rounded-xl border border-surface-container-high p-4 mb-16 shadow-[0px_10px_30px_rgba(0,0,0,0.04)] text-left">
          <h3 className="text-sm font-medium text-on-surface-variant mb-4 uppercase tracking-wider">
            转账详情
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between items-center py-2 border-b border-surface-container">
              <span className="text-base text-on-surface-variant">收款账户</span>
              <span className="text-base text-on-background font-medium">
                {accountName || placeholder}
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-surface-container">
              <span className="text-base text-on-surface-variant">收款银行</span>
              <span className="text-base text-on-background font-medium">
                {bankName || placeholder}
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-surface-container">
              <span className="text-base text-on-surface-variant">转账金额</span>
              <span className="text-base text-on-background font-medium">¥ {amount}</span>
            </div>
            {receiptId && (
              <div className="flex justify-between items-center py-2">
                <span className="text-base text-on-surface-variant">凭证编号</span>
                <span className="text-base text-on-background font-medium">{receiptId}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col sm:flex-row gap-2">
          <button
            onClick={() => navigate('/account/recharge-records')}
            className="flex-1 bg-surface-container-lowest text-on-background font-medium text-sm py-3 px-6 rounded-lg border border-surface-container-high hover:bg-surface-container transition-colors"
          >
            查看充值记录
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex-1 bg-primary text-on-primary font-medium text-sm py-3 px-6 rounded-lg hover:bg-inverse-surface transition-colors"
          >
            继续购物
          </button>
        </div>
      </main>
    </div>
  );
}
