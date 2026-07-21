import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../api';

interface LoginPageProps {
  onLoginSuccess: (username: string, token: string) => void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!username || !password) {
      setError('请输入用户名和密码');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const tokens = await login({ username_or_email: username, password });
      localStorage.setItem('access_token', tokens.access_token);
      localStorage.setItem('refresh_token', tokens.refresh_token);
      localStorage.setItem('profile_name', username);
      onLoginSuccess(username, tokens.access_token);
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>🔐 用户登录</h2>
          <p>欢迎回来，请登录您的账户</p>
        </div>
        <form onSubmit={handleLogin} className="auth-form">
          {error && <div className="message error">{error}</div>}
          <div className="form-group">
            <label htmlFor="login-username">用户名 / 邮箱</label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="请输入用户名或邮箱"
              autoFocus
            />
          </div>
          <div className="form-group">
            <label htmlFor="login-password">密码</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入密码"
            />
          </div>
          <button type="submit" className="primary-btn auth-btn" disabled={loading}>
            {loading ? '登录中...' : '登 录'}
          </button>
          <div className="auth-footer">
            还没有账户？
            <Link to="/register">立即注册</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
