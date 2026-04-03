import React, { FC } from 'react';
import { Link } from 'react-router-dom';
import '../styles/theme.css';

const HomePage: FC = () => {
  return (
    <div style={{ 
      padding: '40px 20px', 
      maxWidth: '1200px', 
      margin: '0 auto',
      textAlign: 'center',
      background: 'var(--bg-light)',
      minHeight: '100vh'
    }}>
{/* 头部区域 */}
<div style={{ marginBottom: '60px', paddingTop: '20px' }}>
  <div style={{
    display: 'inline-block',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, rgba(83, 106, 210, 0.15), rgba(245, 87, 108, 0.15))', // 提高透明度
    borderRadius: '20px',
    marginBottom: '20px',
    border: '1px solid rgba(83, 106, 210, 0.3)' // 加深边框颜色
  }}>
    <span style={{
      color: 'var(--primary-purple)', // 确保颜色是紫色
      fontSize: '14px',
      fontWeight: '600'
    }}>
      🎯 AI驱动学习
    </span>
  </div>
  
  <h1 style={{ 
    fontSize: '3.5rem', 
    marginBottom: '20px',
    fontWeight: '800',
    background: 'linear-gradient(135deg, var(--primary-purple), var(--primary-coral))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    lineHeight: '1.2'
  }}>
    智能学习平台
  </h1>
  
  <p style={{ 
    fontSize: '1.3rem', 
    color: 'var(--text-primary)', // 改为主文本颜色，提高对比度
    maxWidth: '800px',
    margin: '0 auto 40px',
    lineHeight: '1.6'
  }}>
    基于费曼学习法，通过AI辅助的复述、测试和复习系统，
    <span style={{ color: 'var(--primary-purple)', fontWeight: '600' }}> 高效掌握知识</span>
  </p>
  
  <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
    <Link to="/knowledge-points">
      <button className="theme-button" style={{
        padding: '18px 40px',
        fontSize: '16px',
        fontWeight: 'bold',
        background: 'linear-gradient(135deg, var(--primary-purple), var(--primary-coral))',
        color: 'white' // 确保按钮文字是白色
      }}>
        📚 开始学习
      </button>
    </Link>
    <Link to="/review-list">
      <button className="theme-button" style={{
        padding: '18px 40px',
        fontSize: '16px',
        fontWeight: 'bold',
        background: 'var(--primary-gold)',
        color: 'var(--text-primary)' // 深色文字与金色背景对比
      }}>
        🔄 复习列表
      </button>
    </Link>
  </div>
</div>

{/* 功能特色展示 */}
<div style={{ 
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
  gap: '30px',
  marginTop: '80px'
}}>
  <div className="theme-card" style={{
    padding: '40px 30px',
    textAlign: 'center',
    borderTop: '4px solid var(--primary-purple)',
    background: 'white', // 改为白色背景
    border: '1px solid var(--neutral-medium)', // 添加边框
    boxShadow: '0 4px 20px rgba(0,0,0,0.08)' // 添加阴影增加层次感
  }}>
    <div style={{ 
      fontSize: '64px', 
      marginBottom: '25px',
      background: 'linear-gradient(135deg, var(--primary-purple), var(--primary-magenta))',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent'
    }}>🎤</div>
    <h3 style={{ 
      marginBottom: '20px', 
      color: 'var(--text-primary)',
      fontSize: '22px',
      fontWeight: '600'
    }}>AI复述练习</h3>
    <p style={{ 
      color: 'var(--text-secondary)', 
      lineHeight: '1.6',
      fontSize: '15px'
    }}>
      使用语音录制功能，结合费曼学习法进行知识点复述，
      AI自动评估并给出改进建议，提升表达能力
    </p>
    <Link to="/knowledge-points" style={{
      display: 'inline-block',
      marginTop: '25px',
      color: 'var(--primary-purple)',
      textDecoration: 'none',
      fontWeight: '600',
      fontSize: '14px',
      padding: '8px 0',
      borderBottom: '2px solid var(--primary-purple)'
    }}>
      开始练习 →
    </Link>
  </div>
  
  <div className="theme-card" style={{
    padding: '40px 30px',
    textAlign: 'center',
    borderTop: '4px solid var(--primary-coral)',
    background: 'white',
    border: '1px solid var(--neutral-medium)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
  }}>
    <div style={{ 
      fontSize: '64px', 
      marginBottom: '25px',
      background: 'linear-gradient(135deg, var(--primary-coral), var(--secondary-peach))',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent'
    }}>📝</div>
    <h3 style={{ 
      marginBottom: '20px', 
      color: 'var(--text-primary)',
      fontSize: '22px',
      fontWeight: '600'
    }}>智能题目生成</h3>
    <p style={{ 
      color: 'var(--text-secondary)', 
      lineHeight: '1.6',
      fontSize: '15px'
    }}>
      基于知识点内容自动生成选择题和简答题，
      根据答题情况智能调整复习计划，个性化学习路径
    </p>
    <Link to="/knowledge-points" style={{
      display: 'inline-block',
      marginTop: '25px',
      color: 'var(--primary-coral)',
      textDecoration: 'none',
      fontWeight: '600',
      fontSize: '14px',
      padding: '8px 0',
      borderBottom: '2px solid var(--primary-coral)'
    }}>
      生成题目 →
    </Link>
  </div>
  
  <div className="theme-card" style={{
    padding: '40px 30px',
    textAlign: 'center',
    borderTop: '4px solid var(--primary-gold)',
    background: 'white',
    border: '1px solid var(--neutral-medium)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
  }}>
    <div style={{ 
      fontSize: '64px', 
      marginBottom: '25px',
      background: 'linear-gradient(135deg, var(--primary-gold), #ffd166)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent'
    }}>🔄</div>
    <h3 style={{ 
      marginBottom: '20px', 
      color: 'var(--text-primary)',
      fontSize: '22px',
      fontWeight: '600'
    }}>智能复习系统</h3>
    <p style={{ 
      color: 'var(--text-secondary)', 
      lineHeight: '1.6',
      fontSize: '15px'
    }}>
      基于艾宾浩斯遗忘曲线，自动跟踪学习进度，
      生成个性化复习计划，确保知识长效记忆
    </p>
    <Link to="/review-list" style={{
      display: 'inline-block',
      marginTop: '25px',
      color: 'var(--primary-gold)',
      textDecoration: 'none',
      fontWeight: '600',
      fontSize: '14px',
      padding: '8px 0',
      borderBottom: '2px solid var(--primary-gold)'
    }}>
      查看计划 →
    </Link>
  </div>
</div>

{/* 特色功能补充 */}
<div style={{ 
  marginTop: '80px', 
  padding: '60px 40px',
  background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08), rgba(245, 87, 108, 0.08))', // 提高透明度
  borderRadius: '24px',
  border: '1px solid rgba(102, 126, 234, 0.15)' // 加深边框
}}>
  <h2 style={{ 
    textAlign: 'center', 
    marginBottom: '40px',
    fontSize: '2rem',
    color: 'var(--text-primary)' // 确保是深色文字
  }}>
    更多强大功能
  </h2>
  
  <div style={{ 
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '25px'
  }}>
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '60px',
        height: '60px',
        borderRadius: '16px',
        background: 'rgba(102, 126, 234, 0.15)',
        marginBottom: '20px',
        fontSize: '24px',
        color: 'var(--primary-purple)'
      }}>🧠</div>
      <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>知识图谱</h4>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
        可视化知识关联，构建系统化知识体系
      </p>
    </div>
    
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '60px',
        height: '60px',
        borderRadius: '16px',
        background: 'rgba(245, 87, 108, 0.15)',
        marginBottom: '20px',
        fontSize: '24px',
        color: 'var(--primary-coral)'
      }}>🤖</div>
      <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>AI问答助手</h4>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
        随时解答学习疑问，24小时在线辅导
      </p>
    </div>
    
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '60px',
        height: '60px',
        borderRadius: '16px',
        background: 'rgba(246, 211, 101, 0.15)',
        marginBottom: '20px',
        fontSize: '24px',
        color: 'var(--primary-gold)'
      }}>📊</div>
      <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>学习分析</h4>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
        详细学习报告，追踪进步轨迹
      </p>
    </div>
    
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '60px',
        height: '60px',
        borderRadius: '16px',
        background: 'rgba(79, 172, 254, 0.15)',
        marginBottom: '20px',
        fontSize: '24px',
        color: 'var(--primary-teal)'
      }}>🎮</div>
      <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>互动学习</h4>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
        游戏化学习体验，提升学习兴趣
      </p>
    </div>
  </div>
