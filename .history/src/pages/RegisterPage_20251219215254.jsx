import React, { useState } from 'react';
import apiClient from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const response = await apiClient.post('/users/register', formData);
      console.log('注册成功:', response.data);
      setSuccess('注册成功！正在跳转到登录页面...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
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
      background: 'linear-gradient(135deg, #EBB701 0%, #EF7550 100%)',
      padding: '20px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '480px',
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
            background: '#58BAAB',
            borderRadius: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 8px 20px rgba(88, 186, 171, 0.3)'
          }}>
            <div style={{
              fontSize: '36px',
              color: 'white'
            }}>
              ✨
            </div>
          </div>
          
          <h1 style={{
            margin: '0 0 8px 0',
            fontSize: '32px',
            fontWeight: '700',
            background: 'linear-gradient(45deg, #EBB701, #EF7550)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            创建新账户
          </h1>
          <p style={{
            margin: '0',
            color: 'rgba(255, 255, 255, 0.8)',
            fontSize: '16px'
          }}>
            开启您的知识管理之旅
          </p>
        </div>

        {/* 注册卡片 */}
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
              }} htmlFor="email">
                邮箱地址
              </label>
              <input
                name="email"
                type="email"
                id="email"
                value={formData.email}
                onChange={handleChange}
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
                name="password"
                type="password"
                id="password"
                value={formData.password}
                onChange={handleChange}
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
              <div style={{
                marginTop: '8px',
                fontSize: '12px',
                color: '#666',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  background: '#EBB701',
                  color: 'white',
                  fontSize: '10px'
                }}>!</span>
                <span>建议使用8位以上字母、数字和符号组合</span>
              </div>
            </div>
            
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '18px',
                background: 'linear-gradient(135deg, #EBB701 0%, #EF7550 100%)',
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
                e.target.style.boxShadow = '0 8px 20px rgba(235, 183, 1, 0.4)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }}
            >
              立即注册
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
          
          {success && (
            <div style={{
              marginTop: '24px',
              padding: '16px',
              background: '#D1FAE5',
              color: '#065F46',
              borderRadius: '12px',
              fontSize: '14px',
              textAlign: 'center',
              border: '1px solid #A7F3D0'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <span style={{ fontSize: '18px' }}>✅</span>
                <span>{success}</span>
              </div>
            </div>
          )}
          
          {/* 登录链接 */}
          <div style={{
            marginTop: '30px',
            textAlign: 'center',
            color: '#666'
          }}>
            <p style={{ margin: '0 0 16px 0' }}>已有账号？</p>
            <Link to="/login" style={{
              display: 'inline-block',
              padding: '14px 28px',
              background: 'white',
              color: '#EF7550',
              textDecoration: 'none',
              fontWeight: '600',
              borderRadius: '12px',
              border: '2px solid #EF7550',
              transition: 'all 0.3s ease',
              fontSize: '14px'
            }}
            onMouseOver={(e) => {
              e.target.style.background = '#EF7550';
              e.target.style.color = 'white';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 8px 20px rgba(239, 117, 80, 0.3)';
            }}
            onMouseOut={(e) => {
              e.target.style.background = 'white';
              e.target.style.color = '#EF7550';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
            >
              立即登录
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
              或使用
            </span>
          </div>

          {/* 优势提示 */}
          <div style={{
            background: '#F8FAFC',
            borderRadius: '12px',
            padding: '20px',
            marginTop: '20px'
          }}>
            <h4 style={{
              margin: '0 0 12px 0',
              color: '#333',
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ color: '#58BAAB' }}>🎯</span>
              注册后可享受：
            </h4>
            <ul style={{
              margin: '0',
              paddingLeft: '20px',
              color: '#666',
              fontSize: '14px',
              lineHeight: '1.8'
            }}>
              <li>个性化知识图谱管理</li>
              <li>AI智能测评与反馈</li>
              <li>费曼学习法录音功能</li>
              <li>复习计划智能提醒</li>
            </ul>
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

export default RegisterPage;