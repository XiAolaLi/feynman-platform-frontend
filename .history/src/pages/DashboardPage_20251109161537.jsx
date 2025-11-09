import { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import mermaid from 'mermaid';
import 'katex/dist/katex.min.css'; // 引入 KaTeX 的 CSS 样式

function DashboardPage() {
  const [knowledgePoints, setKnowledgePoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
// 加载知识点列表
  useEffect(() => {
    const fetchKnowledgePoints = async () => {
      try {
        setLoading(true);
        const response = await apiClient.get('/knowledge-points');
        setKnowledgePoints(response.data);
        setError(''); // 清空错误状态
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
            mermaid.initialize({ startOnLoad: true, theme: 'default' });
            mermaid.contentLoaded();
        }, [knowledgePoints]);

// 关键：完善删除逻辑 + 提示
 const handleDelete = async (id) => {
    // 简单校验ID格式（24位十六进制字符）
    const idRegex = /^[0-9a-fA-F]{24}$/;
    if (!idRegex.test(id)) {
        alert('无效的知识点ID');
        return;
    }
    
    if (window.confirm('你确定要删除这个知识点吗？')) {
        try {
            console.log('发送删除请求，ID:', id);
            await apiClient.delete(`/knowledge-points/${id}`);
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
                errorMessage += '服务器内部错误，请检查控制台';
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
                {/* 渲染 Markdown + 公式 */}
                <div
                  className="markdown-content"
                  style={{ background: '#f9f9f9', padding: '10px', borderRadius: '5px' }}
                >
                  {/* 使用 ReactMarkdown 渲染内容，支持数学公式 */}
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                   rehypePlugins={[rehypeKatex]}
                   style={{ lineHeight: 1.8 }}
                   components={{
                code({node, inline, className, children, ...props}) {
                    const match = /language-(\w+)/.exec(className || '')
                    if (match && match[1] === 'mermaid') {
                        // 使用useEffect确保只在客户端渲染
                        const [svg, setSvg] = useState(null);
                        useEffect(() => {
                           mermaid.render(`mermaid-${node.position.start.line}`, String(children).replace(/\n$/, ''), (svgCode) => setSvg(svgCode));
                        }, [children, node.position.start.line]);

                        return <div dangerouslySetInnerHTML={{ __html: svg }} />;
                    }
                    // 否则，渲染为普通代码块
                    return <code className={className} {...props}>{children}</code>
                }
            }}
                   >
                 {kp.content}
                    </ReactMarkdown>
                </div>
                <Link to={`/kp/edit/${kp._id}`}>
                  <button>编辑</button>
                </Link>
                {/* 删除按钮 */}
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