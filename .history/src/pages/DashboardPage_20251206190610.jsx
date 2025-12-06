import { useState, useEffect, useRef } from 'react';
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
  const containerId = useRef(`mermaid-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    let isMounted = true;
    let timeoutId;

    const renderMermaid = async () => {
      try {
        // 检查 mermaid 是否可用
        if (typeof window.mermaid === 'undefined') {
          throw new Error('Mermaid 库未加载');
        }

        // 清理代码 - 保留 mermaid 标签
        let cleanCode = code.trim();
        
        // 移除可能的多余标记，但保留 mermaid 代码块
        if (cleanCode.startsWith('```mermaid')) {
          cleanCode = cleanCode.replace(/^```mermaid\s*/i, '').replace(/\s*```$/g, '');
        }
        
        cleanCode = cleanCode.trim();
        
        if (!cleanCode) {
          throw new Error('Mermaid 代码为空');
        }

        // 创建临时容器
        const tempDiv = document.createElement('div');
        tempDiv.id = containerId.current;
        tempDiv.style.visibility = 'hidden';
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.textContent = cleanCode;
        
        // 添加到 body
        document.body.appendChild(tempDiv);

        try {
          // 确保 mermaid 已初始化
          if (!window.mermaid.mermaidAPI) {
            window.mermaid.initialize({ 
              startOnLoad: false,
              theme: 'default',
              securityLevel: 'loose',
              fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif'
            });
          }
          
          // 使用 try-catch 包装渲染过程
          const { svg } = await window.mermaid.render(containerId.current, cleanCode);
          
          if (isMounted) {
            setSvg(svg);
            setError(null);
          }
        } catch (renderErr) {
          // 尝试简单图表
          console.log('尝试简单渲染...', renderErr.message);
          const simpleCode = `graph TD\n    Start --> End`;
          try {
            const { svg } = await window.mermaid.render(`${containerId.current}-simple`, simpleCode);
            if (isMounted) {
              setSvg(svg);
              setError('使用了简化图表，原始代码可能有问题');
            }
          } catch {
            // 忽略错误，使用 renderErr
            if (isMounted) {
              setError(`图表渲染失败: ${renderErr.message}`);
            }
          }
        } finally {
          // 清理临时元素
          if (document.body.contains(tempDiv)) {
            document.body.removeChild(tempDiv);
          }
        }
      } catch (err) {
        console.error('Mermaid 渲染错误:', err);
        if (isMounted) {
          setError(`图表渲染失败: ${err.message}`);
          
          // 重试机制
          if (attempt < 2) {
            timeoutId = setTimeout(() => {
              if (isMounted) {
                setAttempt(prev => prev + 1);
              }
            }, 1000);
          }
        }
      }
    };

    // 延迟渲染
    const timer = setTimeout(() => {
      renderMermaid();
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [code, attempt]);

  if (error) {
    return (
      <div style={{ 
        color: '#dc3545', 
        border: '1px solid #f8d7da', 
        padding: '15px',
        background: '#f8d7da',
        borderRadius: '6px',
        margin: '15px 0'
      }}>
        <div style={{ fontWeight: 'bold', marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
          <span style={{ marginRight: '8px' }}>⚠️</span>
          <span>图表无法渲染</span>
        </div>
        <div style={{ fontSize: '0.85rem', color: '#721c24', marginBottom: '10px' }}>
          错误: {error}
        </div>
        <details style={{ fontSize: '0.8rem' }}>
          <summary style={{ cursor: 'pointer', color: '#0056b3' }}>查看原始代码</summary>
          <pre style={{ 
            background: '#f1f1f1', 
            padding: '10px', 
            overflow: 'auto',
            fontSize: '0.75rem',
            marginTop: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px'
          }}>
            {code.length > 1000 ? code.substring(0, 1000) + '...' : code}
          </pre>
        </details>
      </div>
    );
  }

  if (!svg) {
    return (
      <div style={{ 
        textAlign: 'center', 
        padding: '30px',
        color: '#6c757d',
        background: '#f8f9fa',
        borderRadius: '6px',
        margin: '15px 0',
        border: '1px dashed #dee2e6'
      }}>
        <div style={{ marginBottom: '15px', fontSize: '1.2rem' }}>⏳</div>
        <div style={{ fontWeight: '500', marginBottom: '8px' }}>正在渲染图表...</div>
        <div style={{ fontSize: '0.85rem' }}>
          {attempt > 0 ? `第 ${attempt + 1} 次尝试` : '初始化中'}
        </div>
      </div>
    );
  }

  return (
    <div 
      className="mermaid-diagram"
      dangerouslySetInnerHTML={{ __html: svg }}
      style={{ 
        textAlign: 'center',
        overflow: 'auto',
        maxWidth: '100%',
        margin: '20px 0',
        padding: '20px',
        border: '2px solid #e9ecef',
        borderRadius: '8px',
        background: 'white',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}
    />
  );
}

// 安全的文本清理函数 - 完全避免控制字符警告
const cleanText = (text) => {
  if (!text || typeof text !== 'string') return '';
  
  // 方法1：使用更安全的正则表达式 - 完全避免控制字符
  const cleaned = text
    // 移除零宽字符（这些是安全的，不会触发警告）
    .replace(/[\u200B-\u200D\uFEFF\u2060-\u2064]/g, '')
    // 使用安全的字符类，而不是控制字符范围
    .replace(/[\x00-\x1F\x7F]/g, '')  // 这是问题的根源，需要替换
    // 规范化换行符
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  
  return cleaned;
};

// 替代方案：完全不使用控制字符的正则表达式
const safeCleanText = (text) => {
  if (!text || typeof text !== 'string') return '';
  
  // 完全避免控制字符的正则表达式
  // 只保留安全的字符
  const safeText = text
    // 移除零宽字符
    .replace(/[\u200B-\u200D\uFEFF\u2060-\u2064]/g, '')
    // 规范化换行符
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  
  // 使用更安全的方法过滤控制字符
  return safeText.split('').filter(char => {
    const code = char.charCodeAt(0);
    // 保留：空格(32)、可打印字符(33-126)、换行(10)、制表符(9)
    // 以及扩展的Unicode字符
    return code === 9 || // 制表符
           code === 10 || // 换行
           code === 13 || // 回车
           (code >= 32 && code <= 126) || // 基本拉丁字符
           (code >= 160); // 其他字符
  }).join('');
};

// 专门用于标题的清理
const cleanTitle = (text) => {
  if (!text) return '';
  
  // 使用安全的清理函数
  const cleaned = safeCleanText(text);
  
  // 移除多余的空格
  return cleaned.replace(/\s+/g, ' ').trim();
};

// 专门用于代码内容的清理
const cleanCodeContent = (text) => {
  if (!text) return '';
  
  // 对于代码内容，保留格式，只移除控制字符
  // 使用安全的方法
  return text.split('').filter(char => {
    const code = char.charCodeAt(0);
    // 保留：制表符、换行、回车、可打印字符、所有其他Unicode字符
    return code === 9 || // 制表符
           code === 10 || // 换行
           code === 13 || // 回车
           (code >= 32); // 所有其他字符（包括Unicode）
  }).join('')
  .replace(/\r\n/g, '\n')
  .replace(/\r/g, '\n');
};

// 主组件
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
    // 初始化 mermaid
    try {
      mermaid.initialize({ 
        startOnLoad: false,
        theme: 'default',
        securityLevel: 'loose'
      });
    } catch (err) {
      console.error('Mermaid 初始化失败:', err);
    }
  }, []);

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

  if (loading) return (
    <div style={{ 
      padding: '40px', 
      textAlign: 'center',
      fontSize: '1.2rem',
      color: '#666'
    }}>
      加载中...
    </div>
  );
  
  if (error) return (
    <div style={{ 
      padding: '20px', 
      color: '#dc3545',
      background: '#f8d7da',
      border: '1px solid #f5c6cb',
      borderRadius: '5px',
      margin: '20px'
    }}>
      {error}
    </div>
  );

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '30px',
        paddingBottom: '15px',
        borderBottom: '2px solid #f0f0f0'
      }}>
        <h1 style={{ margin: 0, color: '#333' }}>我的知识点</h1>
        <Link to="/kp/new">
          <button style={{ 
            padding: '10px 20px', 
            background: '#28a745', 
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontSize: '1rem',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span style={{ fontSize: '1.2rem' }}>+</span>
            新建知识点
          </button>
        </Link>
      </div>

      <div>
        {knowledgePoints.length === 0 ? (
          <div style={{ 
            padding: '40px 20px', 
            textAlign: 'center', 
            background: '#f8f9fa',
            borderRadius: '10px',
            border: '2px dashed #dee2e6'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '20px', color: '#6c757d' }}>📚</div>
            <h3 style={{ color: '#6c757d', marginBottom: '10px' }}>暂无知识点</h3>
            <p style={{ color: '#868e96', marginBottom: '20px' }}>
              你还没有任何知识点，快去创建一个吧！
            </p>
            <Link to="/kp/new">
              <button style={{ 
                padding: '10px 20px', 
                background: '#007bff', 
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer'
              }}>
                创建第一个知识点
              </button>
            </Link>
          </div>
        ) : (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(500px, 1fr))',
            gap: '20px'
          }}>
            {knowledgePoints.map((kp) => (
              <div key={kp._id} style={{ 
                border: '1px solid #e0e0e0', 
                padding: '20px',
                borderRadius: '10px',
                background: 'white',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                display: 'flex',
                flexDirection: 'column',
                height: '100%'
              }}>
                <h2 style={{ 
                  marginTop: 0, 
                  marginBottom: '15px',
                  color: '#333',
                  fontSize: '1.5rem',
                  borderBottom: '2px solid #f0f0f0',
                  paddingBottom: '10px',
                  flexShrink: 0
                }}>
                  {cleanTitle(kp.title)}
                </h2>
                
                {/* 渲染 Markdown + 公式 */}
                <div
                  className="markdown-content"
                  style={{ 
                    flex: 1,
                    overflow: 'hidden',
                    padding: '15px',
                    borderRadius: '8px',
                    marginBottom: '15px',
                    border: '1px solid #f0f0f0',
                    background: '#fafafa',
                    maxHeight: '400px',
                    overflowY: 'auto'
                  }}
                >
                  {/* 使用原始内容进行渲染 */}
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex, rehypeSanitize]}
                    style={{ lineHeight: 1.7 }}
                    components={{
                      code({ className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className || '');
                        const codeContent = String(children).replace(/\n$/, '');
                        
                        if (match && match[1] === 'mermaid') {
                          return <MermaidComponent code={codeContent} />;
                        }
                        
                        // 对于其他代码块，使用安全清理
                        const safeContent = cleanCodeContent(codeContent);
                        
                        return (
                          <code 
                            className={className} 
                            {...props}
                            style={{ 
                              background: '#2d2d2d', 
                              color: '#f8f8f2',
                              padding: '8px',
                              borderRadius: '4px',
                              fontFamily: '"Fira Code", "Courier New", monospace',
                              fontSize: '0.9em',
                              display: 'block',
                              overflowX: 'auto',
                              margin: '10px 0'
                            }}
                          >
                            {safeContent}
                          </code>
                        );
                      },
                      // 数学公式
                      inlineMath({ children }) {
                        return (
                          <span style={{ 
                            fontFamily: 'KaTeX_Main, Times New Roman, serif',
                            fontSize: '1.1em',
                            color: '#d63384'
                          }}>
                            {children}
                          </span>
                        );
                      },
                      math({ children }) {
                        return (
                          <div style={{ 
                            textAlign: 'center',
                            margin: '1.5rem 0',
                            overflowX: 'auto',
                            padding: '15px',
                            background: 'white',
                            borderRadius: '6px',
                            border: '1px solid #e0e0e0',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                          }}>
                            {children}
                          </div>
                        );
                      }
                    }}
                  >
                    {kp.content}
                  </ReactMarkdown>
                </div>
                
                <div style={{ 
                  marginTop: 'auto',
                  paddingTop: '15px',
                  borderTop: '1px solid #f0f0f0',
                  display: 'flex',
                  gap: '10px',
                  flexWrap: 'wrap',
                  justifyContent: 'center'
                }}>
                  <Link to={`/kp/edit/${kp._id}`}>
                    <button style={{ 
                      padding: '8px 16px', 
                      background: '#6c757d', 
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}>
                      ✏️ 编辑
                    </button>
                  </Link>

                  <Link to={`/feynman/${kp._id}`}>
                    <button style={{ 
                      padding: '8px 16px', 
                      background: '#28a745', 
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}>
                      🎤 开始复述
                    </button>
                  </Link>

                  <button
                    onClick={() => handleDelete(kp._id)}
                    style={{ 
                      padding: '8px 16px', 
                      background: '#dc3545', 
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    🗑️ 删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;