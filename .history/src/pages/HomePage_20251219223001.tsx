[file name]: HomePage.jsx
[file content begin]
import React , { FC } from 'react';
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
      <div style={{ marginBottom: '60px', paddingTop: '20px' }}>
        <div style={{
          display: 'inline-block',
          padding: '12px 24px',
          background: 'linear-gradient(135deg, rgba(88, 186, 171, 0.1), rgba(239, 117, 80, 0.1))',
          borderRadius: '20px',
          marginBottom: '20px',
          border: '1px solid rgba(88, 186, 171, 0.2)'
        }}>
          <span style={{
            color: 'var(--primary-green)',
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
          background: 'linear-gradient(135deg, var(--primary-green), var(--primary-coral))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          lineHeight: '1.2'
        }}>
          智能学习平台
        </h1>
        
        <p style={{ 
          fontSize: '1.3rem', 
          color: 'var(--text-secondary)',
          maxWidth: '800px',
          margin: '0 auto 40px',
          lineHeight: '1.6'
        }}>
          基于费曼学习法，通过AI辅助的复述、测试和复习系统，
          <span style={{ color: 'var(--primary-green)', fontWeight: '600' }}> 高效掌握知识</span>
        </p>
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <Link to="/knowledge-points">
            <button className="theme-button" style={{
              padding: '18px 40px',
              fontSize: '16px',
              fontWeight: 'bold',
              background: 'linear-gradient(135deg, var(--primary-green), var(--primary-coral))'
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
              color: 'var(--text-primary)'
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
          borderTop: '4px solid var(--primary-green)'
        }}>
          <div style={{ 
            fontSize: '64px', 
            marginBottom: '25px',
            background: 'linear-gradient(135deg, var(--primary-green), var(--secondary-teal))',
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
            color: 'var(--primary-green)',
            textDecoration: 'none',
            fontWeight: '600',
            fontSize: '14px',
            padding: '8px 0',
            borderBottom: '2px solid var(--primary-green)'
          }}>
            开始练习 →
          </Link>
        </div>
        
        <div className="theme-card" style={{
          padding: '40px 30px',
          textAlign: 'center',
          borderTop: '4px solid var(--primary-coral)'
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
          borderTop: '4px solid var(--primary-gold)'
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
        background: 'linear-gradient(135deg, rgba(88, 186, 171, 0.05), rgba(239, 117, 80, 0.05))',
        borderRadius: '24px',
        border: '1px solid rgba(88, 186, 171, 0.1)'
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
              background: 'rgba(88, 186, 171, 0.1)',
              marginBottom: '20px',
              fontSize: '24px',
              color: 'var(--primary-green)'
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
              background: 'rgba(239, 117, 80, 0.1)',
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
              background: 'rgba(235, 183, 1, 0.1)',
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
              background: 'rgba(78, 205, 196, 0.1)',
              marginBottom: '20px',
              fontSize: '24px',
              color: 'var(--secondary-teal)'
            }}>🎮</div>
            <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>互动学习</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
              游戏化学习体验，提升学习兴趣
            </p>
          </div>
        </div>
      </div>
      
      {/* CTA区域 */}
      <div style={{ 
        marginTop: '80px', 
        textAlign: 'center',
        padding: '60px 40px',
        background: 'linear-gradient(135deg, var(--primary-green), var(--primary-coral))',
        borderRadius: '24px',
        color: 'white'
      }}>
        <h2 style={{ fontSize: '2.5rem', marginBottom: '20px', color: 'white' }}>
          立即开始您的学习之旅
        </h2>
        <p style={{ 
          fontSize: '1.1rem', 
          marginBottom: '30px',
          maxWidth: '600px',
          margin: '0 auto 30px',
          opacity: 0.9
        }}>
          加入数万名学习者，体验AI驱动的个性化学习
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <Link to="/register">
            <button style={{
              padding: '18px 40px',
              fontSize: '16px',
              fontWeight: 'bold',
              background: 'white',
              color: 'var(--primary-green)',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
            }}>
              免费注册
            </button>
          </Link>
          <Link to="/login">
            <button style={{
              padding: '18px 40px',
              fontSize: '16px',
              fontWeight: 'bold',
              background: 'transparent',
              color: 'white',
              border: '2px solid white',
              borderRadius: '12px',
              cursor: 'pointer'
            }}>
              已有账号？登录
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
[file content end]