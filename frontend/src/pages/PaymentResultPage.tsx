import { useNavigate, useSearchParams } from 'react-router-dom';

export default function PaymentResultPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Determine result type from URL: /payment/success or /payment/failure
  const isSuccess = window.location.pathname.includes('success');
  const orderSn = searchParams.get('order_sn') || searchParams.get('out_trade_no') || '';

  return (
    <div className="page-container">
      <div className="payment-result-page">
        <div className={`payment-result-card ${isSuccess ? 'success' : 'failure'}`}>
          <div className="payment-icon">
            {isSuccess ? '✅' : '❌'}
          </div>
          <h2>{isSuccess ? '支付成功！' : '支付失败'}</h2>
          <p className="payment-message">
            {isSuccess
              ? '感谢您的购买，我们将尽快为您发货。'
              : '支付未完成，请重试或选择其他支付方式。'}
          </p>

          {orderSn && (
            <div className="payment-order-info">
              <span>订单编号：</span>
              <strong>{orderSn}</strong>
            </div>
          )}

          <div className="payment-actions">
            {isSuccess ? (
              <>
                <button className="primary-btn" onClick={() => navigate(`/orders/${orderSn}`)}>
                  📋 查看订单
                </button>
                <button className="nav-btn" onClick={() => navigate('/')}>
                  🏪 继续购物
                </button>
              </>
            ) : (
              <>
                {orderSn && (
                  <button className="primary-btn" onClick={() => navigate(`/orders/${orderSn}`)}>
                    🔄 重新支付
                  </button>
                )}
                <button className="nav-btn" onClick={() => navigate('/orders')}>
                  📋 查看订单列表
                </button>
                <button className="nav-btn" onClick={() => navigate('/')}>
                  🏪 返回首页
                </button>
              </>
            )}
          </div>
        </div>

        {/* Payment guide */}
        <div className="card payment-guide">
          <h3>💰 支付说明</h3>
          <ul>
            <li>本平台使用支付宝进行在线支付</li>
            <li>支付成功后，订单状态将自动更新为"已支付"</li>
            <li>如遇到支付问题，请联系客服获取帮助</li>
            <li>未支付订单将在24小时后自动取消</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
