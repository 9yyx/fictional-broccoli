import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCategories, getProducts, getCouponTemplates, getPromotions } from '../api';
import type { Product, CategorySimple, CouponTemplate, Promotion } from '../types';

type AdminTab = 'overview' | 'products' | 'orders' | 'coupons' | 'promotions' | 'categories';

export default function AdminPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySimple[]>([]);
  const [coupons, setCoupons] = useState<CouponTemplate[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Orders stored in localStorage (simplified for demo)
  const [orders, setOrders] = useState<Array<{ order_sn: string; status: string; pay_amount: number; created_at: string }>>([]);

  useEffect(() => {
    loadAllData();
    const saved = localStorage.getItem('shop_orders');
    if (saved) {
      try { setOrders(JSON.parse(saved)); } catch { setOrders([]); }
    }
  }, []);

  async function loadAllData() {
    try {
      setLoading(true);
      const [catData, prodData, couponData, promoData] = await Promise.all([
        getCategories(),
        getProducts(),
        getCouponTemplates(),
        getPromotions(),
      ]);
      setCategories(catData);
      setProducts(prodData);
      setCoupons(couponData);
      setPromotions(promoData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const tabs: { key: AdminTab; label: string; icon: string }[] = [
    { key: 'overview', label: '概览', icon: '📊' },
    { key: 'products', label: '商品管理', icon: '📦' },
    { key: 'orders', label: '订单管理', icon: '📋' },
    { key: 'coupons', label: '优惠券管理', icon: '🎫' },
    { key: 'promotions', label: '促销管理', icon: '🎉' },
    { key: 'categories', label: '分类管理', icon: '📂' },
  ];

  const activeProducts = products.filter((p) => p.is_active);
  const totalRevenue = orders.reduce((sum, o) => sum + (o.pay_amount || 0), 0);

  if (loading) {
    return <div className="page-container"><div className="card loading-state">⏳ 加载管理后台...</div></div>;
  }

  return (
    <div className="page-container admin-page">
      <div className="admin-header">
        <h2>⚙️ 管理后台</h2>
      </div>

      {error && <div className="message error">{error}</div>}

      <div className="admin-layout">
        {/* Sidebar */}
        <aside className="admin-sidebar">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`admin-nav-btn ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </aside>

        {/* Main content */}
        <div className="admin-content">
          {activeTab === 'overview' && (
            <div className="admin-overview">
              <div className="stat-grid">
                <div className="stat-card">
                  <div className="stat-icon">📦</div>
                  <div className="stat-value">{activeProducts.length}</div>
                  <div className="stat-label">在售商品</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">📋</div>
                  <div className="stat-value">{orders.length}</div>
                  <div className="stat-label">订单总数</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">🎫</div>
                  <div className="stat-value">{coupons.length}</div>
                  <div className="stat-label">优惠券模板</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">💰</div>
                  <div className="stat-value">¥{totalRevenue.toFixed(2)}</div>
                  <div className="stat-label">交易总额</div>
                </div>
              </div>

              <div className="card">
                <h3>快速操作</h3>
                <div className="quick-actions">
                  <button className="primary-btn" onClick={() => setActiveTab('products')}>管理商品</button>
                  <button className="nav-btn" onClick={() => setActiveTab('orders')}>查看订单</button>
                  <button className="nav-btn" onClick={() => setActiveTab('coupons')}>管理优惠券</button>
                  <button className="nav-btn" onClick={() => navigate('/')}>返回前台</button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="card">
              <div className="card-header">
                <h3>📦 商品列表</h3>
                <span>{products.length} 个商品</span>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>名称</th>
                    <th>价格</th>
                    <th>库存</th>
                    <th>分类</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.id}</td>
                      <td>{p.name}</td>
                      <td>¥{p.price}</td>
                      <td>{p.stock}</td>
                      <td>{p.category?.name || '-'}</td>
                      <td>
                        <span className={`status-dot ${p.is_active ? 'active' : 'inactive'}`}>
                          {p.is_active ? '上架' : '下架'}
                        </span>
                      </td>
                      <td>
                        <button className="nav-btn" onClick={() => navigate(`/product/${p.id}`)}>查看</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="card">
              <div className="card-header">
                <h3>📋 订单列表</h3>
                <span>{orders.length} 个订单</span>
              </div>
              {orders.length > 0 ? (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>订单编号</th>
                      <th>金额</th>
                      <th>状态</th>
                      <th>时间</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.order_sn}>
                        <td>{o.order_sn}</td>
                        <td>¥{o.pay_amount}</td>
                        <td>{o.status}</td>
                        <td>{new Date(o.created_at).toLocaleString('zh-CN')}</td>
                        <td>
                          <button className="nav-btn" onClick={() => navigate(`/orders/${o.order_sn}`)}>详情</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">暂无订单</div>
              )}
            </div>
          )}

          {activeTab === 'coupons' && (
            <div className="card">
              <div className="card-header">
                <h3>🎫 优惠券模板</h3>
                <span>{coupons.length} 个模板</span>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>名称</th>
                    <th>类型</th>
                    <th>优惠值</th>
                    <th>最低金额</th>
                    <th>剩余/总量</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{c.name}</td>
                      <td>{c.type}</td>
                      <td>{c.type === 'fixed' ? `¥${c.discount_value}` : `${c.discount_value}%`}</td>
                      <td>{c.min_amount ? `¥${c.min_amount}` : '-'}</td>
                      <td>{c.remaining_quantity ?? '-'}/{c.total_quantity ?? '-'}</td>
                      <td>
                        <span className={`status-dot ${c.is_active ? 'active' : 'inactive'}`}>
                          {c.is_active ? '启用' : '禁用'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'promotions' && (
            <div className="card">
              <div className="card-header">
                <h3>🎉 促销活动</h3>
                <span>{promotions.length} 个活动</span>
              </div>
              {promotions.length > 0 ? (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>名称</th>
                      <th>类型</th>
                      <th>优惠值</th>
                      <th>开始时间</th>
                      <th>结束时间</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {promotions.map((p) => (
                      <tr key={p.id}>
                        <td>{p.id}</td>
                        <td>{p.name}</td>
                        <td>{p.type || '-'}</td>
                        <td>{p.discount_value != null ? (p.type === 'fixed' ? `¥${p.discount_value}` : `${p.discount_value}%`) : '-'}</td>
                        <td>{p.start_time ? new Date(p.start_time).toLocaleString('zh-CN') : '-'}</td>
                        <td>{p.end_time ? new Date(p.end_time).toLocaleString('zh-CN') : '-'}</td>
                        <td>
                          <span className={`status-dot ${p.is_active ? 'active' : 'inactive'}`}>
                            {p.is_active ? '进行中' : '已结束'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">暂无促销活动</div>
              )}
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="card">
              <div className="card-header">
                <h3>📂 商品分类</h3>
                <span>{categories.length} 个分类</span>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>名称</th>
                    <th>图标</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{c.name}</td>
                      <td>{c.icon_url || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
