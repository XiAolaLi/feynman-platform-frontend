 import { useState, useEffect } from 'react';
        import { useParams, useNavigate } from 'react-router-dom';
        import apiClient from '../api/axios';
        import ReactQuill from 'react-quill'; // 引入ReactQuill
        import 'react-quill/dist/quill.snow.css'; // 引入默认的雪花主题样式

        function KnowledgePointFormPage() {
            const [title, setTitle] = useState('');
            const [content, setContent] = useState(''); // content现在将存储HTML
            const { id } = useParams();
            const navigate = useNavigate();
            const isEditing = Boolean(id);

            // 使用 useEffect 来加载知识点数据（仅在编辑模式下）
            useEffect(() => {
            const fetchKnowledgePoint = async () => {
                  if (isEditing) {
                      try {
                      const response = await apiClient.get(`/knowledge-points/${id}`);
                      setTitle(response.data.title);
                      setContent(response.data.content);
                          } catch (error) {
                              console.error('加载知识点失败', error);
                            }
                     }
           };
              fetchKnowledgePoint();
               }, [id, isEditing]); // 添加依赖项

            const handleSubmit = async (e) => {
                e.preventDefault();
                // 注意：content现在是HTML，后端需要能处理HTML
                const kpData = { title, content };
                try {
                    if (isEditing) {
                        await apiClient.put(`/knowledge-points/${id}`, kpData);
                    } else {
                        await apiClient.post('/knowledge-points', kpData);
                    }
                    navigate('/');
                } catch (error) {
                    console.error('保存知识点失败', error);
                }
            };

            return (
                <div>
                    <h1>{isEditing ? '编辑知识点' : '新建知识点'}</h1>
                    <form onSubmit={handleSubmit}>
                        <div>
                            <label>标题:</label>
                            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%', padding: '8px' }} />
                        </div>
                        <div style={{ marginTop: '1rem', marginBottom: '1rem' }}>
                            <label>内容:</label>
                            {/* 将 textarea 替换为 ReactQuill */}
                            <ReactQuill theme="snow" value={content} onChange={setContent} style={{ height: '300px' }} />
                        </div>
                        <button type="submit" style={{ marginTop: '4rem' }}>{isEditing ? '更新' : '创建'}</button>
                    </form>
                </div>
            );
        }
        export default KnowledgePointFormPage;