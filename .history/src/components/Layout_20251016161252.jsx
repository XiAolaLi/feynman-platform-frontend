// src/components/Layout.jsx
import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';

function Layout() {
  // 从localStorage获取用户信息（登录时存储）
  const [user, setUser] = useState(null);

  useEffect(() => {
    // 页面加载时从本地存储获取用户信息
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  return (
    <div style={{ display: 'flex' }}>
      {/* 左侧用户信息栏 */}
      <div style={{ 
        width: '200px', 
        padding: '20px', 
        borderRight: '1px solid #ccc',
        minHeight: '100vh'
      }}>
        <h2>用户信息</h2>
        {user ? (
          <div>
            <p>邮箱: {user.email}</p>
          </div>
        ) : (
          <p>请登录</p>
        )}
      </div>
      
      {/* 主内容区域 */}
      <div style={{ flex: 1, padding: '20px' }}>
        <Outlet />
      </div>
    </div>
  );
}

export default Layout;