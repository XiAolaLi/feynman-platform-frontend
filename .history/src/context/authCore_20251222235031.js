/**
 * authCore.jsx - 认证上下文管理
 * 提供用户认证状态管理、登录、登出、更新用户信息等功能
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

// 创建认证上下文
export const AuthContext = createContext(null);

/**
 * 使用认证上下文的hook
 * @returns {Object} 认证上下文对象
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * 认证提供者组件
 * 管理用户的认证状态和用户信息
 */
export function AuthProvider({ children }) {
  // 从本地存储初始化状态
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem('auth_token') || null;
    } catch (error) {
      console.error('读取token失败:', error);
      return null;
    }
  });

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('auth_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (error) {
      console.error('读取用户信息失败:', error);
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState(false);

  /**
   * 用户登录函数
   * @param {string} newToken - JWT token
   * @param {Object} userData - 用户数据
   */
  const login = useCallback((newToken, userData) => {
    try {
      setToken(newToken);
      setUser(userData);
      localStorage.setItem('auth_token', newToken);
      localStorage.setItem('auth_user', JSON.stringify(userData));
      console.log('用户登录成功:', userData.username);
    } catch (error) {
      console.error('保存登录信息失败:', error);
    }
  }, []);

  /**
   * 用户登出函数
   */
  const logout = useCallback(() => {
    try {
      setToken(null);
      setUser(null);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      console.log('用户已登出');
    } catch (error) {
      console.error('登出操作失败:', error);
    }
  }, []);

  /**
   * 更新用户信息函数
   * @param {Object} userData - 要更新的用户数据
   */
  const updateUser = useCallback((userData) => {
    try {
      setUser(prev => {
        const updatedUser = { ...prev, ...userData };
        localStorage.setItem('auth_user', JSON.stringify(updatedUser));
        console.log('用户信息已更新:', userData);
        return updatedUser;
      });
    } catch (error) {
      console.error('更新用户信息失败:', error);
      throw error;
    }
  }, []);

  /**
   * 刷新token函数（用于token续期）
   * @param {string} newToken - 新的JWT token
   */
  const refreshToken = useCallback((newToken) => {
    try {
      setToken(newToken);
      localStorage.setItem('auth_token', newToken);
      console.log('Token已刷新');
    } catch (error) {
      console.error('刷新token失败:', error);
    }
  }, []);

  /**
   * 检查用户是否有特定权限
   * @param {string} permission - 权限名称
   * @returns {boolean} 是否有权限
   */
  const hasPermission = useCallback((permission) => {
    if (!user || !user.permissions) {
      return false;
    }
    return user.permissions.includes(permission);
  }, [user]);

  /**
   * 检查用户是否有任意权限
   * @param {Array<string>} permissions - 权限列表
   * @returns {boolean} 是否有任意一个权限
   */
  const hasAnyPermission = useCallback((permissions) => {
    if (!user || !user.permissions) {
      return false;
    }
    return permissions.some(permission => user.permissions.includes(permission));
  }, [user]);

  /**
   * 检查用户是否有所有权限
   * @param {Array<string>} permissions - 权限列表
   * @returns {boolean} 是否所有权限都有
   */
  const hasAllPermissions = useCallback((permissions) => {
    if (!user || !user.permissions) {
      return false;
    }
    return permissions.every(permission => user.permissions.includes(permission));
  }, [user]);

  // 自动检查token有效性（可选功能）
  useEffect(() => {
    const checkTokenValidity = () => {
      if (token) {
        // 这里可以添加token验证逻辑
        // 例如：检查token是否即将过期，自动刷新等
        // 或者调用API验证token有效性
        
        // 示例：检查token格式
        if (typeof token !== 'string' || token.length < 10) {
          console.warn('Token格式异常');
          logout();
        }
      }
    };

    checkTokenValidity();
    
    // 可以设置定期检查的定时器
    const intervalId = setInterval(checkTokenValidity, 5 * 60 * 1000); // 每5分钟检查一次
    
    return () => clearInterval(intervalId);
  }, [token, logout]);

  // 创建context值
  const contextValue = {
    // 状态
    token,
    user,
    isLoading,
    
    // 基础功能
    login,
    logout,
    updateUser,
    refreshToken,
    
    // 权限检查
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    
    // 便捷属性
    isAuthenticated: !!token,
    isAdmin: user?.role === 'admin',
    isTeacher: user?.role === 'teacher',
    isStudent: user?.role === 'student',
    
    // 用户信息便捷访问
    userId: user?._id,
    username: user?.username,
    email: user?.email,
    avatar: user?.avatar,
    bio: user?.bio,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * 高阶组件：为组件注入认证信息
 * @param {React.Component} Component - 要包裹的组件
 * @returns {React.Component} 包裹后的组件
 */
export function withAuth(Component) {
  return function WrappedComponent(props) {
    const auth = useAuth();
    return <Component {...props} auth={auth} />;
  };
}

/**
 * 自定义hook：检查用户权限
 * @param {string|Array<string>} requiredPermissions - 需要的权限
 * @returns {Object} 权限检查结果
 */
export function useAuthPermissions(requiredPermissions) {
  const { user, hasPermission, hasAnyPermission, hasAllPermissions } = useAuth();
  
  const permissions = Array.isArray(requiredPermissions) 
    ? requiredPermissions 
    : [requiredPermissions];
  
  return {
    hasAll: hasAllPermissions(permissions),
    hasAny: hasAnyPermission(permissions),
    has: (permission) => hasPermission(permission),
    userPermissions: user?.permissions || [],
    isAuthorized: permissions.length === 0 ? true : hasAnyPermission(permissions)
  };
}

/**
 * 自定义hook：确保用户已认证
 * @param {boolean} redirectIfUnauthenticated - 未认证是否重定向
 * @returns {Object} 认证状态和用户信息
 */
export function useRequireAuth(redirectIfUnauthenticated = true) {
  const { token, user, isLoading } = useAuth();
  const navigate = useNavigate(); // 需要从 react-router-dom 导入
  
  useEffect(() => {
    if (!isLoading && !token && redirectIfUnauthenticated) {
      // 重定向到登录页
      navigate('/login', { 
        state: { from: window.location.pathname },
        replace: true 
      });
    }
  }, [token, isLoading, navigate, redirectIfUnauthenticated]);
  
  return { token, user, isLoading, isAuthenticated: !!token };
}