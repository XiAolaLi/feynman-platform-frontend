import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import MDEditor from '@uiw/react-md-editor';
import { optimizeKnowledgeContent } from '../utils/textFormatter';
import { useState, useEffect } from 'react';

function KnowledgePointFormPage() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false); // 新增提交状态
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  // 使用 useEffect 来加载知识点数据（仅在编辑模式下）
  useEffect(() => {
    const fetchKnowledgePoint = async () => {
      if (isEditing) {
        try {
          setLoading(true);
          setError('');
          console.log('正在加载知识点，ID:', id);
          const response = await apiClient.get(`/knowledge-points/${id}`);
          const kpData = response.data;
          console.log('获取到的知识点数据:', kpData);
          setTitle(kpData.title || '');
          setContent(kpData.content || '');
        } catch (error) {
          console.error('加载知识点失败', error);
          const errorMsg = error.response?.data?.msg || '加载失败，请刷新页面重试';
          setError(errorMsg);
          
          // 如果是权限或不存在问题，3秒后跳转回首页
          if (error.response?.status === 403 || error.response?.status === 404) {
            setTimeout(() => {
              navigate('/');
            }, 3000);
          }
        } finally {
          setLoading(false);
        }
      }
    };
    fetchKnowledgePoint();
  }, [id, isEditing, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // 防止重复提交
    if (isSubmitting) {
      return;
    }
    
    // 基础验证：标题和内容不能为空
    if (!title.trim()) {
      setError('请输入知识点标题');
      return;
    }
    if (!content.trim()) {
      setError('请输入知识点内容');
      return;
    }
    
    setIsSubmitting(true); // 开始提交
    
    try {
      setLoading(true);
      const kpData = { 
        title: title.trim(), 
        content: content.trim() 
      };
      
      console.log('提交数据:', { 
        id, 
        isEditing, 
        titleLength: kpData.title.length,
        contentLength: kpData.content.length
      });
      
      let response;
      if (isEditing) {
        console.log('正在更新知识点，ID:', id);
        response = await apiClient.put(`/knowledge-points/${id}`, kpData);
        console.log('更新响应:', response.data);
      } else {
        response = await apiClient.post('/knowledge-points', kpData);
        console.log('创建响应:', response.data);
      }
      
      // 检查响应是否成功
      if (response.status >= 200 && response.status < 300) {
        alert(isEditing ? '知识点更新成功！' : '知识点创建成功！');
        navigate('/knowledge-points'); // 跳转到知识点列表页面
      } else {
        throw new Error(response.data?.msg || '保存失败');
      }
      
    } catch (error) {
      console.error('保存知识点失败详情:', error);
      
      // 详细的错误信息
      let errorMsg = '保存失败，请稍后重试';
      if (error.response) {
        console.error('响应状态:', error.response.status);
        console.error('响应数据:', error.response.data);
        
        if (error.response.status === 400) {
          errorMsg = error.response.data?.msg || '数据格式错误';
        } else if (error.response.status === 401) {
          errorMsg = '登录已过期，请重新登录';
        } else if (error.response.status === 403) {
          errorMsg = '没有权限执行此操作';
        } else if (error.response.status === 404) {
          errorMsg = '知识点不存在';
        } else if (error.response.status === 500) {
          errorMsg = '服务器内部错误，请联系管理员';
        } else {
          errorMsg = error.response.data?.msg || `服务器错误: ${error.response.status}`;
        }
      } else if (error.request) {
        console.error('请求失败:', error.request);
        errorMsg = '网络请求失败，请检查网络连接';
      } else {
        errorMsg = error.message;
      }
      
      setError(errorMsg);
      
      // 如果是网络问题，可以自动重试一次
      if (error.request && !isSubmitting) {
        setTimeout(() => {
          handleSubmit(e); // 自动重试一次
        }, 1000);
      }
    } finally {
      setLoading(false);
      setIsSubmitting(false);
    }
  };

  if (loading && isEditing) {
    return (
      <div style={{ padding: '1rem', textAlign: 'center' }}>
        <p>加载中...</p>
      </div>
    );
  }

  // 智能格式化文本
  const handleSmartFormat = () => {
    if (!content.trim()) {
      alert('请先输入内容');
      return;
    }
    
    try {
      console.log('开始智能格式化...');
      const optimized = optimizeKnowledgeContent(content, title || '知识点');
      console.log('格式化完成，新内容长度:', optimized.length);
      setContent(optimized);
    } catch (err) {
      console.error('格式化失败:', err);
      alert('格式化失败，请检查文本格式');
    }
  };

  return (
    <div style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>{isEditing ? '编辑知识点' : '新建知识点'}</h1>
      
      {error && (
        <div style={{ 
          padding: '10px', 
          background: '#f8d7da', 
          color: '#721c24',
          borderRadius: '5px',
          marginBottom: '1rem',
          border: '1px solid #f5c6cb'
        }}>
          <strong>❌ 错误:</strong> {error}
        </div>
      )}
      
      {/* 工具栏 - 只保留智能格式化 */}
      <div style={{ marginBottom: '1rem', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={handleSmartFormat}
          style={{
            padding: '8px 16px',
            background: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '5px'
          }}
        >
          <span>✨</span>
          智能格式化
        </button>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>标题:</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ 
              width: '100%', 
              padding: '8px', 
              fontSize: '1rem',
              border: '1px solid #ced4da',
              borderRadius: '4px'
            }}
            required
            disabled={loading}
            placeholder="请输入知识点标题"
          />
        </div>
        
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            内容（支持 Markdown 和 LaTeX 公式）:
          </label>
          <MDEditor
            value={content}
            onChange={setContent}
            height={400}
            preview="edit"
            data-color-mode="light"
          />
        </div>
        
        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
          <button
            type="submit"
            disabled={loading || isSubmitting}
            style={{ 
              padding: '8px 20px', 
              fontSize: '1rem', 
              cursor: (loading || isSubmitting) ? 'not-allowed' : 'pointer',
              opacity: (loading || isSubmitting) ? 0.6 : 1,
              background: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 'bold'
            }}
          >
            {isSubmitting ? '提交中...' : (loading ? '处理中...' : (isEditing ? '更新' : '创建'))}
          </button>
          
          <button
            type="button"
            onClick={() => navigate('/knowledge-points')}
            style={{ 
              padding: '8px 20px', 
              fontSize: '1rem', 
              cursor: 'pointer',
              background: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px'
            }}
          >
            取消
          </button>
        </div>
      </form>
      
      {/* 调试信息 */}
      <details style={{ marginTop: '20px', fontSize: '0.9rem' }}>
        <summary>调试信息</summary>
        <div style={{ 
          background: '#f8f9fa', 
          padding: '10px', 
          marginTop: '10px',
          borderRadius: '5px',
          border: '1px solid #e9ecef'
        }}>
          <p>标题长度: {title.length}</p>
          <p>内容长度: {content.length}</p>
          <p>编辑模式: {isEditing ? '是' : '否'}</p>
          <p>知识点ID: {id || '无'}</p>
          <p>提交状态: {isSubmitting ? '提交中' : '空闲'}</p>
        </div>
      </details>
    </div>
  );
}
  
export default KnowledgePointFormPage;