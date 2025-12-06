import React, { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize from 'rehype-sanitize';
import mermaid from 'mermaid';
import 'katex/dist/katex.min.css'; // KaTeX 样式

// 创建独立的 Mermaid 组件
function MermaidComponent({ code }) {
  const [svg, setSvg] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const renderMermaid = async () => {
      try {
        mermaid.initialize({ startOnLoad: false, theme: 'default' });
        const id = `mermaid-${Math.random().toString(36).slice(2, 9)}`;
        const { svg } = await mermaid.render(id, code);
        if (mounted) {
          setSvg(svg);
          setError(null);
        }
      } catch (err) {
        console.error('Mermaid 渲染错误:', err);
        if (mounted) setError(err.message || 'Mermaid 渲染失败');
      }
    };
    renderMermaid();
    return () => { mounted = false; };
  }, [code]);

  if (error) return <pre style={{ color: 'red' }}>Mermaid 渲染失败: {error}</pre>;
  if (!svg) return <div>图表渲染中...</div>;
  return <div dangerouslySetInnerHTML={{ __html: svg }} style={{ textAlign: 'center' }} />;
}

// 文本清理函数，保留 Markdown 可解析内容
const cleanTextContent = (text) => {
  if (!text) return '';
  // 简单去除不可见字符，保留 Markdown 符号
  return String(text)
    .replace(/[\u200B-\u200F\uFEFF]/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
};

function DashboardPage() {
  const [knowledgePoints, setKnowledgePoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchKnowledgePoints = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get('/knowledge-points');
        console.log('后端返回 knowledgePoints:', res.data); // <<== 检查 content 是 Markdown 还是 HTML
        setKnowledgePoints(res.data || []);
        setError('');
      } catch (err) {
        console.error('获取知识点失败', err);
        setError('获取知识点失败');
      } finally {
        setLoading(false);
      }
    };
    fetchKnowledgePoints();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('确定删除？')) return;
    try {
      await apiClient.delete(`/knowledge-points/${id}`);
      setKnowledgePoints((s) => s.filter((kp) => kp._id !== id));
    } catch (err) {
      console.error('删除失败', err);
      alert('删除失败');
    }
  };

  if (loading) return <p>加载中...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <div>
      <h1>我的知识点</h1>
      <Link to="/kp/new"><button>+ 新建知识点</button></Link>

      <div style={{ marginTop: 20 }}>
        {knowledgePoints.length === 0 ? (
          <p>暂无知识点</p>
        ) : (
          <ul>
            {knowledgePoints.map((kp) => (
              <li key={kp._id} style={{ border: '1px solid #ddd', margin: 10, padding: 12 }}>
                <h2>{kp.title}</h2>

                <div style={{ background: '#fafafa', padding: 12, borderRadius: 6 }}>
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex, rehypeSanitize]}
                    components={{
                      // 覆写 code 渲染：识别 language-mermaid 并使用 MermaidComponent
                      code({ node, inline, className, children, ...props }) {
                        
                        const match = /language-(\w+)/.exec(className || '');
                        const lang = match?.[1] || '';
                        const codeText = String(children).replace(/\n$/, '');
                        if (!inline && lang === 'mermaid') {
                          return <MermaidComponent code={codeText} />;
                        }
                        // 默认 code 渲染（保留原样）
                        return (
                          <code className={className} {...props} style={{ whiteSpace: 'pre-wrap' }}>
                            {children}
                          </code>
                        );
                      }
                    }}
                  >
                    {cleanTextContent(kp.content)}
                  </ReactMarkdown>
                </div>

                <div style={{ marginTop: 8 }}>
                  <Link to={`/quiz/${kp._id}`}><button>开始测评</button></Link>
                  <Link to={`/kp/edit/${kp._id}`} style={{ marginLeft: 8 }}><button>编辑</button></Link>
                  <button onClick={() => handleDelete(kp._id)} style={{ marginLeft: 8, background: 'red' }}>删除</button>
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