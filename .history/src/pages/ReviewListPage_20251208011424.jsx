import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function ReviewListPage() {
  const navigate = useNavigate();
  const [reviewItems, setReviewItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    needReview: 0,
    reviewed: 0
  });

  useEffect(() => {
    fetchReviewList();
  }, []);

  // 获取复习列表
  const fetchReviewList = async () => {
    try {
      setLoading(true);
      
      // 先获取所有知识点
      const response = await apiClient.get('/knowledge-points');
      const allKnowledgePoints = response.data;
      
      // 过滤出需要复习的知识点（这里假设有reviewList字段）
      const itemsNeedingReview = allKnowledgePoints.filter(kp => {
        // 如果有错题记录或上次测试不通过，标记为需要复习
        return kp.reviewList === true || 
               kp.lastAttemptCorrect === false ||
               (kp.reviewCount && kp.reviewCount > 0);
      });
      
      // 模拟统计数据
      const today = new Date().toISOString().split('T')[0];
      const itemsForToday = itemsNeedingReview.filter(item => {
        // 模拟：需要复习的知识点
        return !item.lastReviewed || 
               new Date(item.lastReviewed).toISOString().split('T')[0] !== today;
      });
      
      setReviewItems(itemsForToday.map(kp => ({
        id: kp._id,
        title: kp.title,
        content: kp.content,
        lastReviewed: kp.lastReviewed || '未复习',
        reviewCount: kp.reviewCount || 0,
        needsReview: true,
        difficulty: kp.difficulty || '中等'
      })));
      
      setStats({
        total: itemsNeedingReview.length,
        needReview: itemsForToday.length,
        reviewed: itemsNeedingReview.length - itemsForToday.length
      });
      
      setError(null);
    } catch (err) {
      console.error('获取复习列表失败:', err);
      setError('获取复习列表失败，请稍后重试');
      
      // 使用模拟数据
      setReviewItems([
        {
          id: '1',
          title: 'SQL知识',
          content: 'SQL是结构化查询语言，用于管理关系数据库...',
          lastReviewed: '2024-01-15',
          reviewCount: 3,
          needsReview: true,
          difficulty: '中等'
        },
        {
          id: '2',
          title: 'React Hooks',
          content: 'React Hooks是React 16.8引入的新特性...',
          lastReviewed: '2024-01-14',
          reviewCount: 2,
          needsReview: true,
          difficulty: '基础'
        }
      ]);
      
      setStats({
        total: 5,
        needReview: 2,
        reviewed: 3
      });
    } finally {
      setLoading(false);
    }
  };

  // 开始复习（跳转到测试页面）
  const handleStartReview = (id) => {
    navigate(`/quiz/${id}`);
  };

  // 查看知识点详情
  const handleViewDetails = (id) => {
    // 这里可以跳转到知识点详情页面，或者打开模态框
    alert('查看知识点详情功能');
  };

  // 标记为已复习
  const handleMarkAsReviewed = async (id) => {
    try {
      // 调用API更新复习状态
      await apiClient.put(`/knowledge-points/${id}`, {
        lastReviewed: new Date().toISOString(),
        reviewCount: (reviewItems.find(item => item.id === id)?.reviewCount || 0) + 1,
        reviewList: false
      });
      
      // 更新本地状态
      setReviewItems(reviewItems.filter(item => item.id !== id));
      setStats(prev => ({
        ...prev,
        needReview: prev.needReview - 1,
        reviewed: prev.reviewed + 1
      }));
      
      alert('已标记为已复习！');
    } catch (error) {
      console.error('标记失败:', error);
      alert('标记失败，请重试');
    }
  };

  // 格式化日期
  const formatDate = (dateString) => {
    if (!dateString || dateString === '未复习') return '未复习';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('zh-CN');
    } catch {
      return dateString;
    }
  };

  return (
    <div style={{ 
      padding: '20px', 
      maxWidth: '1200px', 
      margin: '0 auto',
      minHeight: 'calc(100vh - 60px)'
    }}>
      <h1 style={{ marginBottom: '30px', color: '#333' }}>🔄 我的复习列表</h1>
      
      {/* 统计卡片 */}
      <div style={{ 
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '20px',
        marginBottom: '30px'
      }}>
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '25px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>待复习知识点</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold', marginBottom: '5px' }}>
            {stats.needReview}
          </div>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>今日需要完成</div>
        </div>
        
        <div style={{
          background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
          color: 'white',
          padding: '25px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(79, 172, 254, 0.3)'
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>已复习知识点</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold', marginBottom: '5px' }}>
            {stats.reviewed}
          </div>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>本月已完成</div>
        </div>
        
        <div style={{
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          color: 'white',
          padding: '25px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(240, 147, 251, 0.3)'
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>复习进度</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold', marginBottom: '5px' }}>
            {stats.total > 0 ? Math.round((stats.reviewed / stats.total) * 100) : 0}%
          </div>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>整体完成率</div>
        </div>
      </div>
      
      {/* 复习列表 */}
      {loading ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 20px',
          background: '#f8f9fa',
          borderRadius: '12px'
        }}>
          <div className="spinner" style={{
            display: 'inline-block',
            width: '50px',
            height: '50px',
            border: '5px solid #f3f3f3',
            borderTop: '5px solid #007bff',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '20px'
          }}></div>
          <p style={{ fontSize: '18px', color: '#495057' }}>加载复习列表...</p>
        </div>
      ) : error ? (
        <div style={{ 
          padding: '30px', 
          background: '#f8d7da', 
          color: '#721c24',
          borderRadius: '12px',
          marginBottom: '20px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚠️</div>
          <h3 style={{ marginBottom: '10px' }}>加载失败</h3>
          <p style={{ marginBottom: '20px' }}>{error}</p>
          <button 
            onClick={fetchReviewList}
            style={{
              padding: '10px 20px',
              background: '#721c24',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
          >
            重试
          </button>
        </div>
      ) : reviewItems.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 20px',
          background: '#f8f9fa',
          borderRadius: '12px'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎉</div>
          <h3 style={{ marginBottom: '15px', color: '#28a745' }}>恭喜！</h3>
          <p style={{ 
            color: '#6c757d', 
            fontSize: '16px',
            marginBottom: '25px',
            maxWidth: '600px',
            margin: '0 auto 25px'
          }}>
            目前没有需要复习的知识点。继续保持良好的学习习惯！
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
            <button 
              onClick={() => navigate('/')}
              style={{
                padding: '12px 24px',
                background: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              去学习新知识
            </button>
            <button 
              onClick={() => navigate('/knowledge-points')}
              style={{
                padding: '12px 24px',
                background: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              浏览我的知识点
            </button>
          </div>
        </div>
      ) : (
        <>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            paddingBottom: '15px',
            borderBottom: '1px solid #dee2e6'
          }}>
            <div>
              <h3 style={{ margin: 0, color: '#333', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span>📚</span>
                <span>待复习知识点 ({reviewItems.length}个)</span>
              </h3>
              <p style={{ margin: '5px 0 0 0', color: '#6c757d', fontSize: '14px' }}>
                按照艾宾浩斯遗忘曲线建议，今天需要复习这些知识点
              </p>
            </div>
            <button 
              onClick={fetchReviewList}
              style={{
                padding: '8px 16px',
                background: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span>🔄</span>
              刷新列表
            </button>
          </div>
          
          <div style={{ 
            display: 'grid',
            gap: '20px'
          }}>
            {reviewItems.map((item) => (
              <div 
                key={item.id}
                style={{
                  background: 'white',
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  overflow: 'hidden',
                  borderLeft: '6px solid #dc3545',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.12)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                }}
              >
                <div style={{ padding: '25px' }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '15px'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                        <h3 style={{ 
                          margin: 0, 
                          color: '#333',
                          fontSize: '20px',
                          fontWeight: '600'
                        }}>
                          {item.title}
                        </h3>
                        <span style={{ 
                          padding: '4px 10px',
                          background: item.difficulty === '基础' ? '#d4edda' : 
                                     item.difficulty === '中等' ? '#fff3cd' : '#f8d7da',
                          color: item.difficulty === '基础' ? '#155724' : 
                               item.difficulty === '中等' ? '#856404' : '#721c24',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: 'bold'
                        }}>
                          {item.difficulty}
                        </span>
                      </div>
                      
                      <div style={{ 
                        display: 'flex', 
                        gap: '20px',
                        color: '#666',
                        fontSize: '14px',
                        marginBottom: '15px'
                      }}>
                        <span>📅 上次复习: {formatDate(item.lastReviewed)}</span>
                        <span>🔄 复习次数: {item.reviewCount}</span>
                        <span style={{ color: '#dc3545', fontWeight: 'bold' }}>
                          ⚠️ 需要复习
                        </span>
                      </div>
                      
                      {/* 知识点内容预览 */}
                      <div style={{ 
                        marginTop: '15px',
                        padding: '15px',
                        background: '#f8f9fa',
                        borderRadius: '8px',
                        maxHeight: '120px',
                        overflow: 'hidden',
                        position: 'relative'
                      }}>
                        <div style={{ 
                          maxHeight: '90px',
                          overflow: 'hidden'
                        }}>
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {item.content.length > 200 ? item.content.substring(0, 200) + '...' : item.content}
                          </ReactMarkdown>
                        </div>
                        <div style={{
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          height: '30px',
                          background: 'linear-gradient(to top, #f8f9fa, transparent)'
                        }}></div>
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '20px',
                    borderTop: '1px solid #eee'
                  }}>
                    <div style={{ fontSize: '14px', color: '#666' }}>
                      <span style={{ fontWeight: 'bold' }}>💡 建议：</span>
                      建议使用"费曼学习法"复述，然后进行测试巩固
                    </div>
                    
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button 
                        onClick={() => handleViewDetails(item.id)}
                        style={{
                          padding: '8px 16px',
                          background: 'transparent',
                          color: '#007bff',
                          border: '1px solid #007bff',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: '500',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>👁️</span>
                        查看详情
                      </button>
                      
                      <button 
                        onClick={() => handleStartReview(item.id)}
                        style={{
                          padding: '8px 20px',
                          background: '#28a745',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>📝</span>
                        开始复习
                      </button>
                      
                      <button 
                        onClick={() => handleMarkAsReviewed(item.id)}
                        style={{
                          padding: '8px 16px',
                          background: '#6c757d',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>✅</span>
                        标记完成
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default ReviewListPage;