import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authCore';

function SidebarLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // 导航菜单项 - 添加知识图谱和3D视界链接
  const menuItems = [
    { path: '/', label: '🏠 首页', icon: '' },
    { path: '/knowledge-points', label: '📚 我的知识点', icon: '' },
    { path: '/review-list', label: '🔄 复习列表', icon: '' },
    { path: '/agent', label: '🤖 AI助手', icon: '' },
    { path: '/graph', label: '🧠 知识图谱', icon: '' },
    { path: '/3d-world', label: '🌌 3D视界', icon: '' },
  ];

  // 检测是否为移动设备
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
      if (window.innerWidth > 768) {
        setSidebarOpen(false);
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // 处理退出登录
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // 点击菜单项时关闭侧边栏（仅移动端）
  const handleMenuClick = () => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  // 获取用户首字母
  const getUserInitial = () => {
    if (user?.username) {
      return user.username.charAt(0).toUpperCase();
    } else if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  return (
    <div style={{ 
      display: 'flex', 
      minHeight: '100vh', 
      backgroundColor: '#f8f9fa',
      position: 'relative'
    }}>
      {/* 移动端遮罩层 */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 998
          }}
        />
      )}

      {/* 左侧侧边栏 */}
      <div style={{
        width: isMobile ? '280px' : '250px',
        background: 'white',
        borderRight: '1px solid #dee2e6',
        padding: '20px 0',
        boxShadow: isMobile ? '-2px 0 20px rgba(0,0,0,0.2)' : '2px 0 8px rgba(0,0,0,0.05)',
        display: 'flex',
        flexDirection: 'column',
        position: isMobile ? 'fixed' : 'relative',
        top: 0,
        left: isMobile ? (sidebarOpen ? 0 : '-280px') : 0,
        height: '100vh',
        zIndex: 999,
        transition: isMobile ? 'left 0.3s ease' : 'none'
      }}>
        {/* 用户信息区域 */}
        <div style={{
          padding: '0 20px 20px 20px',
          borderBottom: '1px solid #eee',
          marginBottom: '20px'
        }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            background: '#007bff',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            marginBottom: '15px',
            fontWeight: 'bold'
          }}>
            {getUserInitial()}
          </div>
          <h3 style={{ 
            margin: '0 0 5px 0', 
            fontSize: '16px',
            color: '#333'
          }}>
            {user?.username || '用户'}
          </h3>
          <p style={{ 
            margin: 0, 
            color: '#6c757d', 
            fontSize: '14px',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {user?.email || '未设置邮箱'}
          </p>
        </div>
        
        {/* 导航菜单 */}
        <nav style={{ flex: 1, overflowY: 'auto' }}>
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={handleMenuClick}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '15px 20px',
                color: location.pathname === item.path ? '#007bff' : '#495057',
                background: location.pathname === item.path ? '#f0f8ff' : 'transparent',
                borderLeft: location.pathname === item.path ? '4px solid #007bff' : '4px solid transparent',
                textDecoration: 'none',
                fontSize: '15px',
                fontWeight: location.pathname === item.path ? '600' : '400',
                transition: 'all 0.2s',
                marginBottom: '5px'
              }}
            >
              <span style={{ marginRight: '12px', fontSize: '18px' }}>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        
        {/* 底部统计和退出按钮 */}
        <div style={{
          padding: '20px',
          borderTop: '1px solid #eee'
        }}>
          <div style={{ marginBottom: '20px', fontSize: '14px', color: '#666' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>学习进度</span>
              <span style={{ fontWeight: 'bold', color: '#28a745' }}>65%</span>
            </div>
            <div style={{ 
              height: '6px', 
              background: '#e9ecef', 
              borderRadius: '3px',
              overflow: 'hidden'
            }}>
              <div style={{ 
                width: '65%', 
                height: '100%', 
                background: '#28a745',
                borderRadius: '3px'
              }}></div>
            </div>
          </div>
          
          <button 
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '12px',
              background: '#f8f9fa',
              color: '#dc3545',
              border: '1px solid #dc3545',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <span>🚪</span>
            退出登录
          </button>
        </div>
      </div>
      
      {/* 主内容区域 */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        width: isMobile ? '100%' : 'auto',
        marginLeft: isMobile ? 0 : 0
      }}>
        {/* 移动端顶部导航栏 */}
        {isMobile && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            padding: '12px 16px',
            background: 'white',
            borderBottom: '1px solid #dee2e6',
            position: 'sticky',
            top: 0,
            zIndex: 100,
            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
          }}>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '24px',
                cursor: 'pointer',
                padding: '4px 8px',
                marginRight: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ☰
            </button>
            <h1 style={{
              fontSize: '18px',
              margin: 0,
              color: '#333',
              fontWeight: '600'
            }}>
              费曼学习平台
            </h1>
          </div>
        )}
        
        {/* 页面内容 */}
        <div style={{
          padding: isMobile ? '16px' : '24px',
          maxWidth: isMobile ? '100%' : '1200px',
          margin: isMobile ? 0 : '0 auto'
        }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default SidebarLayout;