import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import MDEditor from '@uiw/react-md-editor'; // 引入 Markdown 编辑器
import { optimizeKnowledgeContent, quickFormat } from '../utils/textFormatter';
import { useState, useEffect, useRef } from 'react'; // 添加 useRef


function KnowledgePointFormPage() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [_showFormatHelp, _setShowFormatHelp] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const editorRef = useRef(null);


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
  }, [id, isEditing, navigate]); // 添加依赖项

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    // 基础验证：标题和内容不能为空
    if (!title.trim()) {
      setError('请输入知识点标题');
      return;
    }
    if (!content.trim()) {
      setError('请输入知识点内容');
      return;
    }
  try {
      setLoading(true);
      const kpData = { title, content };
      
      if (isEditing) {
        console.log('正在更新知识点，ID:', id);
        await apiClient.put(`/knowledge-points/${id}`, kpData);
        alert('知识点更新成功！');
      } else {
        await apiClient.post('/knowledge-points', kpData);
        alert('知识点创建成功！');
      }
      
      navigate('/');
    } catch (error) {
      console.error('保存知识点失败', error);
      const errorMsg = error.response?.data?.msg || '保存失败，请稍后重试';
      setError(errorMsg);
    } finally {
      setLoading(false);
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
      const optimized = optimizeKnowledgeContent(content, title || '知识点');
      setContent(optimized);
    } catch (err) {
      console.error('格式化失败:', err);
      alert('格式化失败，请检查文本格式');
    }
  };

  // 快速格式化（简单处理）
  const handleQuickFormat = () => {
    if (!content.trim()) {
      alert('请先输入内容');
      return;
    }
    
    const formatted = quickFormat(content);
    setContent(formatted);
  };

  // 插入示例文本
//   const insertExample = () => {
//     const example = `Q1. 数据仓库的四个特征
// 面向主题
// 集成的
// 不可修改
// 随时间变化

// Q2. 数据仓库数据的粒度与组织
// 数据的粒度是指数据仓库的数据单元中所保存数据的综合程度
// 数据的综合程度越高，其粒度越粗
// 数据仓库存储的数据粒度越细，则占用的存储空间越大，但提供的更细节的查询

// Q3. 知识发现概念
// 定义：知识发现（KDD）就是采用有效算法从大量的、不完全的、有噪声的、模糊和随机的数据中识别出有效的、新颖的、潜在有用乃至最终可理解的模式（Pattern）的非平凡过程
// 过程：
// 数据采集
// 数据预处理
// 数据挖掘
// 知识评价
// 知识应用
// 知识发现过程中一个特定而关键的步骤：数据挖掘`;
    
//     setContent(example);
//   };

  // 修改这个 return 语句，合并两个 return 的内容
  return (
    <div style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>{isEditing ? '编辑知识点' : '新建知识点'}</h1>
      
      {error && (
        <p style={{ color: 'red', marginBottom: '1rem' }}>
          {error}
        </p>
      )}
      
      {/* 工具栏 */}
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
        
        <button
          type="button"
          onClick={handleQuickFormat}
          style={{
            padding: '8px 16px',
            background: '#17a2b8',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '5px'
          }}
        >
          <span>⚡</span>
          快速格式化
        </button>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1rem' }}>
          <label>标题:</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ width: '100%', padding: '8px', fontSize: '1rem' }}
            required
            disabled={loading}
          />
        </div>
        
        <div style={{ marginBottom: '1rem' }}>
          <label>内容（支持 Markdown 和 LaTeX 公式）:</label>
          <MDEditor
            value={content}
            onChange={setContent}
            height={400}
            preview="edit"
            data-color-mode="light"
          />
        </div>
        
        <button
          type="submit"
          disabled={loading}
          style={{ 
            padding: '8px 20px', 
            fontSize: '1rem', 
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1
          }}
        >
          {loading ? '处理中...' : (isEditing ? '更新' : '创建')}
        </button>
      </form>
    </div>
  );
}
  
export default KnowledgePointFormPage;