</div>
        
        <div className="theme-card" style={{
          padding: '40px 30px',
          textAlign: 'center',
          borderTop: '4px solid var(--primary-coral)',
          background: 'var(--bg-light)'
        }}>
          <div style={{ 
            fontSize: '64px', 
            marginBottom: '25px',
            background: 'linear-gradient(135deg, var(--primary-coral), var(--secondary-peach))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>📝</div>
          <h3 style={{ 
            marginBottom: '20px', 
            color: 'var(--text-primary)',
            fontSize: '22px',
            fontWeight: '600'
          }}>智能题目生成</h3>
          <p style={{ 
            color: 'var(--text-secondary)', 
            lineHeight: '1.6',
            fontSize: '15px'
          }}>
            基于知识点内容自动生成选择题和简答题，
            根据答题情况智能调整复习计划，个性化学习路径
          </p>
          <Link to="/knowledge-points" style={{
            display: 'inline-block',
            marginTop: '25px',
            color: 'var(--primary-coral)',
            textDecoration: 'none',
            fontWeight: '600',
            fontSize: '14px',
            padding: '8px 0',
            borderBottom: '2px solid var(--primary-coral)'
          }}>
            生成题目 →
          </Link>
        </div>
        
        <div className="theme-card" style={{
          padding: '40px 30px',
          textAlign: 'center',
          borderTop: '4px solid var(--primary-gold)',
          background: 'var(--bg-light)'
        }}>
          <div style={{ 
            fontSize: '64px', 
            marginBottom: '25px',
            background: 'linear-gradient(135deg, var(--primary-gold), #ffd166)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>🔄</div>
          <h3 style={{ 
            marginBottom: '20px', 
            color: 'var(--text-primary)',
            fontSize: '22px',
            fontWeight: '600'
          }}>智能复习系统</h3>
          <p style={{ 
            color: 'var(--text-secondary)', 
            lineHeight: '1.6',
            fontSize: '15px'
          }}>
            基于艾宾浩斯遗忘曲线，自动跟踪学习进度，
            生成个性化复习计划，确保知识长效记忆
          </p>
          <Link to="/review-list" style={{
            display: 'inline-block',
            marginTop: '25px',
            color: 'var(--primary-gold)',
            textDecoration: 'none',
            fontWeight: '600',
            fontSize: '14px',
            padding: '8px 0',
            borderBottom: '2px solid var(--primary-gold)'
          }}>
            查看计划 →
          </Link>
        </div>
      </div>
      
      {/* 特色功能补充 */}
      <div style={{ 
        marginTop: '80px', 
        padding: '60px 40px',
        background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(245, 87, 108, 0.05))',
        borderRadius: '24px',
        border: '1px solid rgba(102, 126, 234, 0.1)'
      }}>
        <h2 style={{ 
          textAlign: 'center', 
          marginBottom: '40px',
          fontSize: '2rem',
          color: 'var(--text-primary)'
        }}>
          更多强大功能
        </h2>
        
        <div style={{ 
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '25px'
        }}>
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '60px',
              height: '60px',
              borderRadius: '16px',
              background: 'rgba(102, 126, 234, 0.15)',
              marginBottom: '20px',
              fontSize: '24px',
              color: 'var(--primary-purple)'
            }}>🧠</div>
            <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>知识图谱</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
              可视化知识关联，构建系统化知识体系
            </p>
          </div>
          
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '60px',
              height: '60px',
              borderRadius: '16px',
              background: 'rgba(245, 87, 108, 0.15)',
              marginBottom: '20px',
              fontSize: '24px',
              color: 'var(--primary-coral)'
            }}>🤖</div>
            <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>AI问答助手</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
              随时解答学习疑问，24小时在线辅导
            </p>
          </div>
          
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '60px',
              height: '60px',
              borderRadius: '16px',
              background: 'rgba(246, 211, 101, 0.15)',
              marginBottom: '20px',
              fontSize: '24px',
              color: 'var(--primary-gold)'
            }}>📊</div>
            <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>学习分析</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
              详细学习报告，追踪进步轨迹
            </p>
          </div>
          
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '60px',
              height: '60px',
              borderRadius: '16px',
              background: 'rgba(79, 172, 254, 0.15)',
              marginBottom: '20px',
              fontSize: '24px',
              color: 'var(--primary-teal)'
            }}>🎮</div>
            <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>互动学习</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
              游戏化学习体验，提升学习兴趣
            </p>
          </div>
        </div>
      </div>
      
      {/* 常用链接模块 - 参考学校网站设计 */}
      <div style={{ 
        marginTop: '80px', 
        padding: '50px 40px',
        background: 'var(--bg-light)',
        borderRadius: '24px',
        border: '1px solid var(--neutral-medium)'
      }}>
        <h2 style={{ 
          textAlign: 'center', 
          marginBottom: '40px',
          fontSize: '2rem',
          color: 'var(--text-primary)',
          position: 'relative',
          paddingBottom: '20px'
        }}>
          <span style={{
            position: 'absolute',
            bottom: '0',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '60px',
            height: '4px',
            background: 'linear-gradient(135deg, #667eea, #764ba2)',
            borderRadius: '2px'
          }}></span>
          常用学习资源
        </h2>
        
        <p style={{
          textAlign: 'center',
          color: 'var(--text-secondary)',
          marginBottom: '40px',
          fontSize: '16px',
          maxWidth: '800px',
          margin: '0 auto 40px'
        }}>
          为您精选的高质量学习平台和工具，助力高效学习
        </p>
        
        <div style={{ 
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
          gap: '25px',
          marginTop: '30px'
        }}>
          {/* 豆包 */}
          <a 
            href="https://www.doubao.com/chat/" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '25px 20px',
              background: 'white',
              borderRadius: '16px',
              textDecoration: 'none',
              color: 'var(--text-primary)',
              border: '1px solid var(--neutral-medium)',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(102, 126, 234, 0.15)';
              e.currentTarget.style.borderColor = '#667eea';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
              e.currentTarget.style.borderColor = 'var(--neutral-medium)';
            }}
          >
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '15px',
              color: 'white',
              fontSize: '24px'
            }}>
              🤖
            </div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: '600' }}>豆包AI</h3>
            <p style={{ 
              margin: 0, 
              color: 'var(--text-secondary)', 
              fontSize: '14px',
              textAlign: 'center',
              lineHeight: '1.5'
            }}>
              字节跳动AI助手，智能问答与创作
            </p>
          </a>
          
          {/* DeepSeek */}
          <a 
            href="https://www.deepseek.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '25px 20px',
              background: 'white',
              borderRadius: '16px',
              textDecoration: 'none',
              color: 'var(--text-primary)',
              border: '1px solid var(--neutral-medium)',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(79, 172, 254, 0.15)';
              e.currentTarget.style.borderColor = '#4facfe';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
              e.currentTarget.style.borderColor = 'var(--neutral-medium)';
            }}
          >
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #4facfe, #00f2fe)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '15px',
              color: 'white',
              fontSize: '24px'
            }}>
              🔍
            </div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: '600' }}>DeepSeek</h3>
            <p style={{ 
              margin: 0, 
              color: 'var(--text-secondary)', 
              fontSize: '14px',
              textAlign: 'center',
              lineHeight: '1.5'
            }}>
              深度求索AI，强大的代码和文本助手
            </p>
          </a>
          
          {/* 哔哩哔哩 */}
          <a 
            href="https://www.bilibili.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '25px 20px',
              background: 'white',
              borderRadius: '16px',
              textDecoration: 'none',
              color: 'var(--text-primary)',
              border: '1px solid var(--neutral-medium)',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(240, 147, 251, 0.15)';
              e.currentTarget.style.borderColor = '#f093fb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
              e.currentTarget.style.borderColor = 'var(--neutral-medium)';
            }}
          >
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #f093fb, #f5576c)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '15px',
              color: 'white',
              fontSize: '24px'
            }}>
              📺
            </div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: '600' }}>哔哩哔哩</h3>
            <p style={{ 
              margin: 0, 
              color: 'var(--text-secondary)', 
              fontSize: '14px',
              textAlign: 'center',
              lineHeight: '1.5'
            }}>
              优质学习视频，丰富的知识区内容
            </p>
          </a>
          
          {/* 超星学习通 */}
          <a 
            href="https://passport2.chaoxing.com/login?fid=&newversion=true&refer=https%3A%2F%2Fi.chaoxing.com" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '25px 20px',
              background: 'white',
              borderRadius: '16px',
              textDecoration: 'none',
              color: 'var(--text-primary)',
              border: '1px solid var(--neutral-medium)',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(246, 211, 101, 0.15)';
              e.currentTarget.style.borderColor = '#f6d365';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
              e.currentTarget.style.borderColor = 'var(--neutral-medium)';
            }}
          >
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #f6d365, #fda085)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '15px',
              color: 'white',
              fontSize: '24px'
            }}>
              📚
            </div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: '600' }}>超星学习通</h3>
            <p style={{ 
              margin: 0, 
              color: 'var(--text-secondary)', 
              fontSize: '14px',
              textAlign: 'center',
              lineHeight: '1.5'
            }}>
              在线课程平台，高校教学资源
            </p>
          </a>
          
          {/* CSDN */}
          <a 
            href="https://www.csdn.net/" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '25px 20px',
              background: 'white',
              borderRadius: '16px',
              textDecoration: 'none',
              color: 'var(--text-primary)',
              border: '1px solid var(--neutral-medium)',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(88, 186, 171, 0.15)';
              e.currentTarget.style.borderColor = 'var(--primary-green)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
              e.currentTarget.style.borderColor = 'var(--neutral-medium)';
            }}
          >
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--primary-green), var(--secondary-teal))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '15px',
              color: 'white',
              fontSize: '24px'
            }}>
              💻
            </div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: '600' }}>CSDN</h3>
            <p style={{ 
              margin: 0, 
              color: 'var(--text-secondary)', 
              fontSize: '14px',
              textAlign: 'center',
              lineHeight: '1.5'
            }}>
              技术开发者社区，编程学习资源
            </p>
          </a>
          
          {/* GitHub */}
          <a 
            href="https://github.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '25px 20px',
              background: 'white',
              borderRadius: '16px',
              textDecoration: 'none',
              color: 'var(--text-primary)',
              border: '1px solid var(--neutral-medium)',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(36, 41, 46, 0.15)';
              e.currentTarget.style.borderColor = '#24292e';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
              e.currentTarget.style.borderColor = 'var(--neutral-medium)';
            }}
          >
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #24292e, #3f4448)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '15px',
              color: 'white',
              fontSize: '24px'
            }}>
              🐱
            </div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: '600' }}>GitHub</h3>
            <p style={{ 
              margin: 0, 
              color: 'var(--text-secondary)', 
              fontSize: '14px',
              textAlign: 'center',
              lineHeight: '1.5'
            }}>
              代码托管平台，开源项目学习
            </p>
          </a>
        </div>
        
        <div style={{ 
          marginTop: '40px', 
          textAlign: 'center',
          paddingTop: '30px',
          borderTop: '1px solid var(--neutral-medium)'
        }}>
          <p style={{ 
            margin: 0, 
            color: 'var(--text-muted)', 
            fontSize: '14px',
            lineHeight: '1.6'
          }}>
            更多优质资源持续更新中 · 欢迎推荐学习平台
            <br />
            <span style={{ fontSize: '12px', marginTop: '5px', display: 'inline-block' }}>
              注：以上链接均为第三方平台，请谨慎管理个人信息
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default HomePage;