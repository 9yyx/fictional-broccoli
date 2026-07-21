import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearCart, createOrder, getCart, removeCartItem, updateCartItem } from '../api';
import type { Cart, CreateOrderRequest } from '../types';

export default function CartCheckoutPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Address form
  const [receiverName, setReceiverName] = useState('张三');
  const [receiverPhone, setReceiverPhone] = useState('13800138000');
  const [receiverAddress, setReceiverAddress] = useState('北京市朝阳区某某街道100号');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    loadCart();
  }, []);

  async function loadCart() {
    try {
      setLoading(true);
      const data = await getCart();
      setCart(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateQuantity(itemId: number, quantity: number) {
    try {
      const updated = await updateCartItem(itemId, quantity);
      setCart(updated);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleRemoveItem(itemId: number) {
    try {
      const updated = await removeCartItem(itemId);
      setCart(updated);
      setStatusMessage('已移除商品');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleClearCart() {
    if (!confirm('确定要清空购物车吗？')) return;
    try {
      const updated = await clearCart();
      setCart(updated);
      setStatusMessage('购物车已清空');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleCheckout() {
    if (!cart?.items.length) {
      setStatusMessage('购物车为空，无法结算');
      return;
    }
    if (!receiverName || !receiverPhone || !receiverAddress) {
      setStatusMessage('请填写完整的收货信息');
      return;
    }

    const payload: CreateOrderRequest = {
      receiver_name: receiverName,
      receiver_phone: receiverPhone,
      receiver_address: receiverAddress,
      notes: notes || null,
    };

    try {
      setSubmitting(true);
      setError('');
      const order = await createOrder(payload);
      setStatusMessage(`订单创建成功：${order.order_sn}`);
      await loadCart(); // Refresh cart
      navigate(`/orders/${order.order_sn}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const totalItems = useMemo(() => cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0, [cart]);
  const totalPrice = useMemo(() => cart?.items.reduce((sum, item) => sum + item.quantity * item.price, 0) ?? 0, [cart]);

  if (loading) {
    return <div className="page-container"><div className="card loading-state">⏳ 加载购物车...</div></div>;
  }

  return (
    <div className="page-container">
      <h2>🛒 购物车结算</h2>

      {error && <div className="message error">{error}</div>}
      {statusMessage && <div className="message">{statusMessage}</div>}

      <div className="checkout-grid">
        {/* Cart items */}
        <section className="card cart-section">
          <div className="card-header">
            <h3>购物车商品 ({totalItems} 件)</h3>
            {cart?.items.length ? (
              <button className="danger-btn" onClick={handleClearCart}>清空购物车</button>
            ) : null}
          </div>
          {cart?.items.length ? (
            <ul className="cart-item-list">
              {cart.items.map((item) => (
                <li key={item.id} className="cart-item">
                  <div className="cart-item-info">
                    <strong>{item.sku.name}</strong>
                    <div className="cart-item-meta">
                      <span className="price">¥{item.price}</span>
                      <span>× {item.quantity}</span>
                      <span className="item-subtotal">小计 ¥{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="cart-item-actions">
                    <div className="quantity-control small">
                      <button onClick={() => handleUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}>−</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}>+</button>
                    </div>
                    <button className="danger-btn" onClick={() => handleRemoveItem(item.id)}>删除</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <p>购物车是空的</p>
              <button className="primary-btn" onClick={() => navigate('/')}>去逛逛</button>
            </div>
          )}
          <div className="cart-summary">
            <div className="summary-row">
              <span>商品总计</span>
              <strong className="price">¥{totalPrice.toFixed(2)}</strong>
            </div>
          </div>
        </section>

        {/* Checkout form */}
        {cart?.items.length ? (
          <section className="card checkout-form-section">
            <h3>📦 收货信息</h3>
            <div className="form-group">
              <label>收货人 *</label>
              <input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="请输入收货人姓名" />
            </div>
            <div className="form-group">
              <label>联系电话 *</label>
              <input value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} placeholder="请输入手机号码" />
            </div>
            <div className="form-group">
              <label>收货地址 *</label>
              <input value={receiverAddress} onChange={(e) => setReceiverAddress(e.target.value)} placeholder="请输入详细地址" />
            </div>
            <div className="form-group">
              <label>备注</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="订单备注（选填）" rows={3} />
            </div>

            <div className="checkout-total">
              <div className="summary-row">
                <span>应付金额</span>
                <strong className="price">¥{totalPrice.toFixed(2)}</strong>
              </div>
              <button
                className="primary-btn checkout-btn"
                onClick={handleCheckout}
                disabled={submitting || !cart?.items.length}
              >
                {submitting ? '提交中...' : `提交订单 (¥${totalPrice.toFixed(2)})`}
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
