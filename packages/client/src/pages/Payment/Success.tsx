import { useSearchParams, useNavigate } from 'react-router-dom';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orderId = searchParams.get('orderId') || '';
  const amount = searchParams.get('amount') || '0.00';
  const paymentMethod = searchParams.get('paymentMethod') || '余额预付款';
  const receiver = searchParams.get('receiver') || '';
  const address = searchParams.get('address') || '';
  const estimatedDelivery = searchParams.get('estimatedDelivery') || '';

  return (
    <div className="bg-surface-bright text-on-surface min-h-screen flex flex-col antialiased">
      {/* Simple Transactional Header */}
      <header className="w-full bg-surface-container-lowest border-b border-surface-variant h-16 flex items-center px-8 z-50">
        <div className="font-semibold text-2xl text-primary tracking-tighter font-[Manrope]">
          Aura (灵光)
        </div>
        <div className="ml-auto text-sm font-medium text-on-surface-variant flex items-center space-x-2">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>
            lock
          </span>
          <span>安全支付</span>
        </div>
      </header>

      <main className="flex-grow flex flex-col items-center justify-center py-16 px-8 max-w-[1280px] mx-auto w-full">
        {/* Success Card */}
        <div className="w-full max-w-[600px] bg-surface-container-lowest border border-surface-variant rounded-lg p-8 flex flex-col items-center text-center shadow-[0px_10px_30px_rgba(0,0,0,0.04)]">
          <div className="w-20 h-20 bg-primary-fixed rounded-full flex items-center justify-center mb-4 text-primary">
            <span
              className="material-symbols-outlined text-[40px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              check_circle
            </span>
          </div>
          <h1 className="text-[32px] font-semibold leading-[1.3] tracking-[-0.01em] text-primary mb-2 font-[Manrope]">
            支付成功
          </h1>
          <p className="text-base text-on-surface-variant mb-8">
            感谢您的购买，我们将尽快为您发货。
          </p>

          <div className="w-full border-t border-surface-variant pt-4 mb-8 flex flex-col items-center">
            <span className="text-sm font-medium text-on-surface-variant mb-2 tracking-[0.02em]">
              实付金额
            </span>
            <span className="text-[40px] font-bold leading-[1.2] tracking-tight text-primary font-[Manrope]">
              ¥{amount}
            </span>
            <div className="flex items-center space-x-2 mt-2 text-on-surface-variant bg-surface-container-low px-4 py-1.5 rounded-full">
              <span className="material-symbols-outlined text-sm">account_balance_wallet</span>
              <span className="text-xs">支付方式: {paymentMethod}</span>
            </div>
          </div>

          <div className="w-full flex flex-col sm:flex-row gap-4 justify-center mt-4">
            <button
              onClick={() => navigate(`/order/detail/${orderId}`)}
              className="inline-flex items-center justify-center bg-surface-container-lowest text-primary border border-surface-variant hover:bg-surface-container transition-colors duration-200 py-3 px-6 rounded font-medium text-sm min-w-[140px]"
            >
              查看订单
            </button>
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-inverse-surface transition-colors duration-200 py-3 px-6 rounded font-medium text-sm min-w-[140px]"
            >
              返回首页
            </button>
          </div>
        </div>

        {/* Order Summary Detail */}
        {orderId && (
          <div className="w-full max-w-[600px] mt-8 bg-surface-container-lowest border border-surface-variant rounded-lg p-4">
            <h3 className="text-sm font-medium text-primary mb-4 border-b border-surface-variant pb-2 tracking-[0.02em]">
              订单信息
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-xs text-on-surface-variant w-24">订单编号</span>
                <span className="text-base text-primary flex-1 text-right">{orderId}</span>
              </div>
              {receiver && (
                <div className="flex justify-between items-start">
                  <span className="text-xs text-on-surface-variant w-24">收货人</span>
                  <span className="text-base text-primary flex-1 text-right">
                    {receiver}
                    {address && <><br />{address}</>}
                  </span>
                </div>
              )}
              {estimatedDelivery && (
                <div className="flex justify-between items-start">
                  <span className="text-xs text-on-surface-variant w-24">预计送达</span>
                  <span className="text-base text-primary flex-1 text-right">{estimatedDelivery}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
