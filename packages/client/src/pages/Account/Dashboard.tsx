import React, { useState, useEffect } from 'react';
import { parseAmount } from '../../utils/money';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { useUserStore } from '../../stores/user';
import { orderService } from '../../services/order';
import { profileService, type ProfileData } from '../../services/profile';

const Dashboard: React.FC = () => {
  const { user } = useUserStore();
  const [orderStats, setOrderStats] = useState<Record<string, number>>({});
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [balance, setBalance] = useState<string>('0.00');

  useEffect(() => {
    // 获取订单统计
    orderService.getOrderStats().then(setOrderStats).catch(() => {});

    // 获取 profile 信息（含余额）
    profileService.getProfile().then((data) => {
      if (data) {
        setProfile(data);
        if (data.enterprise?.balance) {
          setBalance(data.enterprise.balance);
        }
      }
    }).catch(() => {});
  }, []);

  const orderStatusItems = [
    { key: 'PENDING_PAYMENT', label: '待付款', icon: 'schedule', statusParam: 'PENDING_PAYMENT' },
    { key: 'PENDING_SHIPMENT', label: '待发货', icon: 'local_shipping', statusParam: 'PENDING_SHIPMENT' },
    { key: 'SHIPPED', label: '待收货', icon: 'inventory_2', statusParam: 'SHIPPED' },
    { key: 'REFUND_REQUESTED', label: '退款/售后', icon: 'undo', statusParam: 'REFUND_REQUESTED' },
  ];

  const displayName = profile?.realName || user?.nickname || '用户';
  const displayCompany = profile?.enterprise?.name || user?.company || '';
  const displayPhone = profile?.phone || user?.phone || '';
  const displayEmail = profile?.email || user?.email || '';

  const formatBalance = (val: string): string => {
    const num = parseAmount(val);
    
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
  };

  return (
    <div className="flex flex-col gap-stack-md">
      {/* User Info Card */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center text-2xl font-bold text-primary overflow-hidden border border-surface-variant">
            {profile?.avatar || user?.avatar ? (
              <img src={profile?.avatar || user?.avatar} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <span>{displayName.charAt(0)}</span>
            )}
          </div>
          <div>
            <h2 className="font-h3 text-h3 text-primary mb-1">{displayName}</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              {displayCompany}
            </p>
            <p className="font-caption text-caption text-on-surface-variant mt-1">
              {displayPhone} {displayEmail ? `· ${displayEmail}` : ''}
            </p>
          </div>
        </div>
        <Link
          to="/account/profile"
          className="flex items-center gap-2 px-4 py-2 border border-surface-variant rounded font-label-sm text-label-sm text-primary hover:bg-surface-container-low transition-colors"
        >
          <Icon name="edit" size={16} /> 编辑资料
        </Link>
      </section>

      {/* Order Status */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-h3 text-h3 text-primary">我的订单</h3>
          <Link
            to="/account/orders"
            className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary flex items-center gap-1 transition-colors"
          >
            全部订单 <Icon name="arrow_forward" size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {orderStatusItems.map((item) => {
            const count = orderStats[item.key] || 0;
            return (
              <Link
                key={item.key}
                to={`/account/orders?status=${item.statusParam}`}
                className="flex flex-col items-center gap-2 py-6 rounded hover:bg-surface-container-low transition-colors relative"
              >
                <Icon name={item.icon} size={28} className="text-on-surface-variant" />
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  {item.label}
                </span>
                {count > 0 && (
                  <span className="absolute top-4 right-1/4 bg-error text-on-error text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full px-1">
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Account Balance */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-h3 text-h3 text-primary">账户余额</h3>
          <Link
            to="/account/fund"
            className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary flex items-center gap-1 transition-colors"
          >
            查看明细 <Icon name="arrow_forward" size={16} />
          </Link>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <span className="font-caption text-caption text-on-surface-variant block mb-1">可用余额</span>
            <span className="font-h2 text-h2 text-primary">¥{formatBalance(balance)}</span>
          </div>
          <Link
            to="/account/recharge"
            className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-8 rounded hover:opacity-90 transition-opacity"
          >
            充值
          </Link>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <h3 className="font-h3 text-h3 text-primary mb-6">常用功能</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { label: '地址管理', path: '/account/address' },
            { label: '资金管理', path: '/account/fund' },
            { label: '发票管理', path: '/account/invoice' },
            { label: '修改密码', path: '/account/security' },
          ].map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="flex items-center justify-between py-4 px-4 rounded hover:bg-surface-container-low transition-colors"
            >
              <span className="font-label-sm text-label-sm text-on-surface">{item.label}</span>
              <Icon name="chevron_right" size={20} className="text-on-surface-variant" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
