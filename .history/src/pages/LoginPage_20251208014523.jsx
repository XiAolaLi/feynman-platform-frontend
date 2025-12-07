// filepath: e:\my-vscode\feynman-platform-frontend\src\pages\LoginPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authCore';
import apiClient from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  // LoginPage.jsx 中 handleSubmit 方法
const handleSubmit = async (e) => {
  e.preventDefault();
  setError('');
  try {
    const response = await apiClient.post('/users/login', { email, password });
    const token = response.data.token;
    const user = response.data.user; 
    // 新增调试输出，确认用户信息结构
    console.log('登录返回的用户信息:', user); 
    login(token, user); 
    navigate('/');
  } catch (err) {
    console.error('登录失败:', err);
    setError('登录失败，请稍后再试');
  }
};

  return (
    <div>
      <h1>登录</h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label htmlFor="email">邮箱</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="邮箱"
            required
          />
        </div>
        <div>
          <label htmlFor="password">密码</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="密码"
            required
          />
        </div>
        <button
          type="submit"
          style={{
            width: '150px',
            height: '40px',
            fontSize: '1rem',
            backgroundColor: '#007BFF',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          登录
        </button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
};

// 在登录表单后面添加：
<div style={{ marginTop: '20px', textAlign: 'center' }}>
  <p>还没有账号？ 
    <Link to="/register" style={{ 
      color: '#007bff', 
      textDecoration: 'none',
      fontWeight: 'bold' 
    }}>
      立即注册
    </Link>
  </p>
</div>

export default LoginPage;