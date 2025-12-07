import React from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authCore';

function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // 处理退出登录
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-layout" style={{ display: 'flex', minHeight: '100vh' }}>
      {/* 左侧用户信息区域 */}
      <div style={{
        width: '200px',
        padding: '1rem',
        borderRight: '1px solid #ccc',
        background: '#f5f5f5'
      }}>
        <h3>当前用户</h3>
        {user ? (
          <div>
            <p>用户名: {user.username || '未设置'}</p>
            <p>邮箱: {user.email || '未设置'}</p>
          </div>
        ) : (
          <p>请先登录</p>
        )}
      </div>

      {/* 右侧主内容区 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* 导航栏 */}
        <nav style={{ background: '#eeeeeeff', padding: '1rem' }}>
          <Link to="/" style={{ marginRight: '1rem' }}>主页</Link>
          
          {/* 根据登录状态显示不同导航选项 */}
          {user ? (
            <button 
              onClick={handleLogout}
              style={{ 
                border: 'none', 
                background: 'none', 
                color: '#0066cc', 
                textDecoration: 'underline', 
                cursor: 'pointer',
                marginRight: '1rem'
              }}
            >
              退出登录
            </button>
          ) : (
            <>
              <Link to="/login" style={{ marginRight: '1rem' }}>登录</Link>
              <Link to="/register">注册</Link>
            </>
          )}
        </nav>

        {/* 子路由内容区域 */}
        <main style={{ padding: '1rem', flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;