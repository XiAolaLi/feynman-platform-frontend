import { useAuth } from '../context/authCore';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

function ProtectedRoute() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [hasShownAlert, setHasShownAlert] = useState(false); // 标记是否已显示过弹窗

  useEffect(() => {
    // 仅当未登录且未显示过弹窗时执行
    if (!token && !hasShownAlert) {
      alert('请先登录￥-￥');
      setHasShownAlert(true); // 标记为已显示，避免重复执行
      navigate('/login', { replace: true }); // 使用React Router的导航
    }
  }, [token, hasShownAlert, navigate]); // 依赖token变化触发

  if (token) {
    return <Outlet />;
  } else {
    // 未登录时先返回null（等待弹窗和跳转完成）
    return null;
  }
}

export default ProtectedRoute;