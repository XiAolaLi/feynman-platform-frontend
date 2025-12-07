import React from 'react';
import { Link } from 'react-router-dom';

function HomePage() {
  return (
    <div style={{ 
      padding: '40px 20px', 
      maxWidth: '1200px', 
      margin: '0 auto',
      textAlign: 'center'
    }}>
      <div style={{ marginBottom: '60px' }}>
        <h1 style={{ 
          fontSize: '3rem', 
          color: '#333',
          marginBottom: '20px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontWeight: '800'
        }}>
          AI 学习平台
        </h1>
        <p style={{ 
          fontSize: '1.2rem', 
          color: '#666',
          maxWidth: '800px',
          margin: '0 auto 40px',
          lineHeight: '1.6'
        }}>
          基于费曼学习法，通过AI辅助的复述、测试和复习系统，帮助你高效掌握知识
        </p>
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <Link to="/knowledge-points">
            <button style={{
              padding: '15px 30px',
              background: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,123,255,0.3)',
              transition: 'transform 0.2s'
            }}>
              📚 开始学习
            </button>
          </Link>
          <Link to="/review-list">
            <button style={{
              padding: '15px 30px',
              background: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(40,167,69,0.3)',
              transition: 'transform 0.2s'
            }}>
              🔄 复习列表
            </button>
          </Link>
        </div>
      </div>
      
      {/* 功能特色展示 */}
      <div style={{ 
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '30px',
        marginTop: '60px'
      }}>
        <div style={{
          padding: '30px',
          background: 'white',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
          textAlign: 'left'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎤</div>
          <h3 style={{ marginBottom: '15px', color: '#333' }}>AI复述练习</h3>
          <p style={{ color: '#666', lineHeight: '1.6' }}>
            使用语音录制功能，结合费曼学习法进行知识点复述，AI自动评估并给出改进建议
          </p>
        </div>
        
        <div style={{
          padding: '30px',
          background: 'white',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
          textAlign: 'left'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>📝</div>
          <h3 style={{ marginBottom: '15px', color: '#333' }}>智能题目生成</h3>
          <p style={{ color: '#666', lineHeight: '1.6' }}>
            基于知识点内容自动生成选择题和简答题，根据答题情况智能调整复习计划
          </p>
        </div>
        
        <div style={{
          padding: '30px',
          background: 'white',
          borderRadius: '15px',
          boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
          textAlign: 'left'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>🔄</div>
          <h3 style={{ marginBottom: '15px', color: '#333' }}>智能复习系统</h3>
          <p style={{ color: '#666', lineHeight: '1.6' }}>
            基于艾宾浩斯遗忘曲线，自动跟踪学习进度，生成个性化复习计划
          </p>
        </div>
      </div>
    </div>
  );
}

export default HomePage;