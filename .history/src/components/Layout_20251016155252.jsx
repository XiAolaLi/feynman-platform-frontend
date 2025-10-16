import { Link, Outlet } from 'react-router-dom';
import { useContext } from 'react';
import { UserContext } from '../contexts/UserContext'; // 请根据实际路径调整

function Layout() {
  const { user } = useContext(UserContext);
  
  return (
    <div className="app-layout" style={{ display: 'flex' }}>
      {/* 左侧用户信息区域 */}
      <aside style={{ background: '#f5f5f5', padding: '1rem', minWidth: '200px' }}>
        {user ? (
          <div className="user-info">
            <p>当前用户：{user.email}</p>
            {user.username && <p>用户名：{user.username}</p>}
          </div>
        ) : (
          <p>请登录查看用户信息</p>
        )}
      </aside>

      {/* 主内容区域 */}
      <div style={{ flex: 1 }}>
        <nav style={{ background: '#eee', padding: '1rem' }}>
          <Link to="/" style={{ marginRight: '1rem' }}>主页</Link>
          <Link to="/login" style={{ marginRight: '1rem' }}>登录</Link>
          <Link to="/register">注册</Link>
        </nav>
        
        <main style={{ padding: '1rem' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;