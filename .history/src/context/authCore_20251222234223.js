import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

const updateUser = (userData) => {
  setUser(prev => ({ ...prev, ...userData }));
  // 可选：更新 localStorage
  if (localStorage.getItem('user')) {
    localStorage.setItem('user', JSON.stringify({ ...JSON.parse(localStorage.getItem('user')), ...userData }));
  }
};

// 在 value 中提供 updateUser
return (
  <AuthContext.Provider value={{ token, user, login, logout, updateUser }}>
    {children}
  </AuthContext.Provider>
);
