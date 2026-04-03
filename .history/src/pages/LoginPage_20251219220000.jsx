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
      background: '#F9FAFB',
      padding: '20px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px'
      }}>
        {/* 装饰性顶部 */}
        <div style={{
          textAlign: 'center',
          marginBottom: '40px'
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '60px',
            height: '60px',
            background: 'linear-gradient(135deg, #58BAAB 0%, #EF7550 100%)',
            borderRadius: '16px',
            marginBottom: '20px',
            boxShadow: '0 4px 12px rgba(88, 186, 171, 0.2)'
          }}>
            <span style={{
              fontSize: '28px',
              color: 'white'
            }}>
              🧠
            </span>
          </div>
          <h1 style={{
            margin: '0 0 8px 0',
            fontSize: '28px',
            fontWeight: '700',
            color: '#1F2937'
          }}>
            欢迎回来
          </h1>
          <p style={{
            margin: '0',
            color: '#6B7280',
            fontSize: '14px'
          }}>
            登录您的知识管理账户
          </p>
        </div>

        {/* 登录卡片 */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '32px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
          border: '1px solid #E5E7EB'
        }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{
                display: 'block',
                marginBottom: '8px',
                color: '#374151',
                fontWeight: '500',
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
                  padding: '14px 16px',
                  border: '1px solid #D1D5DB',
                  borderRadius: '10px',
                  fontSize: '15px',
                  boxSizing: 'border-box',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  backgroundColor: '#F9FAFB'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#58BAAB';
                  e.target.style.boxShadow = '0 0 0 3px rgba(88, 186, 171, 0.1)';
                  e.target.style.backgroundColor = 'white';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#D1D5DB';
                  e.target.style.boxShadow = 'none';
                  e.target.style.backgroundColor = '#F9FAFB';
                }}
              />
            </div>
            
            <div>
              <label style={{
                display: 'block',
                marginBottom: '8px',
                color: '#374151',
                fontWeight: '500',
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
                  padding: '14px 16px',
                  border: '1px solid #D1D5DB',
                  borderRadius: '10px',
                  fontSize: '15px',
                  boxSizing: 'border-box',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  backgroundColor: '#F9FAFB'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#58BAAB';
                  e.target.style.boxShadow = '0 0 0 3px rgba(88, 186, 171, 0.1)';
                  e.target.style.backgroundColor = 'white';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#D1D5DB';
                  e.target.style.boxShadow = 'none';
                  e.target.style.backgroundColor = '#F9FAFB';
                }}
              />
            </div>
            
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '14px',
                background: '#58BAAB',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                marginTop: '10px'
              }}
              onMouseOver={(e) => {
                e.target.style.background = '#4DA99B';
                e.target.style.transform = 'translateY(-1px)';
              }}
              onMouseOut={(e) => {
                e.target.style.background = '#58BAAB';
                e.target.style.transform = 'translateY(0)';
              }}
            >
              登录
            </button>
          </form>
          
          {error && (
            <div style={{
              marginTop: '20px',
              padding: '12px',
              background: '#FEF2F2',
              color: '#DC2626',
              borderRadius: '8px',
              fontSize: '14px',
              textAlign: 'center',
              border: '1px solid #FECACA'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <span style={{ fontSize: '16px' }}>⚠️</span>
                <span>{error}</span>
              </div>
            </div>
          )}
          
          {/* 注册链接 */}
          <div style={{
            marginTop: '24px',
            textAlign: 'center'
          }}>
            <p style={{ 
              margin: '0 0 16px 0', 
              color: '#6B7280',
              fontSize: '14px'
            }}>
              还没有账号？
            </p>
            <Link to="/register" style={{
              display: 'inline-block',
              width: '100%',
              padding: '12px',
              background: 'transparent',
              color: '#EF7550',
              textDecoration: 'none',
              fontWeight: '600',
              borderRadius: '10px',
              border: '1px solid #EF7550',
              transition: 'all 0.2s ease',
              fontSize: '14px',
              textAlign: 'center'
            }}
            onMouseOver={(e) => {
              e.target.style.background = '#EF7550';
              e.target.style.color = 'white';
            }}
            onMouseOut={(e) => {
              e.target.style.background = 'transparent';
              e.target.style.color = '#EF7550';
            }}
            >
              立即注册
            </Link>
          </div>

          {/* 分隔线 */}
          <div style={{
            position: 'relative',
            margin: '24px 0',
            textAlign: 'center'
          }}>
            <div style={{
              height: '1px',
              background: '#E5E7EB',
              position: 'absolute',
              top: '50%',
              left: '0',
              right: '0'
            }}></div>
            <span style={{
              background: 'white',
              padding: '0 12px',
              color: '#9CA3AF',
              fontSize: '12px',
              position: 'relative'
            }}>
              其他选项
            </span>
          </div>

          {/* 返回首页 */}
          <div style={{ textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{
                padding: '10px 20px',
                background: 'transparent',
                color: '#6B7280',
                border: '1px solid #D1D5DB',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseOver={(e) => {
                e.target.style.borderColor = '#58BAAB';
                e.target.style.color = '#58BAAB';
              }}
              onMouseOut={(e) => {
                e.target.style.borderColor = '#D1D5DB';
                e.target.style.color = '#6B7280';
              }}
            >
              <span style={{ fontSize: '16px' }}>←</span>
              返回首页
            </button>
          </div>
        </div>

        {/* 页脚 */}
        <div style={{
          marginTop: '30px',
          textAlign: 'center',
          color: '#9CA3AF',
          fontSize: '12px'
        }}>
          <p style={{ margin: '0' }}>© 2024 知识管理平台</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;