import { useSearchParams, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import VoucherUploadContent from './VoucherUploadContent';
import { useConfigStore } from '@/stores/config';

export default function UploadVoucher() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const siteName = useConfigStore((s) => s.config.siteName);

  const orderId = searchParams.get('orderId') || '';
  const orderNo = searchParams.get('orderNo') || '';
  const amount = searchParams.get('amount') || '0.00';

  const handleSuccess = () => {
    const params = new URLSearchParams();
    if (orderId) params.set('orderId', orderId);
    if (orderNo) params.set('orderNo', orderNo);
    params.set('amount', amount);
    params.set('paymentMethod', '企业网银');
    navigate(`/payment/pending?${params.toString()}`, { replace: true });
  };

  return (
    <div className="bg-surface-container-lowest text-on-surface font-['Inter'] min-h-screen flex flex-col antialiased">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 bg-surface-container-lowest border-b border-surface-container-highest flex justify-between items-center h-16 px-8">
        <div className="flex items-center gap-4">
          <span className="font-['Manrope'] text-2xl font-bold text-primary tracking-tight cursor-pointer">
            {siteName}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-on-surface-variant">安全支付环境</span>
          <Lock size={20} className="text-on-surface-variant" />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow pt-24 pb-16 px-8 flex justify-center">
        <div className="w-full max-w-3xl">
          {/* Header Section */}
          <div className="mb-8 text-center">
            <h1 className="font-['Manrope'] text-[32px] font-semibold leading-[1.3] tracking-[-0.01em] text-primary mb-2">
              上传对公转账凭证
            </h1>
            <p className="text-base text-on-surface-variant">
              请按照以下信息进行银行转账，并在此处上传您的转账成功截图或回执。
            </p>
          </div>

          {/* Bento Layout - reuse VoucherUploadContent */}
          <VoucherUploadContent
            orderId={orderId}
            orderNo={orderNo}
            amount={amount}
            onSuccess={handleSuccess}
          />
        </div>
      </main>
    </div>
  );
}
