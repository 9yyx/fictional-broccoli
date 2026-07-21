import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { cancelOrder, getOrderBySn, requestPayment } from '../api';
import type { Order } from '../types';

export default function OrderDetailPage() {
  const { orderSn } = useParams<{ orderSn: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (orderSn) loadOrder(orderSn);
  }, [orderSn]);

  async function loadOrder(sn: string) {
    try {
      setLoading(true);
      const data = await getOrderBySn(sn);
      setOrder(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePay() {
    if (!order) return;
    try {
      const payment = await requestPayment(order.order_sn);
      window.open(payment.payment_url, '_blank', 'noopener,noreferrer');
      setStatusMessage('支付页面已打开，请在新的页面中完成支付');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleCancel() {
    if (!order) return;
    if (!confirm('确定要取消这个订单吗？')) return;
    try {
      const cancelled = await cancelOrder(order.order_sn);
      setOrder(cancelled);
      setStatusMessage('订单已取消');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      pending_payment: '待支付',
      paid: '已支付',
      shipped: '已发货',
      delivered: '已签收',
      completed: '已完成',
      cancelled: '已取消',
      refunding: '退款中',
      refunded: '已退款',
    };
    return map[status] || status;
  }

  function getStatusColor(status: string): string {
    if (status === 'pending_payment') return '#faad14';
    if (status === 'paid' || status === 'completed') return '#52c41a';
    if (status === 'cancelled' || status === 'refunded') return '#ff4d4f';
    if (status === 'shipped' || status === 'delivered') return '#1677ff';
    return '#666';
  }

  if (loading) {
    return <div className="page-container"><div className="card loading-state">⏳ 加载订单...</div></div>;
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="message error">{error}</div>
        <button className="nav-btn" onClick={() => navigate('/orders')}>← 返回订单列表</button>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="page-container">
        <div className="card empty-state">订单不存在</div>
        <button className="nav-btn" onClick={() => navigate('/orders')}>← 返回订单列表</button>
      </div>
    );
  }

  return (
    <div className="page-container">
      <button className="back-btn" onClick={() => navigate('/orders')}>← 返回订单列表</button>

      {statusMessage && <div className="message">{statusMessage}</div>}

      <div className="order-detail-full">
        {/* Order header */}
        <section className="card order-header">
          <div className="card-header">
            <h2>📋 订单详情</h2>
            <span className="status-badge" style={{ background: getStatusColor(order.status), color: '#fff', padding: '4px 12px', borderRadius: '12px' }}>
              {getStatusLabel(order.status)}
            </span>
          </div>
          <div className="order-info-grid">
            <div className="info-item">
              <span className="info-label">订单编号</span>
              <strong>{order.order_sn}</strong>
            </div>
            <div className="info-item">
              <span className="info-label">创建时间</span>
              <span>{new Date(order.created_at).toLocaleString('zh-CN')}</span>
            </div>
            <div className="info-item">
              <span className="info-label">订单状态</span>
              <span style={{ color: getStatusColor(order.status), fontWeight: 600 }}>
                {getStatusLabel(order.status)}
              </span>
            </div>
          </div>
        </section>

        {/* Order items */}
        <section className="card">
          <h3>商品明细</h3>
          <table className="order-items-table">
            <thead>
              <tr>
                <th>商品</th>
                <th>单价</th>
                <th>数量</th>
                <th>小计</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.sku?.name || `SKU #${item.sku_id}`}</td>
                  <td>¥{item.price}</td>
                  <td>{item.quantity}</td>
                  <td className="price">¥{(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Price breakdown */}
        <section className="card">
          <h3>费用明细</h3>
          <div className="price-breakdown">
            <div className="breakdown-row">
              <span>商品总价</span>
              <span>¥{order.total_amount}</span>
            </div>
            {order.promotion_amount > 0 && (
              <div className="breakdown-row discount">
                <span>促销优惠</span>
                <span>-¥{order.promotion_amount}</span>
              </div>
            )}
            {order.coupon_discount_amount > 0 && (
              <div className="breakdown-row discount">
                <span>优惠券抵扣</span>
                <span>-¥{order.coupon_discount_amount}</span>
              </div>
            )}
            <div className="breakdown-row total">
              <span>实付金额</span>
              <strong className="price">¥{order.pay_amount}</strong>
            </div>
          </div>
        </section>

        {/* Shipping info */}
        <section className="card">
          <h3>收货信息</h3>
          <div className="shipping-info">
            <div className="info-row">
              <span className="info-label">收货人</span>
              <span>{order.receiver_name}</span>
            </div>
            <div className="info-row">
              <span className="info-label">联系电话</span>
              <span>{order.receiver_phone}</span>
            </div>
            <div className="info-row">
              <span className="info-label">收货地址</span>
              <span>{order.receiver_address}</span>
            </div>
            {order.notes && (
              <div className="info-row">
                <span className="info-label">备注</span>
                <span>{order.notes}</span>
              </div>
            )}
          </div>
        </section>

        {/* Actions */}
        <section className="card order-actions-section">
          {order.status === 'pending_payment' && (
            <>
              <button className="primary-btn" onClick={handlePay}>💳 立即支付</button>
              <button className="danger-btn" onClick={handleCancel}>取消订单</button>
            </>
          )}
          {order.status === 'paid' && (
            <div className="message">订单已支付，请耐心等待发货 📦</div>
          )}
          {order.status === 'shipped' && (
            <div className="message">商品已发货，请注意查收 🚚</div>
          )}
          {order.status === 'completed' && (
            <div className="message">订单已完成 ✅</div>
          )}
          {order.status === 'cancelled' && (
            <div className="message">订单已取消</div>
          )}
        </section>
      </div>
    </div>
  );
}
