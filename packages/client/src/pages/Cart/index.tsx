import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Checkbox, InputNumber, Button, Empty, message } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useCartStore } from '@/stores/cart';
import './index.less';

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, removeItem, updateQuantity, toggleCheck, toggleCheckAll, totalPrice, checkedItems } = useCartStore();

  const allChecked = items.length > 0 && items.every((i) => i.checked);
  const checkedCount = checkedItems().length;

  const handleCheckout = () => {
    if (checkedCount === 0) {
      message.warning('请选择要结算的商品');
      return;
    }
    navigate('/checkout');
  };

  const handleDelete = (id: string) => {
    removeItem(id);
    message.success('已移除商品');
  };

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <div className="cart-container">
          <h1 className="cart-title">购物车</h1>
          <Empty
            description="购物车是空的"
            style={{ padding: '80px 0' }}
          >
            <Button type="primary" onClick={() => navigate('/')}>
              去逛逛
            </Button>
          </Empty>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-container">
        <h1 className="cart-title">购物车</h1>

        <div className="cart-content">
          <div className="cart-main">
            {/* Table Header */}
            <div className="cart-header">
              <div className="cart-header-check">
                <Checkbox
                  checked={allChecked}
                  onChange={(e) => toggleCheckAll(e.target.checked)}
                />
                <span>全选</span>
              </div>
              <div className="cart-header-product">商品信息</div>
              <div className="cart-header-price">单价</div>
              <div className="cart-header-quantity">数量</div>
              <div className="cart-header-subtotal">小计</div>
              <div className="cart-header-action">操作</div>
            </div>

            {/* Cart Items */}
            <div className="cart-items">
              {items.map((item) => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-check">
                    <Checkbox
                      checked={item.checked}
                      onChange={() => toggleCheck(item.id)}
                    />
                  </div>
                  <div className="cart-item-product">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="cart-item-image"
                    />
                    <div className="cart-item-info">
                      <h3 className="cart-item-name">{item.name}</h3>
                      <p className="cart-item-specs">
                        {Object.entries(item.specs).map(([k, v]) => `${k}: ${v}`).join(' / ')}
                      </p>
                    </div>
                  </div>
                  <div className="cart-item-price">
                    ¥{item.price.toFixed(2)}
                  </div>
                  <div className="cart-item-quantity">
                    <InputNumber
                      min={1}
                      max={item.stock}
                      value={item.quantity}
                      onChange={(val) => val && updateQuantity(item.id, val)}
                      size="small"
                    />
                  </div>
                  <div className="cart-item-subtotal">
                    ¥{(item.price * item.quantity).toFixed(2)}
                  </div>
                  <div className="cart-item-action">
                    <button
                      className="cart-item-delete"
                      onClick={() => handleDelete(item.id)}
                      aria-label="删除"
                    >
                      <DeleteOutlined />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="cart-summary">
            <div className="cart-summary-card">
              <h3 className="cart-summary-title">订单摘要</h3>
              <div className="cart-summary-row">
                <span>已选商品</span>
                <span>{checkedCount} 件</span>
              </div>
              <div className="cart-summary-row">
                <span>商品总价</span>
                <span>¥{totalPrice().toFixed(2)}</span>
              </div>
              <div className="cart-summary-row">
                <span>运费</span>
                <span className="free-shipping">免运费</span>
              </div>
              <div className="cart-summary-divider" />
              <div className="cart-summary-total">
                <span>合计</span>
                <span className="total-price">¥{totalPrice().toFixed(2)}</span>
              </div>
              <Button
                type="primary"
                block
                size="large"
                className="cart-checkout-btn"
                onClick={handleCheckout}
                disabled={checkedCount === 0}
              >
                去结算 ({checkedCount})
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
