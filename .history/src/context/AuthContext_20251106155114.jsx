import React, { useState, useEffect } from 'react';
import { AuthContext } from './authCore';

// 简单的 JWT payload 解码（不依赖第三方）
function parseJwt(token) {
  try {
    const payload = token.split('.')[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodeURIComponent(escape(decoded)));
  } catch (e) {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      // 如果没有 user，尝试解码 token 获取用户信息
      if (!user) {
        const decoded = parseJwt(token);
        if (decoded) {
          const u = {
            username: decoded.username || decoded.name || decoded.sub || null,
            email: decoded.email || null,
          };
          setUser(u);
          localStorage.setItem('currentUser', JSON.stringify(u));
        }
      }
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('currentUser');
      setUser(null);
    }
  }, [token]);

  // 现在 login 接受可选的 userData（优先使用后端返回的 user）
  const login = (newToken, userData = null) => {
    setToken(newToken);
    if (userData) {
      setUser(userData);
      localStorage.setItem('currentUser', JSON.stringify(userData));
    } else {
      // 若后端未返回 user，parseJwt 会在 effect 中尝试解码并填充
      localStorage.removeItem('currentUser'); // 先清理，effect 会填充（如果能）
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const value = { token, user, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;