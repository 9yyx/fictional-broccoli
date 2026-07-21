import { NavLink, useNavigate } from 'react-router-dom';

interface LayoutProps {
  isLoggedIn: boolean;
  cartCount: number;
  username: string;
  isSuperAdmin: boolean;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Layout({ isLoggedIn, cartCount, username, isSuperAdmin, onLogout, children }: LayoutProps) {
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      {/* Top bar */}
      <header className="topbar">
        <div className="topbar-brand" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <h1>🛒 电商平台</h1>
          <p>品质生活，从这里开始</p>
        </div>
        <div className="topbar-actions">
          {isLoggedIn ? (
            <>
              <span className="user-greeting">👤 {username}</span>
              <button className="nav-btn" onClick={() => navigate('/cart')}>
                🛒 购物车
                {cartCount > 0 && <span className="badge">{cartCount}</span>}
              </button>
              <button className="nav-btn" onClick={onLogout}>退出登录</button>
            </>
          ) : (
            <>
              <button className="nav-btn" onClick={() => navigate('/login')}>登录</button>
              <button className="nav-btn secondary" onClick={() => navigate('/register')}>注册</button>
            </>
          )}
        </div>
      </header>

      {/* Navigation tabs */}
      <nav className="nav-tabs">
        <NavLink className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`} to="/" end>🏪 商城</NavLink>
        <NavLink className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`} to="/cart">🛒 购物车</NavLink>
        <NavLink className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`} to="/orders">📋 订单</NavLink>
        <NavLink className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`} to="/coupons">🎫 优惠券</NavLink>
        <NavLink className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`} to="/seckill">⚡ 秒杀</NavLink>
        <NavLink className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`} to="/profile">👤 我的</NavLink>
        {isSuperAdmin && (
          <NavLink className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`} to="/admin">⚙️ 管理</NavLink>
        )}
      </nav>

      {/* Main content */}
      <main className="main-content">
        {children}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>© 2026 电商平台 - 技术演示项目</p>
      </footer>
    </div>
  );
}
