import { useAuth } from '../context/authCore';
import { Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useRef } from 'react';

function ProtectedRoute() {
  const { token } = useAuth();
  const navigate = useNavigate();
  // 用ref存储是否已弹窗（ref不会因重渲染重置）
  const hasShownAlert = useRef(false);

  useEffect(() => {
    // 仅当未登录且未弹窗过时执行
    if (!token && !hasShownAlert.current) {
      // 用setTimeout避免React渲染阶段的副作用冲突
      const timer = setTimeout(() => {
        alert('请先登录￥-￥');
        hasShownAlert.current = true; // 标记为已弹窗
        navigate('/login', { replace: true }); // 跳转登录页
      }, 0);

      // 清理定时器，避免组件卸载后执行
      return () => clearTimeout(timer);
    }
  }, [token, navigate]); // 依赖token变化触发

  // 已登录则渲染子路由，未登录则返回null（等待弹窗和跳转）
  return token ? <Outlet /> : null;
}

export default ProtectedRoute;