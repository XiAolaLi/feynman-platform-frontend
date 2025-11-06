import { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authCore';

function Layout() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();

  // 兼容：仍保留从 localStorage 读取的逻辑作为回退（可选）
  const [localUser, setLocalUser] = useState(null);
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setLocalUser(JSON.parse(savedUser));
    } else {
      setLocalUser(null);
    }
  }, [token]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const displayUser = user || localUser;

  return (
    <div className="app-layout" style={{ display: 'flex', minHeight: '100vh' }}>
      <div style={{
        width: '200px',
        padding: '1rem',
        borderRight: '1px solid #ccc',
        background: '#f5f5f5'
      }}>
        <h3>当前用户</h3>
        {displayUser ? (
          <div>
            <p>用户名: {displayUser.username || '未设置'}</p>
            <p>邮箱: {displayUser.email || '未设置'}</p>
            <button onClick={handleLogout}>退出登录</button>
          </div>
        ) : (
          <p>请先登录</p>
        )}
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <nav style={{ background: '#eee', padding: '1rem' }}>
          <Link to="/" style={{ marginRight: '1rem' }}>主页</Link>
          {!token ? (
            <>
              <Link to="/login" style={{ marginRight: '1rem' }}>登录</Link>
              <Link to="/register">注册</Link>
            </>
          ) : (
            <button onClick={handleLogout}>退出</button>
          )}
        </nav>

        <main style={{ padding: '1rem', flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;