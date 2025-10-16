import { useState } from 'react';
import { useNavigate } from 'react-router-dom'; // 新增导航功能

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate(); // 新增

  const handleSubmit = (event) => {
    event.preventDefault();
    console.log('正在尝试登录:', { email, password });
    
    // 保存用户信息到本地存储
    localStorage.setItem('currentUser', JSON.stringify({ email }));
    
    // 登录后跳转到仪表盘
    navigate('/');
  };

  return (
    <div>
      <h1>登录</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label>邮箱:</label>
          <input 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label>密码:</label>
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit">登录</button>
      </form>
    </div>
  );
}

export default LoginPage;