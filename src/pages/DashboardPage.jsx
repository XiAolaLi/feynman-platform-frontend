import { useState, useEffect, useRef, useMemo } from 'react'; // 添加 useMemo
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import mermaid from 'mermaid';
import 'katex/dist/katex.min.css';

// 预处理函数：确保脚本和危险标签被正确处理
const preprocessContent = (content) => {
  if (!content) return '';
  
  let processedContent = content;
  
  // 1. 处理 <script> 标签 - 替换为代码块
  processedContent = processedContent.replace(
    /(<script[\s\S]*?>[\s\S]*?<\/script>)/gi,
    '```\n$1\n```'
  );
  
  // 2. 处理危险的 on* 事件属性
  processedContent = processedContent.replace(
    /on\w+\s*=\s*["'][^"']*["']/gi,
    (match) => {
      // 将事件属性转换为代码块
      return '\n```\n' + match + '\n```\n';
    }
  );
  
  // 3. 处理前面有1-3个空格的HTML标签
  processedContent = processedContent.replace(
    /^(\s{1,3})(<(\/)?(script|iframe|object|embed|link|style)[\s\S]*?>)/gmi,
    (match, spaces, tag) => {
      // 移除前面的空格，让标签能被正确识别和处理
      return tag;
    }
  );
  
  // 4. 处理带有危险属性的标签
  const dangerousAttributes = ['onerror', 'onload', 'onclick', 'onmouseover', 'onmouseout'];
  dangerousAttributes.forEach(attr => {
    const regex = new RegExp(`<([^>]*?)\\s+${attr}\\s*=\\s*["'][^"']*["'][^>]*?>`, 'gi');
    processedContent = processedContent.replace(regex, (match, tagName) => {
      // 移除危险属性
      return `<${tagName}>`;
    });
  });
  
  return processedContent;
};

// 创建独立的 Mermaid 组件 - 修复版本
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
        if (typeof window === 'undefined') {
          throw new Error('需要在浏览器环境中运行');
        }

        if (typeof window.mermaid === 'undefined') {
          // 动态加载 mermaid
          try {
            const mermaidModule = await import('mermaid');
            window.mermaid = mermaidModule.default;
          } catch (_loadErr) {
            throw new Error('Mermaid 库加载失败');
          }
        }

        // 清理代码
        let cleanCode = code.trim();
        
        // 移除代码块标记
        if (cleanCode.startsWith('```mermaid')) {
          cleanCode = cleanCode.replace(/^```mermaid\s*/i, '').replace(/\s*```$/g, '');
        }
        
        cleanCode = cleanCode.trim();
        
        if (!cleanCode) {
          throw new Error('Mermaid 代码为空');
        }

        // 确保 mermaid 已初始化
        if (!window.mermaid.initialized) {
          window.mermaid.initialize({ 
            startOnLoad: false,
            theme: 'default',
            securityLevel: 'loose'
          });
          window.mermaid.initialized = true;
        }

        // 渲染图表
        const { svg } = await window.mermaid.render(containerId.current, cleanCode);
        
        if (isMounted) {
          setSvg(svg);
          setError(null);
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

    // 延迟渲染，确保组件已挂载
    const timer = setTimeout(() => {
      renderMermaid();
    }, 100);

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

// 专门用于标题的清理
const cleanTitle = (text) => {
  if (!text) return '';
  
  // 移除潜在的危险字符
  const cleaned = String(text)
    .replace(/[<>&'"`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  return cleaned;
};

// 自定义 sanitize schema，确保过滤所有危险元素
const customSanitizeSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames || []), 'math', 'mi', 'mn', 'mo', 'mrow', 'msup', 'msub', 'mfrac', 'msqrt', 'mtable', 'mtr', 'mtd', 'semantics', 'annotation'],
  attributes: {
    ...defaultSchema.attributes,
    '*': [...(defaultSchema.attributes?.['*'] || []), 'className', 'style'],
    'span': [...(defaultSchema.attributes?.span || []), 'className', 'style'],
    'code': [...(defaultSchema.attributes?.code || []), 'className', 'style'],
    'pre': [...(defaultSchema.attributes?.pre || []), 'className', 'style'],
    'img': [...(defaultSchema.attributes?.img || []), 'src', 'alt', 'title', 'width', 'height', 'style'],
    'a': [...(defaultSchema.attributes?.a || []), 'href', 'title', 'target', 'rel', 'style'],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: [...(defaultSchema.protocols?.href || []), 'http', 'https', 'mailto'],
    src: [...(defaultSchema.protocols?.src || []), 'http', 'https', 'data'],
  },
  clobberPrefix: '',
  strip: ['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta[charset]', 'meta[http-equiv]'],
  clobber: [],
  ancestors: {
    ...defaultSchema.ancestors,
    tbody: ['table'],
    thead: ['table'],
    tfoot: ['table'],
    tr: ['table', 'thead', 'tbody', 'tfoot'],
    td: ['tr'],
    th: ['tr'],
  },
};

