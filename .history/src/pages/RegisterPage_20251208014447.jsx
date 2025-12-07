import React, { useState } from 'react';
import apiClient from '../api/axios';
import { useNavigate } from 'react-router-dom';
import { useNavigate, Link } from 'react-router-dom';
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
    <div className="register-container">
      <h2>注册</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="username">用户名:</label>
          <input
            name="username"
            type="text"
            id="username"
            value={formData.username}
            onChange={handleChange}
            placeholder="用户名"
            required
          />
        </div>
        <div>
          <label htmlFor="email">邮箱:</label>
          <input
            name="email"
            type="email"
            id="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="邮箱"
            required
          />
        </div>
        <div>
          <label htmlFor="password">密码:</label>
          <input
            name="password"
            type="password"
            id="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="密码"
            required
          />
        </div>
        <button type="submit">注册</button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}{}
    </div>
  );
};

export default RegisterPage;