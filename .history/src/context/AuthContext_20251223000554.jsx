import React, { useState, useEffect } from 'react';
import { AuthContext } from './authCore';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('currentUser');
      setUser(null);
    }
  }, [token]);

  const login = (newToken, userData = null) => {
    setToken(newToken);
    if (userData) {
      // 确保存储完整的用户信息
      console.log('存储的用户信息:', userData);
      setUser(userData);
      localStorage.setItem('currentUser', JSON.stringify(userData));
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token'); // 添加这一行确保 token 也被清除
  };

  // 添加 updateUser 函数
  const updateUser = (userData) => {
    setUser(prev => {
      const updatedUser = { ...prev, ...userData };
      localStorage.setItem('currentUser', JSON.stringify(updatedUser));
      console.log('用户信息已更新:', userData);
      return updatedUser;
    });
  };

  // 在 value 中添加 updateUser
  const value = { token, user, login, logout, updateUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;