import { useState, useEffect } from 'react';
        import apiClient from '../api/axios';
        import { Link } from 'react-router-dom';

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
            }, []); // 第二个参数是依赖数组，空数组[]表示这个effect只在组件首次挂载时运行一次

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
                                        {/* 我们将在这里渲染内容 */}
                                        <p>状态: {kp.status}</p>
                                        <Link to={`/kp/edit/${kp._id}`}>
                                            <button>编辑</button>
                                        </Link>
                                        <button onClick={() => handleDelete(kp._id)} style={{ marginLeft: '10px', background: 'red' }}>删除</button>
                                   </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            );
        }
        export default DashboardPage;