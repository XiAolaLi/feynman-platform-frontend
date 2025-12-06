import React, { useState, useEffect, useRef } from 'react';
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
//import rehypeSanitize from 'rehype-sanitize';
import mermaid from 'mermaid';
import DOMPurify from 'dompurify';
import 'katex/dist/katex.min.css';
import renderMathInElement from 'katex/contrib/auto-render'; // 用于 HTML 路径的自动渲染

// Mermaid 组件（用于 Markdown code block 的 mermaid）
function MermaidComponent({ code }) {
  const [svg, setSvg] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    try {
      mermaid.initialize({ startOnLoad: false, theme: 'default' });
      const id = `mermaid-${Math.random().toString(36).slice(2, 9)}`;
      mermaid.render(id, code)
        .then(({ svg }) => { if (mounted) setSvg(svg); })
        .catch((e) => { console.error('mermaid.render error', e); if (mounted) setError(e.message || '渲染失败'); });
    } catch (err) {
      console.error('Mermaid 初始化或渲染错误', err);
      if (mounted) setError(err.message || '渲染失败');
    }
    return () => { mounted = false; };
  }, [code]);

  if (error) return <pre style={{ color: 'red' }}>Mermaid 渲染失败: {error}</pre>;
  if (!svg) return <div>图表渲染中...</div>;
  return <div dangerouslySetInnerHTML={{ __html: svg }} style={{ textAlign: 'center' }} />;
}

// 清理函数，保留可解析的 Markdown；主要用于去掉不可见字符
const cleanTextContent = (text) => {
  if (!text) return '';
  return String(text)
    .replace(/[\u200B-\u200F\uFEFF]/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
};

// 简单判断内容是否为 HTML（若为富文本编辑器生成的 HTML）
const looksLikeHTML = (s) => {
  if (!s) return false;
  const sample = s.trim().slice(0, 40).toLowerCase();
  return /<\/?[a-z][\s\S]*>/.test(sample) || sample.startsWith('<p') || sample.startsWith('<div') || sample.startsWith('&lt;');
};

function DashboardPage() {
  const [knowledgePoints, setKnowledgePoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const htmlContainersRef = useRef({}); // 存放 HTML 渲染容器引用，便于 post-process

  useEffect(() => {
    const fetchKnowledgePoints = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get('/knowledge-points');
        console.log('后端返回 knowledgePoints:', res.data);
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

  // 当 knowledgePoints 更新并且存在 HTML 渲染的容器时，执行 KaTeX auto-render 和 mermaid 渲染
  useEffect(() => {
    // 遍历已渲染的 HTML 容器并处理 math 与 mermaid
    Object.keys(htmlContainersRef.current).forEach((key) => {
      const el = htmlContainersRef.current[key];
      if (!el) return;

      // 1) KaTeX auto-render（渲染 $...$ 与 $$...$$）
      try {
        // renderMathInElement 会跳过已渲染的节点
        renderMathInElement(el, {
          // delimiters: 默认支持 \$...\$ 和 \$\$...\$\$
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        console.error('katex auto-render 失败', e);
      }

      // 2) Mermaid：查找 <pre><code class="language-mermaid"> 并渲染
      try {
        const codeBlocks = el.querySelectorAll('pre code.language-mermaid, code.language-mermaid');
        codeBlocks.forEach((codeNode, idx) => {
          const parent = codeNode.parentElement;
          const codeText = codeNode.textContent || codeNode.innerText || '';
          const container = document.createElement('div');
          container.className = 'mermaid-rendered';
          parent.replaceWith ? parent.replaceWith(container) : parent.parentNode.replaceChild(container, parent);
          // mermaid.render 返回 Promise
          const id = `mermaid-html-${key}-${idx}-${Math.random().toString(36).slice(2,6)}`;
          mermaid.render(id, codeText).then(({ svg }) => {
            container.innerHTML = svg;
          }).catch(err => {
            console.error('mermaid 渲染失败 for HTML content', err);
            container.innerHTML = `<pre style="color:red">Mermaid 渲染失败: ${err.message || err}</pre>`;
          });
        });
      } catch (e) {
        console.error('mermaid post-process 失败', e);
      }
    });
  }, [knowledgePoints]);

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
            {knowledgePoints.map((kp) => {
              const isHtml = looksLikeHTML(kp.content);
              return (
                <li key={kp._id} style={{ border: '1px solid #ddd', margin: 10, padding: 12 }}>
                  <h2>{kp.title}</h2>

                  <div style={{ background: '#fafafa', padding: 12, borderRadius: 6 }}>
                    {isHtml ? (
                      // HTML 路径：消毒后直接插入，然后在 useEffect 中 post-process (KaTeX auto-render + mermaid)
                      <div
                        ref={(el) => { htmlContainersRef.current[kp._id] = el; }}
                        className="html-content"
                        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(kp.content, { ADD_ATTR: ['target'] }) }}
                      />
                    ) : (
                      // Markdown 路径：react-markdown + remarkMath + rehype-katex
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeKatex /* , rehypeSanitize 如果使用需扩展 schema */]}
                        components={{
                          code({ inline, className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || '');
                            const lang = match?.[1] || '';
                            const codeText = String(children).replace(/\n$/, '');
                            if (!inline && lang === 'mermaid') {
                              return <MermaidComponent code={codeText} />;
                            }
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
                    )}
                  </div>

                  <div style={{ marginTop: 8 }}>
                    <Link to={`/quiz/${kp._id}`}>
                      <button>开始测评</button>
                    </Link>
                    <Link to={`/feynman/${kp._id}`} style={{ marginLeft: 8 }}>
                      <button>复述知识点</button>
                    </Link>
                    <Link to={`/kp/edit/${kp._id}`} style={{ marginLeft: 8 }}>
                      <button>编辑</button>
                    </Link>
                    <button onClick={() => handleDelete(kp._id)} style={{ marginLeft: 8, background: 'red' }}>
                      删除
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;