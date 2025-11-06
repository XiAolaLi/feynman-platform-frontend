// ProtectedRoute.jsx
import { useAuth } from '../context/authCore';
import { Navigate, Outlet } from 'react-router-dom';

function ProtectedRoute() {
  const { token } = useAuth(); // 从全局状态获取 token

  if (!token) {
    // 未登录时显示提示弹窗，确认后跳转登录页
    setTimeout(() => {
      alert('请先登录￥-￥');
      // 这里使用setTimeout是为了让弹窗显示后再执行跳转
      window.location.href = '/login';
    }, 0);
    // 返回null避免在弹窗显示期间渲染其他内容
    return null;
  }

  return <Outlet />;
}

export default ProtectedRoute;