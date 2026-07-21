import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { requestPayment } from '../api';
import type { Order } from '../types';

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('shop_orders');
    if (saved) {
      try { setOrders(JSON.parse(saved)); } catch { setOrders([]); }
    }
  }, []);

  async function handlePay(orderSn: string) {
    try {
      const payment = await requestPayment(orderSn);
      window.open(payment.payment_url, '_blank', 'noopener,noreferrer');
      setStatusMessage('支付页面已打开');
    } catch (err) {
      setStatusMessage((err as Error).message);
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
    };
    return map[status] || status;
  }

  function getStatusClass(status: string): string {
    if (status === 'pending_payment') return 'status-pending';
    if (status === 'paid' || status === 'completed') return 'status-success';
    if (status === 'cancelled') return 'status-cancelled';
    if (status === 'shipped' || status === 'delivered') return 'status-info';
    return '';
  }

  return (
    <div className="page-container">
      <h2>📋 我的订单</h2>

      {statusMessage && <div className="message">{statusMessage}</div>}

      {orders.length > 0 ? (
        <div className="order-list">
          {orders.map((order) => (
            <div key={order.id || order.order_sn} className="card order-card" onClick={() => navigate(`/orders/${order.order_sn}`)} style={{ cursor: 'pointer' }}>
              <div className="card-header">
                <div>
                  <strong>订单号：{order.order_sn}</strong>
                  <span className={`order-status ${getStatusClass(order.status)}`}>
                    {getStatusLabel(order.status)}
                  </span>
                </div>
                <span className="price">¥{order.pay_amount}</span>
              </div>
              <div className="order-meta">
                <span>收货人：{order.receiver_name}</span>
                <span>{new Date(order.created_at).toLocaleString('zh-CN')}</span>
              </div>
              {order.items && order.items.length > 0 && (
                <div className="order-items-preview">
                  {order.items.slice(0, 3).map((item) => (
                    <span key={item.id} className="item-tag">
                      {item.sku?.name || `商品#${item.sku_id}`} × {item.quantity}
                    </span>
                  ))}
                  {order.items.length > 3 && <span className="item-tag">+{order.items.length - 3}件</span>}
                </div>
              )}
              <div className="order-actions" onClick={(e) => e.stopPropagation()}>
                <button className="nav-btn" onClick={() => navigate(`/orders/${order.order_sn}`)}>查看详情</button>
                {order.status === 'pending_payment' && (
                  <button className="primary-btn" onClick={() => handlePay(order.order_sn)}>去支付</button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty-state">
          <p>暂无订单</p>
          <button className="primary-btn" onClick={() => navigate('/')}>去逛逛</button>
        </div>
      )}
    </div>
  );
}
