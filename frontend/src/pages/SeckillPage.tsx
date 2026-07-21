import { useEffect, useState } from 'react';
import {
  createSeckillOrder,
  getSeckillActivities,
  getSeckillActivity,
  getSeckillOrderStatus,
} from '../api';
import type { SeckillActivity, SeckillActivityPublic } from '../types';

// ---- Status helpers ----
const STATUS_LABEL: Record<string, string> = {
  PENDING: '即将开始',
  ACTIVE: '进行中',
  ENDED: '已结束',
  CANCELLED: '已取消',
};
const STATUS_CLASS: Record<string, string> = {
  PENDING: 'upcoming',
  ACTIVE: 'active',
  ENDED: 'ended',
  CANCELLED: 'ended',
};

// ---- Countdown helpers ----
function formatCountdown(diffMs: number): string {
  if (diffMs <= 0) return '00:00:00';
  const h = Math.floor(diffMs / 3600000);
  const m = Math.floor((diffMs % 3600000) / 60000);
  const s = Math.floor((diffMs % 60000) / 1000);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface CountdownInfo {
  label: string;
  isUrgent: boolean;
}

function getCountdown(startTime: string, endTime: string, now: number): CountdownInfo {
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  if (now < start) {
    const d = start - now;
    return { label: `距开始 ${formatCountdown(d)}`, isUrgent: d < 3600000 };
  }
  if (now < end) {
    const d = end - now;
    return { label: `距结束 ${formatCountdown(d)}`, isUrgent: d < 1800000 };
  }
  return { label: '已结束', isUrgent: false };
}

// ---- Ticking clock ----
function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

export default function SeckillPage() {
  const [activities, setActivities] = useState<SeckillActivityPublic[]>([]);
  // Expanded activities (with products loaded)
  const [expandedMap, setExpandedMap] = useState<Record<number, SeckillActivity>>({});
  const [expandingId, setExpandingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [buyingSku, setBuyingSku] = useState<number | null>(null);

  const now = useNow(activities.length > 0);

  useEffect(() => {
    loadActivities();
  }, []);

  async function loadActivities() {
    try {
      setLoading(true);
      setError('');
      const data = await getSeckillActivities();
      setActivities(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function toggleExpand(activityId: number) {
    // Already expanded → collapse
    if (expandedMap[activityId]) {
      setExpandedMap((prev) => {
        const next = { ...prev };
        delete next[activityId];
        return next;
      });
      return;
    }
    // Expanding
    setExpandingId(activityId);
    try {
      const detail = await getSeckillActivity(activityId);
      setExpandedMap((prev) => ({ ...prev, [activityId]: detail }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setExpandingId(null);
    }
  }

  async function handleBuy(activityId: number, skuId: number) {
    try {
      setBuyingSku(skuId);
      setError('');
      setStatusMessage('');
      const result = await createSeckillOrder(activityId, {
        sku_id: skuId,
        quantity: 1,
        receiver_name: '秒杀用户',
        receiver_phone: '13800138000',
        receiver_address: '北京市朝阳区',
        notes: '秒杀订单',
      });
      const status = await getSeckillOrderStatus(result.request_id);
      setStatusMessage(status.message ?? '秒杀请求已提交');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBuyingSku(null);
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="card loading-state">⏳ 加载秒杀活动...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h2>⚡ 限时秒杀</h2>

      {error && <div className="message error">{error}</div>}
      {statusMessage && <div className="message">{statusMessage}</div>}

      {activities.length === 0 && (
        <div className="card empty-state">暂无秒杀活动</div>
      )}

      <div className="seckill-activity-list">
        {activities.map((activity) => {
          const cd = getCountdown(activity.start_time, activity.end_time, now);
          const isExpanded = !!expandedMap[activity.id];
          const isLoading = expandingId === activity.id;
          const detail = expandedMap[activity.id];
          const canBuy = activity.status === 'ACTIVE';

          return (
            <div key={activity.id} className="seckill-activity-card card">
              {/* ---- Header row ---- */}
              <div className="seckill-row-header">
                <div className="seckill-title">
                  <h3>{activity.name}</h3>
                  <span className={`activity-status ${STATUS_CLASS[activity.status] || ''}`}>
                    {STATUS_LABEL[activity.status] || activity.status}
                  </span>
                </div>
                <div className={`seckill-countdown ${cd.isUrgent ? 'urgent' : ''}`}>
                  {cd.label}
                </div>
              </div>

              <p className="activity-desc">{activity.description || '暂无描述'}</p>

              <div className="activity-time-row">
                <span>{new Date(activity.start_time).toLocaleString('zh-CN')}</span>
                <span> — </span>
                <span>{new Date(activity.end_time).toLocaleString('zh-CN')}</span>
              </div>

              {/* ---- Toggle button ---- */}
              <button
                className="expand-btn"
                onClick={() => toggleExpand(activity.id)}
              >
                {isLoading ? '⏳ 加载中...' : isExpanded ? '收起商品 ▲' : '查看秒杀商品 ▼'}
              </button>

              {/* ---- Products (expandable) ---- */}
              {isExpanded && detail && (
                <div className="seckill-products-inline">
                  {detail.products.map((product) => (
                    <div key={product.id} className="seckill-product-row">
                      <div className="product-main">
                        <strong>{product.sku?.name || `SKU #${product.sku_id}`}</strong>
                        <div className="product-prices">
                          {product.sku?.price && (
                            <span className="original-price">¥{product.sku.price}</span>
                          )}
                          <span className="price seckill-price">¥{product.seckill_price}</span>
                        </div>
                        <span className="product-limit">
                          库存 {product.seckill_stock} · 限购 {product.purchase_limit} 件
                        </span>
                      </div>
                      <button
                        className={`primary-btn seckill-btn`}
                        disabled={!canBuy || buyingSku === product.id}
                        onClick={() => handleBuy(activity.id, product.sku_id)}
                      >
                        {!canBuy
                          ? activity.status === 'PENDING' ? '⏳ 即将开始' : '已结束'
                          : buyingSku === product.id
                            ? '抢购中...'
                            : '⚡ 立即秒杀'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* If expanded but still loading products */}
              {isLoading && (
                <div className="seckill-products-inline">
                  <div className="loading-state">⏳ 加载商品信息...</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
