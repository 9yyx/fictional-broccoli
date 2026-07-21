import { useEffect, useState } from 'react';
import { claimCoupon, getCouponTemplates, getMyCoupons } from '../api';
import type { CouponTemplate, UserCoupon } from '../types';

export default function CouponsPage() {
  const [templates, setTemplates] = useState<CouponTemplate[]>([]);
  const [myCoupons, setMyCoupons] = useState<UserCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [tpl, mine] = await Promise.all([
        getCouponTemplates(),
        getMyCoupons().catch(() => [] as UserCoupon[]),
      ]);
      setTemplates(tpl);
      setMyCoupons(mine);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleClaim(templateId: number) {
    try {
      const coupon = await claimCoupon(templateId);
      setMyCoupons((prev) => [coupon, ...prev]);
      setStatusMessage('🎫 优惠券领取成功！');
      setTimeout(() => setStatusMessage(''), 2000);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function formatDate(dateStr?: string | null): string {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('zh-CN');
  }

  if (loading) {
    return <div className="page-container"><div className="card loading-state">⏳ 加载优惠券...</div></div>;
  }

  return (
    <div className="page-container">
      <h2>🎫 优惠券中心</h2>

      {error && <div className="message error">{error}</div>}
      {statusMessage && <div className="message">{statusMessage}</div>}

      <div className="coupons-grid">
        {/* Available coupons */}
        <section className="card">
          <div className="card-header">
            <h3>可领取优惠券</h3>
            <span>{templates.length} 张</span>
          </div>
          <div className="coupon-list">
            {templates.map((coupon) => (
              <div key={coupon.id} className="coupon-card">
                <div className="coupon-value">
                  {coupon.type === 'fixed' ? (
                    <><span className="coupon-currency">¥</span><span className="coupon-amount">{coupon.discount_value}</span></>
                  ) : (
                    <><span className="coupon-amount">{coupon.discount_value}</span><span className="coupon-currency">%</span></>
                  )}
                </div>
                <div className="coupon-info">
                  <strong>{coupon.name}</strong>
                  <p>{coupon.description || '无使用说明'}</p>
                  <div className="coupon-meta">
                    {coupon.min_amount && coupon.min_amount > 0 && (
                      <span>满¥{coupon.min_amount}可用</span>
                    )}
                    {coupon.valid_from && coupon.valid_to && (
                      <span>{formatDate(coupon.valid_from)} ~ {formatDate(coupon.valid_to)}</span>
                    )}
                    {coupon.remaining_quantity != null && (
                      <span>剩余 {coupon.remaining_quantity}/{coupon.total_quantity}</span>
                    )}
                  </div>
                </div>
                <button
                  className="primary-btn"
                  onClick={() => handleClaim(coupon.id)}
                  disabled={coupon.remaining_quantity === 0}
                >
                  {coupon.remaining_quantity === 0 ? '已抢光' : '立即领取'}
                </button>
              </div>
            ))}
            {templates.length === 0 && <div className="empty-state">暂无可用优惠券</div>}
          </div>
        </section>

        {/* My coupons */}
        <section className="card">
          <div className="card-header">
            <h3>我的优惠券</h3>
            <span>{myCoupons.length} 张</span>
          </div>
          <div className="coupon-list">
            {myCoupons.map((coupon) => (
              <div key={coupon.id} className={`coupon-card ${coupon.status === 'used' ? 'used' : ''}`}>
                <div className="coupon-value">
                  {coupon.template?.type === 'fixed' ? (
                    <><span className="coupon-currency">¥</span><span className="coupon-amount">{coupon.template?.discount_value}</span></>
                  ) : (
                    <><span className="coupon-amount">{coupon.template?.discount_value}</span><span className="coupon-currency">%</span></>
                  )}
                </div>
                <div className="coupon-info">
                  <strong>{coupon.template?.name || `优惠券 #${coupon.template_id}`}</strong>
                  <div className="coupon-meta">
                    <span className={`coupon-status ${coupon.status}`}>
                      {coupon.status === 'unused' ? '未使用' : coupon.status === 'used' ? '已使用' : '已过期'}
                    </span>
                    {coupon.expires_at && (
                      <span>有效期至 {formatDate(coupon.expires_at)}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {myCoupons.length === 0 && <div className="empty-state">还没有领取优惠券</div>}
          </div>
        </section>
      </div>
    </div>
  );
}
