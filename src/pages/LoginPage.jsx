import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';  // 合并导入
import { useAuth } from '../context/authCore';
import apiClient from '../api/axios';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await apiClient.post('/users/login', { email, password });
      const token = response.data.token;
      const user = response.data.user; 
      console.log('登录返回的用户信息:', user); 
      login(token, user); 
      navigate('/');
    } catch (err) {
      console.error('登录失败:', err);
      setError('登录失败，请稍后再试');
    }
  };

  return (
    <div style={{
      maxWidth: '400px',
      margin: '50px auto',
      padding: '40px',
      background: '#ffffff',
      borderRadius: '10px',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h2 style={{
        textAlign: 'center',
        color: '#333',
        marginBottom: '30px',
        fontSize: '24px'
      }}>用户登录</h2>
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            color: '#555',
            fontWeight: 'bold'
          }} htmlFor="email">
            邮箱地址
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="请输入邮箱"
            required
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid #ddd',
              borderRadius: '6px',
              fontSize: '16px',
              boxSizing: 'border-box'
            }}
          />
        </div>
        
        <div>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            color: '#555',
            fontWeight: 'bold'
          }} htmlFor="password">
            密码
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="请输入密码"
            required
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid #ddd',
              borderRadius: '6px',
              fontSize: '16px',
              boxSizing: 'border-box'
            }}
          />
        </div>
        
        <button
          type="submit"
          style={{
            width: '100%',
            padding: '14px',
            background: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer',
            marginTop: '10px'
          }}
        >
          登录
        </button>
      </form>
      
      {error && (
        <div style={{
          marginTop: '20px',
          padding: '12px',
          background: '#ffebee',
          color: '#c62828',
          borderRadius: '6px',
          fontSize: '14px',
          textAlign: 'center'
        }}>
          {error}
        </div>
      )}
      
      {/* 注册链接 - 这是正确的位置 */}
      <div style={{
        marginTop: '30px',
        textAlign: 'center',
        color: '#666'
      }}>
        <p>还没有账号？{' '}
          <Link to="/register" style={{
            color: '#007bff',
            textDecoration: 'none',
            fontWeight: 'bold'
          }}>
            立即注册
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;