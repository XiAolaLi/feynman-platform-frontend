[file name]: LoginPage.jsx
[file content begin]
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/authCore';
import apiClient from '../api/axios';
import '../styles/theme.css';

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
      setError('登录失败，请检查邮箱和密码');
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
      {/* 背景装饰元素 */}
      <div style={{
        position: 'absolute',
        top: '10%',
        left: '10%',
        width: '300px',
        height: '300px',
        borderRadius: '50%',
        background: 'linear-gradient(135deg, rgba(88, 186, 171, 0.1) 0%, rgba(239, 117, 80, 0.1) 100%)',
        filter: 'blur(40px)'
      }}></div>
      <div style={{
        position: 'absolute',
        bottom: '10%',
        right: '10%',
        width: '200px',
        height: '200px',
        borderRadius: '50%',
        background: 'linear-gradient(135deg, rgba(235, 183, 1, 0.1) 0%, rgba(88, 186, 171, 0.1) 100%)',
        filter: 'blur(40px)'
      }}></div>
      
      <div style={{
        width: '100%',
        maxWidth: '450px',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        borderRadius: '24px',
        padding: '50px 40px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        position: 'relative',
        zIndex: 1
      }}>
        {/* 品牌标识 */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '60px',
            height: '60px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, var(--primary-green), var(--primary-coral))',
            marginBottom: '20px',
            boxShadow: '0 8px 20px rgba(88, 186, 171, 0.3)'
          }}>
            <span style={{ fontSize: '28px', color: 'white' }}>🧠</span>
          </div>
          <h2 style={{
            fontSize: '28px',
            fontWeight: 700,
            margin: '0 0 10px 0',
            background: 'linear-gradient(135deg, var(--primary-green), var(--primary-coral))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            欢迎回来
          </h2>
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '15px',
            margin: 0
          }}>
            登录您的账号继续学习之旅
          </p>
        </div>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{
              display: 'block',
              marginBottom: '10px',
              color: 'var(--text-primary)',
              fontWeight: '600',
              fontSize: '14px'
            }} htmlFor="email">
              邮箱地址
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="请输入邮箱地址"
              required
              className="theme-input"
              style={{
                width: '100%',
                padding: '15px',
                fontSize: '15px',
                boxSizing: 'border-box'
              }}
            />
          </div>
          
          <div>
            <label style={{
              display: 'block',
              marginBottom: '10px',
              color: 'var(--text-primary)',
              fontWeight: '600',
              fontSize: '14px'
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
              className="theme-input"
              style={{
                width: '100%',
                padding: '15px',
                fontSize: '15px',
                boxSizing: 'border-box'
              }}
            />
          </div>
          
          {/* 记住我选项 */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" style={{ accentColor: 'var(--primary-green)' }} />
              <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>记住我</span>
            </label>
            <Link to="/forgot-password" style={{
              fontSize: '14px',
              color: 'var(--primary-green)',
              textDecoration: 'none',
              fontWeight: '500'
            }}>
              忘记密码？
            </Link>
          </div>
          
          <button
            type="submit"
            className="theme-button"
            style={{
              width: '100%',
              padding: '16px',
              fontSize: '16px',
              fontWeight: '600',
              marginTop: '10px',
              background: 'linear-gradient(135deg, var(--primary-green) 0%, var(--primary-coral) 100%)'
            }}
          >
            登录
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
        
        {/* 注册链接 */}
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
            还没有账号？
          </p>
          <Link to="/register" style={{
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
            立即注册
          </Link>
        </div>
        
        {/* 第三方登录 */}
        <div style={{ marginTop: '30px', textAlign: 'center' }}>
          <div style={{ position: 'relative', marginBottom: '20px' }}>
            <div style={{
              position: 'absolute',
              top: '50%',
              left: 0,
              right: 0,
              height: '1px',
              background: 'var(--neutral-medium)'
            }}></div>
            <span style={{
              position: 'relative',
              background: 'white',
              padding: '0 15px',
              color: 'var(--text-muted)',
              fontSize: '13px'
            }}>
              或使用其他方式登录
            </span>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
            <button type="button" style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              border: '1px solid var(--neutral-medium)',
              background: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}>
              <span style={{ fontSize: '20px' }}>G</span>
            </button>
            <button type="button" style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              border: '1px solid var(--neutral-medium)',
              background: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}>
              <span style={{ fontSize: '20px' }}>f</span>
            </button>
          </div>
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

export default LoginPage;
[file content end]