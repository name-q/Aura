import { useSearchParams, useNavigate } from 'react-router-dom';

export default function PaymentFailed() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orderId = searchParams.get('orderId') || '';
  const amount = searchParams.get('amount') || '0.00';
  const reason = searchParams.get('reason') || '余额不足或网络异常，请尝试重新支付或更换支付方式。';

  return (
    <div className="bg-surface-container-lowest text-on-surface antialiased min-h-screen flex flex-col items-center justify-center">
      <main className="w-full max-w-[480px] px-6 mx-auto">
        <div className="flex flex-col items-center text-center">
          {/* Error Icon */}
          <div className="w-20 h-20 rounded-full bg-error-container/30 flex items-center justify-center mb-8">
            <span
              className="material-symbols-outlined text-4xl text-error"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              error
            </span>
          </div>

          {/* Title & Subtext */}
          <h1 className="text-[40px] font-bold leading-[1.2] tracking-[-0.02em] text-primary mb-2 font-[Manrope]">
            支付失败
          </h1>
          <p className="text-base text-on-surface-variant mb-16 max-w-[320px]">
            {reason}
          </p>

          {/* Order Details Card */}
          <div className="w-full bg-surface border border-outline-variant/30 rounded-lg p-4 mb-16">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-on-surface-variant tracking-[0.02em]">订单编号</span>
              <span className="text-base text-primary font-medium">{orderId || '—'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-on-surface-variant tracking-[0.02em]">支付金额</span>
              <span className="text-2xl font-semibold text-primary font-[Manrope]">¥{amount}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="w-full flex flex-col gap-2">
            <button
              onClick={() => navigate(`/checkout${orderId ? `?orderId=${orderId}` : ''}`)}
              className="w-full bg-primary text-on-primary py-3 px-6 rounded font-medium text-sm transition-transform active:scale-[0.98]"
            >
              重新支付
            </button>
            <button
              onClick={() => navigate('/checkout')}
              className="w-full bg-surface-container-lowest text-primary border border-surface-container-highest py-3 px-6 rounded font-medium text-sm transition-colors hover:bg-surface-container-low"
            >
              返回结算页
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
