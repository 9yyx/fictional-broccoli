import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!username || !password || !email) {
      setError('请填写所有必填字段');
      return;
    }
    if (password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }
    if (password.length < 6) {
      setError('密码长度至少6位');
      return;
    }

    try {
      setLoading(true);
      await register({ username, password, email });
      setSuccess('注册成功！即将跳转到登录页面...');
      setTimeout(() => navigate('/login'), 1500);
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
          <h2>📝 用户注册</h2>
          <p>创建您的账户，开始购物之旅</p>
        </div>
        <form onSubmit={handleRegister} className="auth-form">
          {error && <div className="message error">{error}</div>}
          {success && <div className="message">{success}</div>}
          <div className="form-group">
            <label htmlFor="reg-username">用户名 *</label>
            <input
              id="reg-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="请输入用户名"
              autoFocus
            />
          </div>
          <div className="form-group">
            <label htmlFor="reg-email">邮箱 *</label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="请输入邮箱地址"
            />
          </div>
          <div className="form-group">
            <label htmlFor="reg-password">密码 *</label>
            <input
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少6位密码"
            />
          </div>
          <div className="form-group">
            <label htmlFor="reg-confirm">确认密码 *</label>
            <input
              id="reg-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="再次输入密码"
            />
          </div>
          <button type="submit" className="primary-btn auth-btn" disabled={loading}>
            {loading ? '注册中...' : '注 册'}
          </button>
          <div className="auth-footer">
            已有账户？
            <Link to="/login">立即登录</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
