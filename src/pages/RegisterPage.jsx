import React, { useState } from 'react';
import apiClient from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';  // 合并导入

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await apiClient.post('/users/register', formData);
      console.log('注册成功:', response.data);
      navigate('/login');
    } catch (err) {
      console.error('注册失败:', err);
      const msg =
        err?.response?.data?.msg ||
        err?.response?.data?.message ||
        '注册失败，请稍后再试';
      setError(msg);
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
      }}>用户注册</h2>
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            color: '#555',
            fontWeight: 'bold'
          }} htmlFor="username">
            用户名
          </label>
          <input
            name="username"
            type="text"
            id="username"
            value={formData.username}
            onChange={handleChange}
            placeholder="请输入用户名"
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
          }} htmlFor="email">
            邮箱地址
          </label>
          <input
            name="email"
            type="email"
            id="email"
            value={formData.email}
            onChange={handleChange}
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
            name="password"
            type="password"
            id="password"
            value={formData.password}
            onChange={handleChange}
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
            cursor: 'pointer'
          }}
        >
          立即注册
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
      
      {/* 登录链接 */}
      <div style={{
        marginTop: '30px',
        textAlign: 'center',
        color: '#666'
      }}>
        <p>已有账号？{' '}
          <Link to="/login" style={{
            color: '#007bff',
            textDecoration: 'none',
            fontWeight: 'bold'
          }}>
            立即登录
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;