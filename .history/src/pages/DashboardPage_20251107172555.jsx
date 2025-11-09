import { useState, useEffect } from 'react';
import apiClient from '../api/axios';
import { Link } from 'react-router-dom';
import DOMPurify from 'dompurify'; // 引入 DOMPurify
import { MathJaxContext, MathJax } from 'react-mathjax'; // 引入 MathJax

function DashboardPage() {
  const [knowledgePoints, setKnowledgePoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchKnowledgePoints = async () => {
      try {
        setLoading(true);
        const response = await apiClient.get('/knowledge-points');
        setKnowledgePoints(response.data);
      } catch (err) {
        setError('获取知识点失败');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchKnowledgePoints();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm('你确定要删除这个知识点吗？')) {
      try {
        await apiClient.delete(`/knowledge-points/${id}`);
        setKnowledgePoints(knowledgePoints.filter((kp) => kp._id !== id));
      } catch (error) {
        console.error('删除失败', error);
      }
    }
  };

  if (loading) return <p>加载中...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <MathJaxContext>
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
                  <MathJax dynamic>
                    <div
                      className="html-content"
                      style={{ background: '#f9f9f9', padding: '10px', borderRadius: '5px' }}
                      dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(kp.content), // 使用 DOMPurify 进行 HTML 消毒
                      }}
                    ></div>
                  </MathJax>
                  <Link to={`/kp/edit/${kp._id}`}>
                    <button>编辑</button>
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
    </MathJaxContext>
  );
}

export default DashboardPage;