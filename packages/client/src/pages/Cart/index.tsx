import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { getImageUrl } from '../../utils/image';
import { useCartStore } from '../../stores/cart';
import { useUserStore } from '../../stores/user';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

const CartPage: React.FC = () => {
  const { items, loading, removeItem, updateQuantity, totalCount, totalPrice, fetchCart } = useCartStore();
  const isLoggedIn = useUserStore((s) => s.isLoggedIn);

  const [confirmDelete, setConfirmDelete] = React.useState<string | null>(null);

  useEffect(() => {
    if (isLoggedIn()) {
      fetchCart();
    }
  }, [isLoggedIn, fetchCart]);

  // 防御性处理：确保 items 是数组
  const safeItems = Array.isArray(items) ? items : [];

  if (loading) {
    return (
      <main className="flex-grow max-w-[1280px] mx-auto px-6 w-full py-stack-lg">
        <div className="flex justify-center items-center min-h-[40vh]">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </main>
    );
  }

  if (safeItems.length === 0) {
    return (
      <main className="flex-grow max-w-[1280px] mx-auto px-6 w-full py-stack-lg">
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Icon name="shopping_cart" size={64} className="text-on-surface-variant/40" />
          <p className="font-body-md text-body-md text-on-surface-variant">购物车是空的</p>
          <Link to="/" className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-8 rounded hover:opacity-90 transition-opacity">
            去逛逛
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-grow max-w-[1280px] mx-auto px-6 w-full py-stack-lg">
      <div className="mb-stack-md">
        <h1 className="font-h1 text-h1 text-primary">购物车</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-2">
          您已选择 {totalCount()} 件商品
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-gutter">
        {/* Cart Items */}
        <div className="lg:w-2/3 flex flex-col gap-6">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-variant">
                  <th className="py-4 px-2 font-label-sm text-label-sm text-on-surface-variant font-medium">
                    商品信息
                  </th>
                  <th className="py-4 px-2 font-label-sm text-label-sm text-on-surface-variant font-medium w-24">
                    单价
                  </th>
                  <th className="py-4 px-2 font-label-sm text-label-sm text-on-surface-variant font-medium w-32 text-center">
                    数量
                  </th>
                  <th className="py-4 px-2 font-label-sm text-label-sm text-on-surface-variant font-medium w-24 text-right">
                    小计
                  </th>
                  <th className="py-4 px-2 font-label-sm text-label-sm text-on-surface-variant font-medium w-16 text-center">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {safeItems.map((item) => (
                  <tr key={item.id} className="hover:bg-surface transition-colors border-b border-surface-variant last:border-b-0">
                    <td className="py-6 px-2">
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-20 bg-surface-container-low flex-shrink-0 rounded">
                          <img
                            alt={item.name || ''}
                            className="w-full h-full object-cover mix-blend-multiply p-1"
                            src={getImageUrl(item.image, { width: 400 }) || ''}
                          />
                        </div>
                        <div>
                          <h3 className="font-label-sm text-label-sm text-primary mb-1">
                            {item.name || ''}
                          </h3>
                          {Object.keys(item.specs || {}).length > 0 && (
                            <p className="font-caption text-caption text-on-surface-variant">
                              {Object.values(item.specs || {}).join(" | ")}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-6 px-2 align-middle font-body-md text-body-md text-primary">
                      ¥ {(item.price ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}/{item.unit || '件'}
                    </td>
                    <td className="py-6 px-2 align-middle">
                      <div className="flex items-center justify-center border border-surface-variant rounded h-10 w-28 mx-auto">
                        <button
                          className="w-8 h-full flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                          onClick={() => {
                            const minQty = item.minOrder || 1;
                            const newQty = (item.quantity || 1) - 1;
                            if (newQty < minQty) {
                              setConfirmDelete(item.id);
                            } else {
                              updateQuantity(item.id, newQty);
                            }
                          }}
                        >
                          <Icon name="remove" size={18} />
                        </button>
                        <input
                          className="w-10 h-full text-center font-body-md text-body-md border-none focus:ring-0 p-0 text-primary bg-transparent"
                          type="text"
                          value={item.quantity || 1}
                          readOnly
                        />
                        <button
                          className="w-8 h-full flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                          onClick={() => updateQuantity(item.id, (item.quantity || 1) + 1)}
                        >
                          <Icon name="add" size={18} />
                        </button>
                      </div>
                    </td>
                    <td className="py-6 px-2 align-middle font-body-md text-body-md text-primary font-medium text-right">
                      ¥ {((item.price ?? 0) * (item.quantity || 1)).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-6 px-2 align-middle text-center">
                      <button
                        className="text-on-surface-variant hover:text-error transition-colors p-2 flex items-center justify-center mx-auto"
                        onClick={() => removeItem(item.id)}
                        aria-label="删除"
                      >
                        <Icon name="delete" size={20} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:w-1/3">
          <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6 sticky top-24">
            <h3 className="font-h3 text-h3 text-primary mb-6">订单摘要</h3>
            <div className="flex flex-col gap-3 mb-6 pb-6 border-b border-surface-variant">
              <div className="flex justify-between">
                <span className="font-body-md text-body-md text-on-surface-variant">商品小计</span>
                <span className="font-body-md text-body-md text-primary">
                  ¥ {totalPrice().toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-body-md text-body-md text-on-surface-variant">运费</span>
                <span className="font-body-md text-body-md text-primary">免运费</span>
              </div>
            </div>
            <div className="flex justify-between mb-6">
              <span className="font-label-sm text-label-sm text-primary font-medium">合计</span>
              <span className="font-h3 text-h3 text-primary">
                ¥ {totalPrice().toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <Link
              to="/checkout"
              className="block w-full bg-primary text-on-primary font-label-sm text-label-sm py-4 rounded text-center hover:opacity-90 transition-opacity"
            >
              去结算
            </Link>
          </div>
        </div>
      </div>
      {/* 删除确认弹窗 */}
      <ConfirmModal
        open={!!confirmDelete}
        title="移除商品"
        message={(() => {
          const item = safeItems.find(i => i.id === confirmDelete);
          const minQty = item?.minOrder || 1;
          return minQty > 1
            ? `该商品起订量为 ${minQty}${item?.unit || '件'}，是否从购物车移除？`
            : '确定要从购物车移除该商品吗？';
        })()}
        confirmText="移除"
        variant="error"
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) {
            removeItem(confirmDelete);
            setConfirmDelete(null);
          }
        }}
      />
    </main>
  );
};

export default CartPage;
