import { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize from 'rehype-sanitize';
import mermaid from 'mermaid';
import 'katex/dist/katex.min.css';

// 创建独立的 Mermaid 组件
function MermaidComponent({ code }) {
  const [svg, setSvg] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const renderMermaid = async () => {
      try {
        if (typeof mermaid === 'undefined') {
          setError('Mermaid 未正确加载');
          return;
        }

        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        const { svg } = await mermaid.render(id, code);
        setSvg(svg);
        setError(null);
      } catch (err) {
        console.error('Mermaid 渲染错误:', err);
        setError(`图表渲染失败: ${err.message}`);
      }
    };

    renderMermaid();
  }, [code]);

  if (error) {
    return (
      <div style={{ color: 'red', border: '1px solid red', padding: '10px' }}>
        {error}
        <div>原始代码: {code}</div>
      </div>
    );
  }

  if (!svg) {
    return <div style={{ color: 'blue' }}>渲染图表中...</div>;
  }

  return (
    <div 
      dangerouslySetInnerHTML={{ __html: svg }} 
      style={{ textAlign: 'center' }}
    />
  );
}

// 文本清理函数 - 完全避免控制字符
const cleanTextContent = (text) => {
  if (!text) return '';
  
  let cleaned = text;
  
  // 移除零宽空格与不可见字符
  cleaned = cleaned
    .replace(/\u200B/g, '')
    .replace(/\u200C/g, '')
    .replace(/\u200D/g, '')
    .replace(/\uFEFF/g, '')
    .replace(/\u2060/g, '')
    .replace(/\u2061/g, '')
    .replace(/\u2062/g, '')
    .replace(/\u2063/g, '')
    .replace(/\u2064/g, '');

  // 过滤控制字符，只保留常见可见范围与换行/制表等
  cleaned = cleaned
    .split('')
    .filter(char => {
      const code = char.charCodeAt(0);
      return (code >= 32 && code <= 126) ||
             (code >= 160 && code <= 55295) ||
             (code >= 57344 && code <= 65533) ||
             code === 9 || code === 10 || code === 13;
    })
    .join('');

  // 保留换行，但归一化多空白为单空格（保留段落结构由 Markdown 处理）
  cleaned = cleaned.replace(/\t/g, ' ').replace(/[ ]+/g, ' ').trim();

  return cleaned;
};

function DashboardPage() {
  const [knowledgePoints, setKnowledgePoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchKnowledgePoints = async () => {
      try {
        setLoading(true);
        const response = await apiClient.get('/knowledge-points');
        console.log('获取到的知识点数据:', response.data);
        
        // 检查ID格式
        response.data.forEach((kp, index) => {
          const idRegex = /^[0-9a-fA-F]{24}$/;
          if (!idRegex.test(kp._id)) {
            console.error(`知识点 ${index} ID格式错误:`, kp._id);
          }
        });
        
        setKnowledgePoints(response.data);
        setError('');
      } catch (err) {
        setError('获取知识点失败');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchKnowledgePoints();
  }, []);

  useEffect(() => {
    mermaid.initialize({ 
      startOnLoad: true,
      theme: 'default'
    });
    mermaid.contentLoaded();
  }, [knowledgePoints]);

  // 删除逻辑
  const handleDelete = async (id) => {
    const idRegex = /^[0-9a-fA-F]{24}$/;
    if (!idRegex.test(id)) {
      console.error('无效的知识点ID格式:', id);
      alert('无效的知识点ID格式，请刷新页面重试');
      return;
    }
    
    if (window.confirm('你确定要删除这个知识点吗？')) {
      try {
        console.log('发送删除请求，ID:', id);
        const response = await apiClient.delete(`/knowledge-points/${id}`);
        console.log('删除响应:', response.data);
        setKnowledgePoints(knowledgePoints.filter((kp) => kp._id !== id));
        alert('知识点删除成功！');
      } catch (error) {
        console.error('删除失败详情:', error);
        console.error('响应数据:', error.response?.data);
        console.error('状态码:', error.response?.status);
        
        let errorMessage = '删除失败: ';
        if (error.response?.data?.msg) {
          errorMessage += error.response.data.msg;
        } else if (error.response?.status === 401) {
          errorMessage += '认证失败，请重新登录';
        } else if (error.response?.status === 404) {
          errorMessage += '知识点不存在';
        } else if (error.response?.status === 500) {
          errorMessage += '服务器内部错误，请联系管理员';
        } else {
          errorMessage += error.message || '未知错误';
        }
        
        alert(errorMessage);
      }
    }
  };

  if (loading) return <p>加载中...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <div>
      <h1>我的知识点</h1>
      <Link to="/kp/new">
        <button>+ 新建知识点</button>
      </Link>

      <div style={{ marginTop: '20px' }}>
        {knowledgePoints.length === 0 ? (
          <p>你还没有任何知识点，快去创建一个吧！</p>
        ) : (
          <ul>
            {knowledgePoints.map((kp) => (
              <li key={kp._id} style={{ border: '1px solid #ccc', margin: '10px', padding: '10px' }}>
                <h2>{kp.title}</h2>

                {/* 渲染 Markdown（含 KaTeX） */}
                <div className="markdown-content" style={{ background: '#f9f9f9', padding: '10px', borderRadius: '5px' }}>
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex, rehypeSanitize]}
                  >
                    {cleanTextContent(kp.content)}
                  </ReactMarkdown>
                </div>

                <div style={{ marginTop: 8 }}>
                  <Link to={`/quiz/${kp._id}`}>
                    <button>开始测评</button>
                  </Link>
                  <Link to={`/kp/edit/${kp._id}`} style={{ marginLeft: 8 }}>
                    <button>编辑</button>
                  </Link>
                  <button onClick={() => handleDelete(kp._id)} style={{ marginLeft: 8, background: 'red' }}>
                    删除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;