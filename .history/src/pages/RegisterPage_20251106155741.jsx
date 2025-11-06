import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';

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
      // 根据后端实际路径调整：/api/users/register 或 /users/register
      const response = await apiClient.post('/api/users/register', formData);
      console.log('注册成功:', response.data);
      navigate('/login');
    } catch (err) {
      console.error('注册失败 raw error:', err);
      console.error('response.data:', err?.response?.data);
      const msg =
        err?.response?.data?.msg ||
        err?.response?.data?.message ||
        JSON.stringify(err?.response?.data) ||
        err.message ||
        '注册失败';
      setError(msg);
    }
  };

  return (
    <div className="register-container">
      <h2>注册</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>用户名</label>
          <input name="username" value={formData.username} onChange={handleChange} required />
        </div>
        <div>
          <label>邮箱</label>
          <input name="email" type="email" value={formData.email} onChange={handleChange} required />
        </div>
        <div>
          <label>密码</label>
          <input name="password" type="password" value={formData.password} onChange={handleChange} required />
        </div>
        <button type="submit">注册</button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
};

export default RegisterPage;