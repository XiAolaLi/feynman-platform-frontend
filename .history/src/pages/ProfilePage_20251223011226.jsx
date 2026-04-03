import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/authCore';
import apiClient from '../api/axios';
import '../styles/theme.css';

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    bio: '',
    avatar: ''
  });
  const [previewAvatar, setPreviewAvatar] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

// 在 ProfilePage.jsx 的开头添加调试信息
useEffect(() => {
    console.log('=== ProfilePage 调试信息 ===');
    console.log('1. 用户对象:', user);
    console.log('2. 用户头像:', user?.avatar);
    console.log('3. formData.avatar:', formData.avatar);
    console.log('4. previewAvatar:', previewAvatar);
    console.log('5. 完整头像URL:', user?.avatar ? `http://localhost:5000${user.avatar}` : '无');
    console.log('==========================');
}, [user, formData, previewAvatar]);

// 修改头像显示部分，添加绝对URL
const getFullAvatarUrl = (avatarPath) => {
    if (!avatarPath) return '';
    // 如果已经是完整URL，直接返回
    if (avatarPath.startsWith('http')) return avatarPath;
    // 否则添加后端地址
    return `http://localhost:5000${avatarPath}`;
};

// 在头像显示部分修改img标签
<div style={{
    width: '140px',
    height: '140px',
    borderRadius: '50%',
    background: previewAvatar ? 'transparent' : '#667eea',
    overflow: 'hidden',
    margin: '0 auto 15px',
    border: '4px solid white',
    boxShadow: '0 8px 25px rgba(0,0,0,0.15)',
    position: 'relative'
}}>
    {previewAvatar ? (
        <>
            <img 
                src={getFullAvatarUrl(previewAvatar)} 
                alt={formData.username}
                style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                }}
                onLoad={() => console.log('✅ 头像加载成功')}
                onError={(e) => {
                    console.error('❌ 头像加载失败:', e.target.src);
                    // 显示默认头像
                    e.target.style.display = 'none';
                }}
            />
            {/* 调试信息覆盖层 */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0)',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                pointerEvents: 'none'
            }}>
                <div style={{
                    background: 'rgba(0,0,0,0.6)',
                    color: 'white',
                    fontSize: '10px',
                    padding: '2px 5px',
                    borderRadius: '3px',
                    marginBottom: '5px',
                    maxWidth: '90%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                }}>
                    调试: {previewAvatar}
                </div>
            </div>
        </>
    ) : (
        <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '48px',
            color: 'white',
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #667eea, #764ba2)'
        }}>
            {getUserInitial()}
        </div>
    )}
