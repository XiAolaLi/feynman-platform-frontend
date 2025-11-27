import { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize from 'rehype-sanitize';
import mermaid from 'mermaid';
import 'katex/dist/katex.min.css'; // 引入 KaTeX 的 CSS 样式


// 创建独立的 Mermaid 组件
// 修改 MermaidComponent 组件，添加调试
function MermaidComponent({ code }) {
  const [svg, setSvg] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    console.log('MermaidComponent 接收到代码:', code);
    
    const renderMermaid = async () => {
      try {
        // 检查 mermaid 是否已初始化
        if (typeof mermaid === 'undefined') {
          setError('Mermaid 未正确加载');
          return;
        }

        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        console.log('开始渲染 mermaid, ID:', id);
        
        const { svg } = await mermaid.render(id, code);
        console.log('Mermaid 渲染成功');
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

// 关键：完善删除逻辑 + 提示
 // DashboardPage.jsx 中的 handleDelete 函数
const handleDelete = async (id) => {
    // 更严格的ID验证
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
    // 就是在这里添加调试 ↓
    code({ className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      const codeContent = String(children).replace(/\n$/, '');
      
      // 添加调试信息 - 就是这几行
      console.log('代码块信息:', {
        className,
        match,
        codeContent: codeContent.substring(0, 50) + '...'
      });
      
      if (match && match[1] === 'mermaid') {
        return <MermaidComponent code={codeContent} />;
      }
      
      // 否则，渲染为普通代码块
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }
  }}
                   >
                 {kp.content}
                    </ReactMarkdown>
                </div>
                <Link to={`/kp/edit/${kp._id}`}>
                  <button>编辑</button>
                </Link>

                <Link to={`/feynman/${kp._id}`}>
                  开始复述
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

// 在 ReactMarkdown 组件中使用：
<ReactMarkdown
  remarkPlugins={[remarkGfm, remarkMath]}
  rehypePlugins={[rehypeKatex, rehypeSanitize]}
  components={{
    code({ className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      const codeContent = String(children).replace(/\n$/, '');
      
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
  {kp.content}
</ReactMarkdown>

export default DashboardPage;