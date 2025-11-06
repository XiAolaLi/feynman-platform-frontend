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
      // 解码 token 并设置 user（如果是 JWT）
      const decoded = parseJwt(token);
      if (decoded) {
        // 根据后端 token payload 里实际字段调整用户名/邮箱字段名
        const u = {
          username: decoded.username || decoded.name || decoded.sub || null,
          email: decoded.email || null,
        };
        setUser(u);
        localStorage.setItem('currentUser', JSON.stringify(u));
      }
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('currentUser');
      setUser(null);
    }
  }, [token]);

  const login = (newToken) => setToken(newToken);
  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const value = { token, user, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;