</div>


  // 初始化表单数据
  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || '',
        email: user.email || '',
        bio: user.bio || '',
        avatar: user.avatar || ''
      });
      setPreviewAvatar(user.avatar || '');
    }
  }, [user]);

  // 处理表单输入变化
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // 处理头像上传
  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // 验证文件类型和大小
      const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      const maxSize = 5 * 1024 * 1024; // 5MB
      
      if (!validTypes.includes(file.type)) {
        setMessage({ type: 'error', text: '请上传 JPG、PNG、GIF 或 WebP 格式的图片' });
        return;
      }
      
      if (file.size > maxSize) {
        setMessage({ type: 'error', text: '图片大小不能超过 5MB' });
        return;
      }

      // 创建预览URL
      const previewUrl = URL.createObjectURL(file);
      setPreviewAvatar(previewUrl);
      setFormData(prev => ({ ...prev, avatarFile: file }));
      
      setMessage({ type: 'success', text: '头像已选择，点击保存应用更改' });
    }
  };

  // 触发文件选择
  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  // 保存个人资料
  const handleSaveProfile = async () => {
    setIsLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // 创建FormData对象（用于文件上传）
      const formDataToSend = new FormData();
      formDataToSend.append('username', formData.username);
      if (formData.bio) formDataToSend.append('bio', formData.bio);
      
      // 如果有新头像文件，添加它
      if (formData.avatarFile) {
        formDataToSend.append('avatar', formData.avatarFile);
      }

      const response = await apiClient.put('/users/profile', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // 更新全局用户信息
      updateUser(response.data.user);
      
      setMessage({ type: 'success', text: '个人资料更新成功！' });
      setIsEditing(false);
      
      // 清理预览URL
      if (formData.avatarFile) {
        URL.revokeObjectURL(previewAvatar);
      }

    } catch (error) {
      console.error('更新个人资料失败:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.msg || '更新失败，请重试' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 取消编辑
  const handleCancelEdit = () => {
    // 恢复原始数据
    setFormData({
      username: user?.username || '',
      email: user?.email || '',
      bio: user?.bio || '',
      avatar: user?.avatar || ''
    });
    setPreviewAvatar(user?.avatar || '');
    setIsEditing(false);
    setMessage({ type: '', text: '' });
  };

  // 获取用户首字母（用于默认头像）
  const getUserInitial = () => {
    if (user?.username) {
      return user.username.charAt(0).toUpperCase();
    } else if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  // 统计用户数据（示例）
  const userStats = [
    { label: '创建知识点', value: user?.knowledgeCount || 0, icon: '📚' },
    { label: '复习次数', value: user?.reviewCount || 0, icon: '🔄' },
    { label: 'AI复述', value: user?.feynmanCount || 0, icon: '🎤' },
    { label: '测试完成', value: user?.quizCount || 0, icon: '📝' }
  ];

  return (
    <div style={{ 
      padding: '40px 20px', 
      maxWidth: '1000px', 
      margin: '0 auto',
      minHeight: 'calc(100vh - 60px)'
    }}>
      {/* 页面标题 */}
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{ 
          fontSize: '2.5rem', 
          marginBottom: '10px',
          background: 'linear-gradient(135deg, #667eea, #764ba2)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          个人中心
        </h1>
        <p style={{ color: '#6c757d', fontSize: '16px' }}>
          管理您的个人信息和学习设置
        </p>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '300px 1fr',
        gap: '30px'
      }}>
        {/* 左侧：个人信息卡片 */}
        <div style={{ 
          background: 'white',
          borderRadius: '16px',
          padding: '30px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
          border: '1px solid #eee',
          textAlign: 'center',
          height: 'fit-content'
        }}>
          {/* 头像区域 */}
          <div style={{ 
            position: 'relative',
            marginBottom: '25px',
            display: 'inline-block'
          }}>
            <div style={{
              width: '140px',
              height: '140px',
              borderRadius: '50%',
              background: previewAvatar ? 'transparent' : '#667eea',
              overflow: 'hidden',
              margin: '0 auto 15px',
              border: '4px solid white',
              boxShadow: '0 8px 25px rgba(0,0,0,0.15)'
            }}>
              {previewAvatar ? (
                <img 
                  src={previewAvatar} 
                  alt={formData.username}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
              ) : (
                <div style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '48px',
                  color: 'white',
                  fontWeight: 'bold',
                  background: 'linear-gradient(135deg, #667eea, #764ba2)'
                }}>
                  {getUserInitial()}
                </div>
              )}
            </div>
            
            {isEditing && (
              <button
                onClick={triggerFileInput}
                style={{
                  position: 'absolute',
                  bottom: '10px',
                  right: '10px',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: '#007bff',
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  boxShadow: '0 4px 12px rgba(0,123,255,0.3)'
                }}
              >
                📷
              </button>
            )}
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAvatarUpload}
              accept="image/*"
              style={{ display: 'none' }}
            />
          </div>

          {/* 用户名 */}
          {isEditing ? (
            <input
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              placeholder="请输入用户名"
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '18px',
                fontWeight: 'bold',
                textAlign: 'center',
                border: '2px solid #667eea',
                borderRadius: '8px',
                marginBottom: '15px',
                color: '#333'
              }}
            />
          ) : (
            <h2 style={{ 
              margin: '0 0 10px 0',
              color: '#333',
              fontSize: '24px'
            }}>
              {formData.username || '用户'}
            </h2>
          )}

          {/* 邮箱 */}
          <p style={{ 
            color: '#6c757d', 
            marginBottom: '20px',
            fontSize: '14px',
            wordBreak: 'break-all'
          }}>
            {formData.email}
          </p>

          {/* 个人简介 */}
          {isEditing ? (
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleInputChange}
              placeholder="介绍一下自己吧..."
              style={{
                width: '100%',
                height: '80px',
                padding: '12px',
                fontSize: '14px',
                border: '2px solid #e9ecef',
                borderRadius: '8px',
                marginBottom: '20px',
                resize: 'vertical'
              }}
            />
          ) : (
            <div style={{ 
              padding: '15px',
              background: '#f8f9fa',
              borderRadius: '8px',
              marginBottom: '25px',
              minHeight: '60px'
            }}>
              <p style={{ 
                margin: 0,
                color: formData.bio ? '#495057' : '#adb5bd',
                fontStyle: formData.bio ? 'normal' : 'italic',
                fontSize: '14px',
                lineHeight: '1.5'
              }}>
                {formData.bio || '还没有个人简介...'}
              </p>
            </div>
          )}

          {/* 编辑/保存按钮 */}
          <div style={{ display: 'flex', gap: '10px' }}>
            {isEditing ? (
              <>
                <button
                  onClick={handleSaveProfile}
                  disabled={isLoading}
                  style={{
                    flex: 1,
                    padding: '12px',
                    background: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    fontWeight: 'bold',
                    fontSize: '14px',
                    opacity: isLoading ? 0.7 : 1
                  }}
                >
                  {isLoading ? '保存中...' : '💾 保存'}
                </button>
                <button
                  onClick={handleCancelEdit}
                  style={{
                    flex: 1,
                    padding: '12px',
                    background: '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '14px'
                  }}
                >
                  ❌ 取消
                </button>
              </>
            ) : (
              <button
                onClick={() => setIsEditing(true)}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '14px'
                }}
              >
                ✏️ 编辑资料
              </button>
            )}
          </div>

          {/* 消息提示 */}
          {message.text && (
            <div style={{
              marginTop: '20px',
              padding: '12px',
              background: message.type === 'success' ? '#d4edda' : '#f8d7da',
              color: message.type === 'success' ? '#155724' : '#721c24',
              borderRadius: '6px',
              fontSize: '14px',
              textAlign: 'center',
              border: `1px solid ${message.type === 'success' ? '#c3e6cb' : '#f5c6cb'}`
            }}>
              {message.text}
            </div>
          )}
        </div>

        {/* 右侧：统计信息和设置 */}
        <div>
          {/* 学习统计 */}
          <div style={{ 
            background: 'white',
            borderRadius: '16px',
            padding: '25px',
            marginBottom: '30px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
            border: '1px solid #eee'
          }}>
            <h3 style={{ 
              margin: '0 0 20px 0',
              color: '#333',
              fontSize: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <span>📊</span>
              <span>学习统计</span>
            </h3>
            
            <div style={{ 
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '20px'
            }}>
              {userStats.map((stat, index) => (
                <div key={index} style={{
                  background: '#f8f9fa',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'center',
                  transition: 'transform 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.background = '#e9ecef';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.background = '#f8f9fa';
                }}
                >
                  <div style={{ 
                    fontSize: '32px',
                    marginBottom: '10px'
                  }}>
                    {stat.icon}
                  </div>
                  <div style={{ 
                    fontSize: '28px',
                    fontWeight: 'bold',
                    color: '#667eea',
                    marginBottom: '5px'
                  }}>
                    {stat.value}
                  </div>
                  <div style={{ 
                    fontSize: '14px',
                    color: '#6c757d'
                  }}>
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 账户设置 */}
          <div style={{ 
            background: 'white',
            borderRadius: '16px',
            padding: '25px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
            border: '1px solid #eee'
          }}>
            <h3 style={{ 
              margin: '0 0 20px 0',
              color: '#333',
              fontSize: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <span>⚙️</span>
              <span>账户设置</span>
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '15px',
                background: '#f8f9fa',
                borderRadius: '8px'
              }}>
                <div>
                  <div style={{ fontWeight: 'bold', color: '#333' }}>邮箱验证</div>
                  <div style={{ fontSize: '14px', color: user?.emailVerified ? '#28a745' : '#dc3545' }}>
                    {user?.emailVerified ? '✅ 已验证' : '❌ 未验证'}
                  </div>
                </div>
                <button style={{
                  padding: '8px 16px',
                  background: user?.emailVerified ? '#6c757d' : '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
                disabled={user?.emailVerified}
                >
                  {user?.emailVerified ? '已验证' : '发送验证邮件'}
                </button>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '15px',
                background: '#f8f9fa',
                borderRadius: '8px'
              }}>
                <div>
                  <div style={{ fontWeight: 'bold', color: '#333' }}>密码</div>
                  <div style={{ fontSize: '14px', color: '#6c757d' }}>上次修改：30天前</div>
                </div>
                <button style={{
                  padding: '8px 16px',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}>
                  修改密码
                </button>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '15px',
                background: '#f8f9fa',
                borderRadius: '8px'
              }}>
                <div>
                  <div style={{ fontWeight: 'bold', color: '#333' }}>学习偏好</div>
                  <div style={{ fontSize: '14px', color: '#6c757d' }}>默认难度：中等</div>
                </div>
                <button style={{
                  padding: '8px 16px',
                  background: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}>
                  设置偏好
                </button>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '15px',
                background: '#f8f9fa',
                borderRadius: '8px'
              }}>
                <div>
                  <div style={{ fontWeight: 'bold', color: '#333' }}>通知设置</div>
                  <div style={{ fontSize: '14px', color: '#6c757d' }}>复习提醒：开启</div>
                </div>
                <button style={{
                  padding: '8px 16px',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}>
                  管理通知
                </button>
              </div>
            </div>
          </div>

          {/* 账户安全警告 */}
          <div style={{ 
            background: '#fff3cd',
            borderRadius: '12px',
            padding: '20px',
            marginTop: '30px',
            border: '1px solid #ffeaa7'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center',
              marginBottom: '10px',
              color: '#856404'
            }}>
              <span style={{ fontSize: '20px', marginRight: '10px' }}>⚠️</span>
              <strong style={{ fontSize: '16px' }}>账户安全提示</strong>
            </div>
            <ul style={{ 
              margin: 0, 
              paddingLeft: '20px',
              fontSize: '14px',
              color: '#856404'
            }}>
              <li>请勿与他人共享您的账户信息</li>
              <li>定期更换密码以提高安全性</li>
              <li>开启邮箱验证以保护账户安全</li>
              <li>在公共设备上使用后请及时退出登录</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;