import React, { useState } from 'react';

const RegisterPage = () => {
  // 状态管理
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    console.log('正在尝试注册:', { username, email, password });
    
    // 存储用户信息到本地存储
    localStorage.setItem('currentUser', JSON.stringify({ username, email }));
    
    // 刷新页面使布局组件获取最新用户信息
    window.location.reload();
  };

  return (
    <div className="register-container">
      <h2>注册</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="username">用户名:</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="email">邮箱:</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="password">密码:</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit">注册</button>
      </form>
    </div>
  );
};

export default RegisterPage;