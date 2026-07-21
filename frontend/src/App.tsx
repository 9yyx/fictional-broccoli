import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import Layout from './components/Layout';
import ShopPage from './pages/ShopPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartCheckoutPage from './pages/CartCheckoutPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CouponsPage from './pages/CouponsPage';
import SeckillPage from './pages/SeckillPage';
import ProfilePage from './pages/ProfilePage';
import PaymentResultPage from './pages/PaymentResultPage';
import AdminPage from './pages/AdminPage';
import { getCart, getCurrentUser } from './api';
import type { Cart } from './types';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [cart, setCart] = useState<Cart | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  // Initialize auth state from localStorage
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const savedUsername = localStorage.getItem('profile_name');
    if (token) {
      setIsLoggedIn(true);
      if (savedUsername) setUsername(savedUsername);
      getCart().then(setCart).catch(() => undefined);
      // Check superadmin role
      checkAdminRole();
    }
  }, []);

  async function checkAdminRole() {
    setCheckingAdmin(true);
    try {
      const user = await getCurrentUser();
      const isAdmin = user.roles?.some(
        (r) => r.name === '超级管理员',
      );
      setIsSuperAdmin(isAdmin ?? false);
    } catch {
      setIsSuperAdmin(false);
    } finally {
      setCheckingAdmin(false);
    }
  }

  const handleLoginSuccess = useCallback(async (name: string, _token: string) => {
    setUsername(name);
    setIsLoggedIn(true);
    try {
      const [data, user] = await Promise.all([
        getCart(),
        getCurrentUser(),
      ]);
      setCart(data);
      const isAdmin = user.roles?.some((r) => r.name === '超级管理员');
      setIsSuperAdmin(isAdmin ?? false);
    } catch {
      // Ok if cart or role check fails
    }
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('profile_name');
    localStorage.removeItem('shop_orders');
    setIsLoggedIn(false);
    setUsername('');
    setCart(null);
    setIsSuperAdmin(false);
  }, []);

  const cartCount = useMemo(
    () => cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0,
    [cart],
  );

  return (
    <Layout isLoggedIn={isLoggedIn} cartCount={cartCount} username={username} isSuperAdmin={isSuperAdmin} onLogout={handleLogout}>
      <Routes>
        {/* Home / Shop */}
        <Route path="/" element={<ShopPage />} />
        <Route path="/shop" element={<Navigate to="/" replace />} />

        {/* Product Detail - independent route */}
        <Route path="/product/:id" element={<ProductDetailPage />} />

        {/* Cart & Checkout */}
        <Route
          path="/cart"
          element={
            isLoggedIn ? <CartCheckoutPage /> : <Navigate to="/login" replace />
          }
        />

        {/* Orders */}
        <Route
          path="/orders"
          element={
            isLoggedIn ? <OrdersPage /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/orders/:orderSn"
          element={
            isLoggedIn ? <OrderDetailPage /> : <Navigate to="/login" replace />
          }
        />

        {/* Auth */}
        <Route
          path="/login"
          element={
            isLoggedIn ? <Navigate to="/" replace /> : <LoginPage onLoginSuccess={handleLoginSuccess} />
          }
        />
        <Route
          path="/register"
          element={
            isLoggedIn ? <Navigate to="/" replace /> : <RegisterPage />
          }
        />

        {/* Payment results */}
        <Route path="/payment/success" element={<PaymentResultPage />} />
        <Route path="/payment/failure" element={<PaymentResultPage />} />

        {/* Coupons */}
        <Route
          path="/coupons"
          element={
            isLoggedIn ? <CouponsPage /> : <Navigate to="/login" replace />
          }
        />

        {/* Seckill */}
        <Route path="/seckill" element={<SeckillPage />} />

        {/* Profile */}
        <Route
          path="/profile"
          element={
            <ProfilePage isLoggedIn={isLoggedIn} username={username} onLogout={handleLogout} />
          }
        />

        {/* Admin - only superadmin can access */}
        <Route
          path="/admin"
          element={
            !isLoggedIn ? (
              <Navigate to="/login" replace />
            ) : checkingAdmin ? (
              <div className="page-container"><div className="card loading-state">⏳ 验证权限...</div></div>
            ) : isSuperAdmin ? (
              <AdminPage />
            ) : (
              <AdminDeniedPage />
            )
          }
        />

        {/* 404 catch-all */}
        <Route path="*" element={
          <div className="page-container">
            <div className="card empty-state" style={{ textAlign: 'center', padding: '60px' }}>
              <h2>404</h2>
              <p>页面未找到</p>
              <button className="primary-btn" onClick={() => window.location.href = '/'}>返回首页</button>
            </div>
          </div>
        } />
      </Routes>
    </Layout>
  );
}

/** Access denied page for non-admin users */
function AdminDeniedPage() {
  return (
    <div className="page-container">
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🔒</div>
          <h2>访问被拒绝</h2>
          <p style={{ color: '#999', margin: '12px 0' }}>
            您没有超级管理员权限，无法访问管理后台。
          </p>
          <p style={{ color: '#666', fontSize: '0.85rem' }}>
            如需获取管理员权限，请联系系统管理员。
          </p>
          <button
            className="primary-btn"
            style={{ marginTop: '20px' }}
            onClick={() => window.location.href = '/'}
          >
            返回首页
          </button>
        </div>
      </div>
    </div>
  );
}
