import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #58BAAB 0%, #EF7550 100%)',
      padding: '20px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '440px',
        padding: '0 20px'
      }}>
        {/* 装饰元素 */}
        <div style={{
          position: 'relative',
          marginBottom: '40px',
          textAlign: 'center'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: '#EBB701',
            borderRadius: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 8px 20px rgba(235, 183, 1, 0.3)'
          }}>
            <div style={{
              fontSize: '36px',
              color: 'white'
            }}>
              🧠
            </div>
          </div>
          
          <h1 style={{
            margin: '0 0 8px 0',
            fontSize: '32px',
            fontWeight: '700',
            background: 'linear-gradient(45deg, #58BAAB, #EF7550)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            欢迎回来
          </h1>
          <p style={{
            margin: '0',
            color: 'rgba(255, 255, 255, 0.8)',
            fontSize: '16px'
          }}>
            登录您的知识管理账户
          </p>
        </div>

        {/* 登录卡片 */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '40px',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)'
        }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <label style={{
                display: 'block',
                marginBottom: '10px',
                color: '#333',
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
                style={{
                  width: '100%',
                  padding: '16px',
                  border: '2px solid #e8e8e8',
                  borderRadius: '12px',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  transition: 'all 0.3s ease',
                  outline: 'none'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#58BAAB';
                  e.target.style.boxShadow = '0 0 0 3px rgba(88, 186, 171, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e8e8e8';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>
            
            <div>
              <label style={{
                display: 'block',
                marginBottom: '10px',
                color: '#333',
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
                style={{
                  width: '100%',
                  padding: '16px',
                  border: '2px solid #e8e8e8',
                  borderRadius: '12px',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  transition: 'all 0.3s ease',
                  outline: 'none'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#58BAAB';
                  e.target.style.boxShadow = '0 0 0 3px rgba(88, 186, 171, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e8e8e8';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>
            
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '18px',
                background: 'linear-gradient(135deg, #58BAAB 0%, #EF7550 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                marginTop: '10px',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 8px 20px rgba(88, 186, 171, 0.4)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }}
            >
              登录
            </button>
          </form>
          
          {error && (
            <div style={{
              marginTop: '24px',
              padding: '16px',
              background: '#FEF2F2',
              color: '#DC2626',
              borderRadius: '12px',
              fontSize: '14px',
              textAlign: 'center',
              border: '1px solid #FECACA'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <span style={{ fontSize: '18px' }}>⚠️</span>
                <span>{error}</span>
              </div>
            </div>
          )}
          
          {/* 注册链接 */}
          <div style={{
            marginTop: '30px',
            textAlign: 'center',
            color: '#666'
          }}>
            <p style={{ margin: '0 0 16px 0' }}>还没有账号？</p>
            <Link to="/register" style={{
              display: 'inline-block',
              padding: '14px 28px',
              background: 'white',
              color: '#58BAAB',
              textDecoration: 'none',
              fontWeight: '600',
              borderRadius: '12px',
              border: '2px solid #58BAAB',
              transition: 'all 0.3s ease',
              fontSize: '14px'
            }}
            onMouseOver={(e) => {
              e.target.style.background = '#58BAAB';
              e.target.style.color = 'white';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 8px 20px rgba(88, 186, 171, 0.3)';
            }}
            onMouseOut={(e) => {
              e.target.style.background = 'white';
              e.target.style.color = '#58BAAB';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
            >
              立即注册
            </Link>
          </div>

          {/* 分隔线 */}
          <div style={{
            position: 'relative',
            margin: '30px 0',
            textAlign: 'center'
          }}>
            <div style={{
              height: '1px',
              background: '#e8e8e8',
              position: 'absolute',
              top: '50%',
              left: '0',
              right: '0'
            }}></div>
            <span style={{
              background: 'white',
              padding: '0 16px',
              color: '#999',
              fontSize: '14px',
              position: 'relative'
            }}>
              快速访问
            </span>
          </div>

          {/* 社交登录（占位） */}
          <div style={{ textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{
                padding: '14px 24px',
                background: 'white',
                color: '#333',
                border: '2px solid #e8e8e8',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px'
              }}
              onMouseOver={(e) => {
                e.target.style.borderColor = '#58BAAB';
                e.target.style.color = '#58BAAB';
                e.target.style.transform = 'translateY(-2px)';
              }}
              onMouseOut={(e) => {
                e.target.style.borderColor = '#e8e8e8';
                e.target.style.color = '#333';
                e.target.style.transform = 'translateY(0)';
              }}
            >
              <span style={{ fontSize: '18px' }}>🏠</span>
              返回首页
            </button>
          </div>
        </div>

        {/* 页脚 */}
        <div style={{
          marginTop: '30px',
          textAlign: 'center',
          color: 'rgba(255, 255, 255, 0.6)',
          fontSize: '14px'
        }}>
          <p style={{ margin: '0' }}>© 2024 知识管理平台 | 让学习更高效</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;