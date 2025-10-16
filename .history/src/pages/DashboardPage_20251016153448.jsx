import { useUser } from '../contexts/UserContext';

function DashboardPage() {
  const { user } = useUser();

  return (
    <div style={{ display: 'flex' }}>
      {/* 左侧用户信息区域 */}
      <div style={{ 
        width: '200px', 
        padding: '20px', 
        borderRight: '1px solid #ccc',
        height: '100vh'
      }}>
        <h3>当前用户</h3>
        {user ? (
          <div>
            <p>邮箱: {user.email}</p>
          </div>
        ) : (
          <p>未登录</p>
        )}
      </div>

      {/* 右侧主内容区域 */}
      <div style={{ flex: 1, padding: '20px' }}>
        <h1>仪表盘 - 学习主页</h1>
      </div>
    </div>
  );
}

export default DashboardPage;