// 主组件
function DashboardPage() {
  const [knowledgePoints, setKnowledgePoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState(''); // 新增：搜索词状态
  const [searchMode, setSearchMode] = useState('title'); // 新增：搜索模式：title/content/both

  // 使用 useMemo 缓存搜索结果，避免每次重新计算
  const filteredKnowledgePoints = useMemo(() => {
    if (!searchTerm.trim()) {
      return knowledgePoints;
    }
    
    const term = searchTerm.toLowerCase().trim();
    
    return knowledgePoints.filter(kp => {
      const titleMatch = kp.title?.toLowerCase().includes(term);
      const contentMatch = kp.content?.toLowerCase().includes(term);
      
      switch (searchMode) {
        case 'title':
          return titleMatch;
        case 'content':
          return contentMatch;
        case 'both':
          return titleMatch || contentMatch;
        default:
          return titleMatch;
      }
    });
  }, [knowledgePoints, searchTerm, searchMode]);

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

  // 初始化 mermaid
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        mermaid.initialize({ 
          startOnLoad: false,
          theme: 'default',
          securityLevel: 'loose'
        });
        mermaid.initialized = true;
      } catch (err) {
        console.error('Mermaid 初始化失败:', err);
      }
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

      {/* 新增：搜索区域 */}
      <div style={{ 
        marginBottom: '30px',
        padding: '20px',
        background: '#f8f9fa',
        borderRadius: '10px',
        border: '1px solid #e9ecef',
        boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
      }}>
        <div style={{ 
          display: 'flex', 
          gap: '15px',
          flexWrap: 'wrap',
          alignItems: 'flex-end'
        }}>
          {/* 搜索框 */}
          <div style={{ flex: 1, minWidth: '300px' }}>
            <label style={{ 
              display: 'block', 
              marginBottom: '8px',
              fontWeight: '500',
              color: '#495057'
            }}>
              搜索知识点
            </label>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center',
              background: 'white',
              border: '1px solid #ced4da',
              borderRadius: '6px',
              padding: '5px 10px'
            }}>
              <span style={{ 
                fontSize: '1.2rem', 
                marginRight: '10px',
                color: '#6c757d'
              }}>
                🔍
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="输入关键词搜索标题或内容..."
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: '1rem',
                  padding: '8px 0',
                  background: 'transparent'
                }}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '1.2rem',
                    color: '#6c757d'
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          </div>
          
          {/* 搜索模式选择 */}
          <div>
            <label style={{ 
              display: 'block', 
              marginBottom: '8px',
              fontWeight: '500',
              color: '#495057'
            }}>
              搜索范围
            </label>
            <div style={{ display: 'flex', gap: '10px' }}>
              {['title', 'content', 'both'].map((mode) => (
                <button
                  key={mode}
                  onClick={() => setSearchMode(mode)}
                  style={{
                    padding: '8px 16px',
                    background: searchMode === mode ? '#007bff' : 'white',
                    color: searchMode === mode ? 'white' : '#495057',
                    border: `1px solid ${searchMode === mode ? '#007bff' : '#ced4da'}`,
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: searchMode === mode ? '500' : '400',
                    transition: 'all 0.2s'
                  }}
                >
                  {mode === 'title' && '标题'}
                  {mode === 'content' && '内容'}
                  {mode === 'both' && '全部'}
                </button>
              ))}
            </div>
          </div>
          
          {/* 搜索结果统计 */}
          <div style={{ 
            textAlign: 'right',
            minWidth: '150px'
          }}>
            <div style={{ fontSize: '0.9rem', color: '#6c757d' }}>
              共找到 {filteredKnowledgePoints.length} 个知识点
            </div>
            {searchTerm && knowledgePoints.length > 0 && (
              <div style={{ fontSize: '0.8rem', color: '#28a745', marginTop: '5px' }}>
                {filteredKnowledgePoints.length === knowledgePoints.length 
                  ? '显示全部知识点' 
                  : `已过滤 ${knowledgePoints.length - filteredKnowledgePoints.length} 个`
                }
              </div>
            )}
          </div>
        </div>
        
        {/* 搜索建议/热门标签（可选） */}
        {!searchTerm && knowledgePoints.length > 0 && (
          <div style={{ marginTop: '15px' }}>
            <div style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '8px' }}>
              热门标签：
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {/* 简单的关键词提取（可以更复杂） */}
              {(() => {
                // 从知识点标题中提取常见关键词作为标签
                const words = knowledgePoints
                  .flatMap(kp => kp.title.split(/\s+/))
                  .filter(word => word.length > 1 && word.length < 8)
                  .slice(0, 8);
                
                const uniqueWords = [...new Set(words)];
                
                return uniqueWords.map((word, index) => (
                  <button
                    key={index}
                    onClick={() => setSearchTerm(word)}
                    style={{
                      padding: '5px 10px',
                      background: '#e9ecef',
                      color: '#495057',
                      border: 'none',
                      borderRadius: '15px',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      transition: 'all 0.2s'
                    }}
                  >
                    {word}
                  </button>
                ));
              })()}
            </div>
          </div>
        )}
      </div>

      <div>
        {filteredKnowledgePoints.length === 0 ? (
          <div style={{ 
            padding: '40px 20px', 
            textAlign: 'center', 
            background: '#f8f9fa',
            borderRadius: '10px',
            border: '2px dashed #dee2e6'
          }}>
            {searchTerm ? (
              <>
                <div style={{ fontSize: '3rem', marginBottom: '20px', color: '#6c757d' }}>🔍</div>
                <h3 style={{ color: '#6c757d', marginBottom: '10px' }}>未找到匹配的知识点</h3>
                <p style={{ color: '#868e96', marginBottom: '20px' }}>
                  未找到包含 "<strong>{searchTerm}</strong>" 的知识点
                </p>
                <button
                  onClick={() => setSearchTerm('')}
                  style={{ 
                    padding: '10px 20px', 
                    background: '#6c757d', 
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    marginRight: '10px'
                  }}
                >
                  清除搜索
                </button>
                <Link to="/kp/new">
                  <button style={{ 
                    padding: '10px 20px', 
                    background: '#007bff', 
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}>
                    新建知识点
                  </button>
                </Link>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
        ) : (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(500px, 1fr))',
            gap: '20px'
          }}>
            {filteredKnowledgePoints.map((kp) => (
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
                  {/* 使用预处理后的内容进行渲染 */}
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[
                      rehypeKatex,
                      [rehypeSanitize, customSanitizeSchema]
                    ]}
                    components={{
                      code({ className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className || '');
                        const codeContent = String(children).replace(/\n$/, '');
                        
                        if (match && match[1] === 'mermaid') {
                          return <MermaidComponent code={codeContent} />;
                        }
                        
                        // 检查代码块中是否包含危险内容
                        const cleanedCode = String(children)
                          .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
                          .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
                        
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
                            {cleanedCode}
                          </code>
                        );
                      },
                      // 数学公式渲染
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
                      },
                      inlineMath({ children }) {
                        return (
                          <span style={{ 
                            fontFamily: 'KaTeX_Math, KaTeX_Main, Times New Roman, serif',
                            fontSize: '1.1em',
                            color: '#d63384',
                            backgroundColor: '#f8f9fa',
                            padding: '0 2px',
                            borderRadius: '3px'
                          }}>
                            {children}
                          </span>
                        );
                      },
                      // 添加对危险标签的处理（三重保障）
                      script() {
                        return null;
                      },
                      img({ ...props }) {
                        const safeProps = { ...props };
                        delete safeProps.onerror;
                        delete safeProps.onload;
                        delete safeProps.onclick;
                        safeProps.loading = 'lazy';
                        safeProps.referrerPolicy = 'no-referrer';
                        return <img {...safeProps} style={{ maxWidth: '100%', height: 'auto' }} />;
                      },
                      iframe() {
                        return null;
                      },
                      style() {
                        return null;
                      },
                      link() {
                        return null;
                      },
                      a({ href, children, ...props }) {
                        const safeProps = { ...props };
                        delete safeProps.onclick;
                        delete safeProps.onmouseover;
                        delete safeProps.onmouseout;
                        return (
                          <a 
                            href={href} 
                            {...safeProps}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            style={{ color: '#007bff' }}
                          >
                            {children}
                          </a>
                        );
                      },
                      // 处理所有可能的危险元素
                      '*': ({ node, ...props }) => {
                        // 检查并移除所有危险属性
                        const safeProps = { ...props };
                        
                        // 移除所有以 on 开头的事件属性
                        Object.keys(safeProps).forEach(key => {
                          if (key.startsWith('on') && key.length > 2) {
                            delete safeProps[key];
                          }
                        });
                        
                        // 移除危险属性
                        delete safeProps.onerror;
                        delete safeProps.onload;
                        delete safeProps.onclick;
                        delete safeProps.onmouseover;
                        delete safeProps.onmouseout;
                        
                        // 使用默认的渲染方式
                        return React.createElement(node.tagName, safeProps);
                      }
                    }}
                  >
                    {preprocessContent(kp.content)}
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

                  <Link to={`/quiz/${kp._id}`}>
                    <button style={{ 
                      padding: '8px 16px', 
                      background: '#17a2b8', 
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}>
                      📝 开始测评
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