[file name]: RegisterPage.jsx
[file content begin]
import React, { useState } from 'react';
import apiClient from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/theme.css';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // 验证密码是否匹配
    if (formData.password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }
    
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
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-gradient)',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* 背景装饰 */}
      <div style={{
        position: 'absolute',
        top: '-50px',
        right: '-50px',
        width: '300px',
        height: '300px',
        borderRadius: '50%',
        background: 'linear-gradient(135deg, rgba(235, 183, 1, 0.1) 0%, rgba(239, 117, 80, 0.1) 100%)',
        filter: 'blur(50px)'
      }}></div>
      <div style={{
        position: 'absolute',
        bottom: '-50px',
        left: '-50px',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'linear-gradient(135deg, rgba(88, 186, 171, 0.1) 0%, rgba(235, 183, 1, 0.1) 100%)',
        filter: 'blur(50px)'
      }}></div>
      
      <div style={{
        width: '100%',
        maxWidth: '500px',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        borderRadius: '24px',
        padding: '50px 40px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        position: 'relative',
        zIndex: 1
      }}>
        {/* 头部区域 */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '60px',
            height: '60px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, var(--primary-gold), var(--primary-coral))',
            marginBottom: '20px',
            boxShadow: '0 8px 20px rgba(235, 183, 1, 0.3)'
          }}>
            <span style={{ fontSize: '28px', color: 'white' }}>✨</span>
          </div>
          <h2 style={{
            fontSize: '28px',
            fontWeight: 700,
            margin: '0 0 10px 0',
            background: 'linear-gradient(135deg, var(--primary-gold), var(--primary-coral))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            创建新账号
          </h2>
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '15px',
            margin: 0,
            lineHeight: '1.5'
          }}>
            加入我们，开始您的个性化学习之旅
          </p>
        </div>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={{
              display: 'block',
              marginBottom: '8px',
              color: 'var(--text-primary)',
              fontWeight: '600',
              fontSize: '14px'
            }} htmlFor="username">
              用户名
            </label>
            <input
              name="username"
              type="text"
              id="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="请输入用户名（2-20个字符）"
              required
              minLength="2"
              maxLength="20"
              className="theme-input"
              style={{
                width: '100%',
                padding: '14px',
                fontSize: '15px'
              }}
            />
          </div>
          
          <div>
            <label style={{
              display: 'block',
              marginBottom: '8px',
              color: 'var(--text-primary)',
              fontWeight: '600',
              fontSize: '14px'
            }} htmlFor="email">
              邮箱地址
            </label>
            <input
              name="email"
              type="email"
              id="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="请输入有效的邮箱地址"
              required
              className="theme-input"
              style={{
                width: '100%',
                padding: '14px',
                fontSize: '15px'
              }}
            />
          </div>
          
          <div>
            <label style={{
              display: 'block',
              marginBottom: '8px',
              color: 'var(--text-primary)',
              fontWeight: '600',
              fontSize: '14px'
            }} htmlFor="password">
              密码
            </label>
            <input
              name="password"
              type="password"
              id="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="至少8位，包含字母和数字"
              required
              minLength="8"
              className="theme-input"
              style={{
                width: '100%',
                padding: '14px',
                fontSize: '15px',
                borderColor: formData.password && formData.password.length < 8 ? '#ef7550' : ''
              }}
            />
            {formData.password && formData.password.length < 8 && (
              <p style={{ color: '#ef7550', fontSize: '13px', margin: '8px 0 0 0' }}>
                密码至少需要8位
              </p>
            )}
          </div>
          
          <div>
            <label style={{
              display: 'block',
              marginBottom: '8px',
              color: 'var(--text-primary)',
              fontWeight: '600',
              fontSize: '14px'
            }} htmlFor="confirmPassword">
              确认密码
            </label>
            <input
              name="confirmPassword"
              type="password"
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="请再次输入密码"
              required
              className="theme-input"
              style={{
                width: '100%',
                padding: '14px',
                fontSize: '15px',
                borderColor: confirmPassword && formData.password !== confirmPassword ? '#ef7550' : ''
              }}
            />
            {confirmPassword && formData.password !== confirmPassword && (
              <p style={{ color: '#ef7550', fontSize: '13px', margin: '8px 0 0 0' }}>
                两次输入的密码不一致
              </p>
            )}
          </div>
          
          {/* 用户协议 */}
          <div style={{ marginTop: '10px' }}>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                required 
                style={{ 
                  marginTop: '3px',
                  accentColor: 'var(--primary-green)',
                  flexShrink: 0
                }} 
              />
              <span style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                我已阅读并同意
                <Link to="/terms" style={{ color: 'var(--primary-green)', textDecoration: 'none', margin: '0 5px' }}>
                  服务条款
                </Link>
                和
                <Link to="/privacy" style={{ color: 'var(--primary-green)', textDecoration: 'none', marginLeft: '5px' }}>
                  隐私政策
                </Link>
              </span>
            </label>
          </div>
          
          <button
            type="submit"
            className="theme-button"
            style={{
              width: '100%',
              padding: '16px',
              fontSize: '16px',
              fontWeight: '600',
              marginTop: '15px',
              background: 'linear-gradient(135deg, var(--primary-green) 0%, var(--primary-gold) 100%)'
            }}
          >
            注册账号
          </button>
        </form>
        
        {error && (
          <div style={{
            marginTop: '20px',
            padding: '15px',
            background: 'linear-gradient(135deg, rgba(239, 117, 80, 0.1) 0%, rgba(239, 117, 80, 0.05) 100%)',
            color: '#ef7550',
            borderRadius: '12px',
            fontSize: '14px',
            textAlign: 'center',
            border: '1px solid rgba(239, 117, 80, 0.2)',
            animation: 'shake 0.5s ease'
          }}>
            ⚠️ {error}
          </div>
        )}
        
        {/* 登录链接 */}
        <div style={{
          marginTop: '30px',
          textAlign: 'center',
          paddingTop: '20px',
          borderTop: '1px solid var(--neutral-medium)'
        }}>
          <p style={{
            margin: '0 0 15px 0',
            color: 'var(--text-secondary)',
            fontSize: '14px'
          }}>
            已有账号？
          </p>
          <Link to="/login" style={{
            display: 'inline-block',
            padding: '12px 30px',
            background: 'white',
            color: 'var(--primary-green)',
            textDecoration: 'none',
            fontWeight: '600',
            borderRadius: '8px',
            border: '2px solid var(--primary-green)',
            transition: 'all 0.3s ease',
            fontSize: '14px'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--primary-green)';
            e.currentTarget.style.color = 'white';
            e.currentTarget.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'white';
            e.currentTarget.style.color = 'var(--primary-green)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}>
            返回登录
          </Link>
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        
        input::placeholder {
          color: var(--text-muted);
          opacity: 0.6;
        }
      `}</style>
    </div>
  );
};

export default RegisterPage;
[file content end]