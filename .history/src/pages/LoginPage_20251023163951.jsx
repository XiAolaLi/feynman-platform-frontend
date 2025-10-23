import React, { useState } from 'react';
import apiClient from '../api/axios';
import { useAuth } from '../context/AuthContext'; 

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
      console.log('登录成功，Token:', response.data.token);
      // 临时处理：先打印 token，后续会改为保存到 Context/localStorage 并跳转
      login(response.data.token);
      navigate('/'); // 登录成功后跳转到首页
    } catch (err) {
      console.error('登录失败:', err);
      const msg =
        err?.response?.data?.msg ||
        err?.response?.data?.message ||
        '登录失败，请稍后再试';
      setError(msg);
    }
  };

  return (
    <div className="login-container">
      <h2>登录</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">邮箱</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="password">密码</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit">登录</button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
};

export default LoginPage;