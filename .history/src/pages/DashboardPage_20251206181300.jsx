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
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const renderMermaid = async () => {
      try {
        if (typeof mermaid === 'undefined') {
          setError('Mermaid 未正确加载');
          return;
        }
        
        // 清理代码
        const cleanCode = code.trim()
          .replace(/^```mermaid\s*/i, '')
          .replace(/```\s*$/g, '')
          .trim();
          
        if (!cleanCode) {
          setError('Mermaid 代码为空');
          return;
        }

        // 确保mermaid已初始化
        if (!mermaid.initialize) {
          setError('Mermaid 未初始化');
          return;
        }
        
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        
        // 创建临时容器
        const tempDiv = document.createElement('div');
        tempDiv.id = id;
        tempDiv.style.visibility = 'hidden';
        tempDiv.style.position = 'absolute';
        
        // 设置内容
        tempDiv.textContent = cleanCode;
        
        // 临时添加到DOM
        document.body.appendChild(tempDiv);
        
        try {
          // 渲染
          const { svg } = await mermaid.render(id, cleanCode);
          setSvg(svg);
          setError(null);
        } catch (renderErr) {
          throw renderErr;
        }try {
  const { svg } = await mermaid.render(id, cleanCode);
  setSvg(svg);
  setError(null);
} finally {
  // 清理临时元素
  if (document.body.contains(tempDiv)) {
    document.body.removeChild(tempDiv);
  }
}
try {
  const { svg } = await mermaid.render(id, cleanCode);
  setSvg(svg);
  setError(null);
} finally {
  // 清理临时元素
  if (document.body.contains(tempDiv)) {
    document.body.removeChild(tempDiv);
  }
}
try {
  const { svg } = await mermaid.render(id, cleanCode);
  setSvg(svg);
  setError(null);
} finally {
  // 清理临时元素
  if (document.body.contains(tempDiv)) {
    document.body.removeChild(tempDiv);
  }
}
try {
  const { svg } = await mermaid.render(id, cleanCode);
  setSvg(svg);
  setError(null);
} finally {
  // 清理临时元素
  if (document.body.contains(tempDiv)) {
    document.body.removeChild(tempDiv);
  }
}
 try {
  const { svg } = await mermaid.render(id, cleanCode);
  setSvg(svg);
  setError(null);
} finally {
  // 清理临时元素
  if (document.body.contains(tempDiv)) {
    document.body.removeChild(tempDiv);
  }
}
try {
  const { svg } = await mermaid.render(id, cleanCode);
  setSvg(svg);
  setError(null);
} finally {
  // 清理临时元素
  if (document.body.contains(tempDiv)) {
    document.body.removeChild(tempDiv);
  }
}
 {
          // 清理临时元素
          if (document.body.contains(tempDiv)) {
            document.body.removeChild(tempDiv);
          }
        }
      } catch (err) {
        console.error('Mermaid 渲染错误:', err);
        setError(`图表渲染失败: ${err.message}`);
        
        // 重试机制
        if (attempt < 2) {
          setTimeout(() => {
            setAttempt(prev => prev + 1);
          }, 1000);
        }
      }
    };

    renderMermaid();
  }, [code, attempt]);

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
  
  // 方法1: 使用字符范围（避免控制字符）
  cleaned = cleaned
    // 移除零宽空格
    .replace(/\u200B/g, '')
    .replace(/\u200C/g, '')
    .replace(/\u200D/g, '')
    .replace(/\uFEFF/g, '')
    // 移除其他不可见字符
    .replace(/\u2060/g, '')
    .replace(/\u2061/g, '')
    .replace(/\u2062/g, '')
    .replace(/\u2063/g, '')
    .replace(/\u2064/g, '');
  
  // 方法2: 使用更安全的方式移除控制字符
  // 只保留可见字符和常见空白字符
  cleaned = cleaned
    .split('')
    .filter(char => {
      const code = char.charCodeAt(0);
      // 保留：正常字符、空格、制表符、换行符
      return (code >= 32 && code <= 126) ||  // 基本拉丁字符
             (code >= 160 && code <= 55295) || // 其他常见字符
             (code >= 57344 && code <= 65533) || // 更多字符
             code === 9 ||  // 制表符
             code === 10 || // 换行符
             code === 13;   // 回车符
    })
    .join('');
  
  // 规范化空格
  cleaned = cleaned
    .replace(/\s+/g, ' ')
    .trim();
  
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
                <h2>{cleanTextContent(kp.title)}</h2>
                {/* 渲染 Markdown + 公式 */}
                <div
                  className="markdown-content"
                  style={{ background: '#f9f9f9', padding: '10px', borderRadius: '5px' }}
                >
                  {/* 使用清理后的内容进行渲染 */}
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex, rehypeSanitize]}
                    style={{ lineHeight: 1.8 }}
                    components={{
                      code({ className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className || '');
                        // 清理代码内容中的特殊字符
                        const codeContent = cleanTextContent(String(children).replace(/\n$/, ''));
                        
                        if (match && match[1] === 'mermaid') {
                          return <MermaidComponent code={codeContent} />;
                        }
                        
                        return (
                          <code className={className} {...props}>
                            {children}
                          </code>
                        );
                      }
                    }}
                  >
                    {cleanTextContent(kp.content)}
                  </ReactMarkdown>
                </div>
                <Link to={`/kp/edit/${kp._id}`}>
                  <button>编辑</button>
                </Link>

                <Link to={`/feynman/${kp._id}`}>
                  开始复述
                </Link>

                <button
                  onClick={() => handleDelete(kp._id)}
                  style={{ marginLeft: '10px', background: 'red' }}
                >
                  删除
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;