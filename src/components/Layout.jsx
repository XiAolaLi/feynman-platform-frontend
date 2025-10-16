import { useState, useEffect } from 'react';
import { Link, Outlet } from 'react-router-dom';

function Layout() {
  // 从本地存储获取用户信息
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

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
            <p>邮箱: {user.email}</p>
          </div>
        ) : (
          <p>请先登录</p>
        )}
      </div>

      {/* 右侧主内容区（包含原有导航和子路由） */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* 原有导航栏 - 保留登录/注册链接 */}
        <nav style={{ background: '#eee', padding: '1rem' }}>
          <Link to="/" style={{ marginRight: '1rem' }}>主页</Link>
          <Link to="/login" style={{ marginRight: '1rem' }}>登录</Link>
          <Link to="/register">注册</Link>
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