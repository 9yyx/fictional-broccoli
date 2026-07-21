import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getRecommendationsForUser, getUserProfile } from '../api';
import type { SKU, UserProfileTag } from '../types';

interface ProfilePageProps {
  isLoggedIn: boolean;
  username: string;
  onLogout: () => void;
}

export default function ProfilePage({ isLoggedIn, username, onLogout }: ProfilePageProps) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfileTag[]>([]);
  const [recommendations, setRecommendations] = useState<SKU[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoggedIn) {
      loadProfileData();
    } else {
      setLoading(false);
    }
  }, [isLoggedIn]);

  async function loadProfileData() {
    try {
      setLoading(true);
      const [profileData, recData] = await Promise.all([
        getUserProfile(),
        getRecommendationsForUser(),
      ]);
      setProfile(profileData);
      setRecommendations(recData);
    } catch {
      // Silently fail for profile page
    } finally {
      setLoading(false);
    }
  }

  if (!isLoggedIn) {
    return (
      <div className="page-container">
        <div className="auth-page">
          <div className="auth-card">
            <div className="auth-header">
              <h2>👤 请先登录</h2>
              <p>登录后可查看个人中心、订单和推荐</p>
            </div>
            <div className="auth-actions">
              <Link to="/login" className="primary-btn">登录</Link>
              <Link to="/register" className="nav-btn">注册新账户</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="page-container"><div className="card loading-state">⏳ 加载个人信息...</div></div>;
  }

  return (
    <div className="page-container">
      <h2>👤 个人中心</h2>

      {/* User card */}
      <div className="profile-grid">
        <section className="card profile-card">
          <div className="profile-avatar">👤</div>
          <h3>{username}</h3>
          <p className="profile-status">已登录</p>
          <div className="profile-actions">
            <button className="nav-btn" onClick={() => navigate('/orders')}>📋 我的订单</button>
            <button className="nav-btn" onClick={() => navigate('/coupons')}>🎫 我的优惠券</button>
            <button className="danger-btn" onClick={onLogout}>退出登录</button>
          </div>
        </section>

        {/* Profile tags */}
        <section className="card">
          <div className="card-header">
            <h3>🏷️ 用户画像</h3>
            <span>{profile.length} 个标签</span>
          </div>
          {profile.length > 0 ? (
            <div className="tag-cloud">
              {profile.map((tag) => (
                <div key={tag.id} className="profile-tag">
                  <span className="tag-key">{tag.tag_key}</span>
                  <span className="tag-value">{tag.tag_value}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">暂无画像数据，多浏览商品可生成画像</div>
          )}
        </section>

        {/* Recommendations */}
        <section className="card">
          <div className="card-header">
            <h3>💡 为您推荐</h3>
            <span>{recommendations.length} 件商品</span>
          </div>
          {recommendations.length > 0 ? (
            <div className="recommend-list">
              {recommendations.map((sku) => (
                <div key={sku.id} className="recommend-item" onClick={() => navigate(`/product/${sku.product_id}`)} style={{ cursor: 'pointer' }}>
                  <div className="recommend-info">
                    <strong>{sku.name}</strong>
                    <span className="price">¥{sku.price}</span>
                  </div>
                  <span className="nav-btn">查看</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">暂无推荐，多浏览商品获取个性化推荐</div>
          )}
        </section>

        {/* Quick links */}
        <section className="card">
          <h3>🔗 快速链接</h3>
          <div className="quick-links">
            <button className="nav-btn" onClick={() => navigate('/cart')}>🛒 购物车</button>
            <button className="nav-btn" onClick={() => navigate('/orders')}>📋 订单管理</button>
            <button className="nav-btn" onClick={() => navigate('/coupons')}>🎫 优惠券</button>
            <button className="nav-btn" onClick={() => navigate('/seckill')}>⚡ 秒杀活动</button>
          </div>
        </section>
      </div>
    </div>
  );
}
