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
      background: '#F9FAFB',
      padding: '20px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '440px'
      }}>
        {/* 顶部区域 */}
        <div style={{
          textAlign: 'center',
          marginBottom: '32px'
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '60px',
            height: '60px',
            background: 'linear-gradient(135deg, #EBB701 0%, #EF7550 100%)',
            borderRadius: '16px',
            marginBottom: '16px',
            boxShadow: '0 4px 12px rgba(235, 183, 1, 0.2)'
          }}>
            <span style={{
              fontSize: '28px',
              color: 'white'
            }}>
              ✨
            </span>
          </div>
          <h1 style={{
            margin: '0 0 8px 0',
            fontSize: '28px',
            fontWeight: '700',
            color: '#1F2937'
          }}>
            创建新账户
          </h1>
          <p style={{
            margin: '0',
            color: '#6B7280',
            fontSize: '14px'
          }}>
            开启您的知识管理之旅
          </p>
        </div>

        {/* 注册卡片 */}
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
                name="password"
                type="password"
                id="password"
                value={formData.password}
                onChange={handleChange}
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
              <div style={{
                marginTop: '6px',
                fontSize: '12px',
                color: '#6B7280',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px'
              }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '14px',
                  height: '14px',
                  borderRadius: '50%',
                  background: '#EBB701',
                  color: 'white',
                  fontSize: '10px',
                  marginTop: '1px'
                }}>!</span>
                <span>建议使用8位以上字母、数字和符号组合</span>
              </div>
            </div>
            
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '14px',
                background: '#EBB701',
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
                e.target.style.background = '#DBA901';
                e.target.style.transform = 'translateY(-1px)';
              }}
              onMouseOut={(e) => {
                e.target.style.background = '#EBB701';
                e.target.style.transform = 'translateY(0)';
              }}
            >
              立即注册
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
          
          {success && (
            <div style={{
              marginTop: '20px',
              padding: '12px',
              background: '#D1FAE5',
              color: '#065F46',
              borderRadius: '8px',
              fontSize: '14px',
              textAlign: 'center',
              border: '1px solid '#A7F3D0'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <span style={{ fontSize: '16px' }}>✅</span>
                <span>{success}</span>
              </div>
            </div>
          )}
          
          {/* 登录链接 */}
          <div style={{
            marginTop: '24px',
            textAlign: 'center'
          }}>
            <p style={{ 
              margin: '0 0 16px 0', 
              color: '#6B7280',
              fontSize: '14px'
            }}>
              已有账号？
            </p>
            <Link to="/login" style={{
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
              立即登录
            </Link>
          </div>

          {/* 优势提示卡片 */}
          <div style={{
            background: '#F8FAFC',
            borderRadius: '10px',
            padding: '16px',
            marginTop: '20px',
            border: '1px solid #E5E7EB'
          }}>
            <h4 style={{
              margin: '0 0 10px 0',
              color: '#374151',
              fontSize: '14px',
              fontWeight: '600',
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
              color: '#6B7280',
              fontSize: '13px',
              lineHeight: '1.6'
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
          color: '#9CA3AF',
          fontSize: '12px'
        }}>
          <p style={{ margin: '0' }}>© 2024 知识管理平台</p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;