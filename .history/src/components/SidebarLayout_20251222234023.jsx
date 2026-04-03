import React from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authCore';

function SidebarLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // 导航菜单项
  const menuItems = [
    { path: '/', label: '🏠 首页', icon: '' },
    { path: '/knowledge-points', label: '📚 我的知识点', icon: '' },
    { path: '/review-list', label: '🔄 复习列表', icon: '' },
    { path: '/agent', label: '🤖 AI助手', icon: '' },
    { path: '/graph', label: '🧠 知识图谱', icon: '' },
    { path: '/3d-world', label: '🌌 3D视界', icon: '' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // 获取用户头像（使用首字母或自定义头像）
  const getUserAvatar = () => {
    // 如果有自定义头像URL，使用之
    if (user?.avatar) {
      return (
        <img 
          src={user.avatar} 
          alt={user.username || '用户'}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            objectFit: 'cover'
          }}
        />
      );
    }
    // 否则显示首字母
    if (user?.username) {
      return user.username.charAt(0).toUpperCase();
    } else if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
      {/* 左侧侧边栏 */}
      <div style={{
        width: '250px',
        background: 'white',
        borderRight: '1px solid #dee2e6',
        padding: '20px 0',
        boxShadow: '2px 0 8px rgba(0,0,0,0.05)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* 用户信息区域 - 改为可点击 */}
        <Link 
          to="/profile"
          style={{
            textDecoration: 'none',
            color: 'inherit',
            display: 'block'
          }}
        >
          <div style={{
            padding: '0 20px 20px 20px',
            borderBottom: '1px solid #eee',
            marginBottom: '20px',
            cursor: 'pointer',
            transition: 'background 0.2s',
            borderRadius: '8px',
            margin: '0 10px 20px 10px'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = '#f8f9fa';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'transparent';
          }}
          >
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              background: user?.avatar ? 'transparent' : '#007bff',
              color: user?.avatar ? 'transparent' : 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              marginBottom: '15px',
              fontWeight: 'bold',
              overflow: 'hidden',
              border: user?.avatar ? 'none' : 'none'
            }}>
              {getUserAvatar()}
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
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              marginTop: '10px',
              color: '#007bff',
              fontSize: '13px',
              fontWeight: '500'
            }}>
              <span style={{ marginRight: '5px' }}>⚙️</span>
              <span>个人中心</span>
            </div>
          </div>
        </Link>
        
        {/* 导航菜单 */}
        <nav style={{ flex: 1 }}>
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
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
              padding: '10px',
              background: '#f8f9fa',
              color: '#dc3545',
              border: '1px solid #dc3545',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
            onMouseOver={(e) => {
              e.target.style.background = '#dc3545';
              e.target.style.color = 'white';
            }}
            onMouseOut={(e) => {
              e.target.style.background = '#f8f9fa';
              e.target.style.color = '#dc3545';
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
        overflowY: 'auto'
      }}>
        <Outlet />
      </div>
    </div>
  );
}

export default SidebarLayout;