// src/pages/GraphPage.jsx
        import { useEffect, useState } from 'react';
        import apiClient from '../api/axios';
        import ReactECharts from 'echarts-for-react';
        import { useNavigate } from 'react-router-dom';

        function GraphPage() {
            const [option, setOption] = useState({});
            const [loading, setLoading] = useState(true);
            const navigate = useNavigate();

            useEffect(() => {
                const fetchData = async () => {
                    try {
                        const response = await apiClient.get('/graph/knowledge-map');
                        const graphData = response.data;

                        const chartOption = {
                            tooltip: {},
                            series: [
                                {
                                    type: 'graph',
                                    layout: 'force',
                                    data: graphData.nodes,
                                    links: graphData.links,
                                    roam: true, // 开启鼠标缩放和平移漫游
                                    label: {
                                        show: true,
                                        position: 'right',
                                        formatter: '{b}' // {b} 表示节点名称
                                    },
                                    force: {
                                        repulsion: 100, // 节点之间的斥力因子
                                        edgeLength: 50
                                    },
                                    emphasis: {
                                        focus: 'adjacency',
                                        lineStyle: {
                                            width: 10
                                        }
                                    }
                                }
                            ]
                        };
                        setOption(chartOption);
                        setLoading(false);
                    } catch (error) {
                        console.error('获取图谱数据失败', error);
                        setLoading(false);
                    }
                };
                fetchData();
            }, []);

            const onChartClick = (params) => {
                if (params.componentType === 'series' && params.dataType === 'node') {
                    const nodeId = params.data.id;
                    navigate(`/kp/edit/${nodeId}`);
                }
            };

            if (loading) {
                return <p>正在生成知识图谱...</p>;
            }

            return (
                <div>
                    <h1>知识图谱</h1>
                    <p>展示知识点之间的引用关系。点击节点可进行编辑。</p>
                    <ReactECharts
                        option={option}
                        style={{ height: '600px', width: '100%' }}
                        onEvents={{ 'click': onChartClick }}
                    />
                </div>
            );
        }

        export default GraphPage;