// src/pages/GraphPage.jsx
import { useEffect, useState, useRef } from 'react';
import apiClient from '../api/axios';
import ReactECharts from 'echarts-for-react';
import { useNavigate } from 'react-router-dom';

function GraphPage() {
    const [option, setOption] = useState({});
    const [loading, setLoading] = useState(true);
    const [graphStats, setGraphStats] = useState({ nodes: 0, edges: 0 });
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const navigate = useNavigate();
    const chartRef = useRef(null);
    
    // 存储节点位置
    const nodePositions = useRef({});

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await apiClient.get('/graph/knowledge-map');
                const data = response.data;
                console.log('知识图谱数据:', data);
                
                setGraphData(data);
                setGraphStats({
                    nodes: data.nodes.length,
                    edges: data.links.length
                });

                // 初始化节点位置（圆形布局）
                const initialPositions = {};
                const radius = 200;
                const centerX = 0;
                const centerY = 0;
                
                data.nodes.forEach((node, index) => {
                    const angle = (index * 2 * Math.PI) / data.nodes.length;
                    const x = centerX + radius * Math.cos(angle);
                    const y = centerY + radius * Math.sin(angle);
                    initialPositions[node.id] = { x, y };
                });
                
                nodePositions.current = initialPositions;

                // 为每个节点添加初始位置
                const nodesWithPositions = data.nodes.map((node, index) => {
                    const pos = initialPositions[node.id] || { x: 0, y: 0 };
                    return {
                        ...node,
                        x: pos.x,
                        y: pos.y,
                        fixed: true, // 初始时固定位置
                        category: index % 9 // 用于颜色分组
                    };
                });

                const chartOption = {
                    backgroundColor: '#f8f9fa',
                    tooltip: {
                        trigger: 'item',
                        formatter: function(params) {
                            if (params.dataType === 'node') {
                                return `
                                    <div style="padding: 10px">
                                        <strong>${params.data.name}</strong><br/>
                                        内容预览: ${params.data.value || '无'}<br/>
                                        大小: ${Math.round(params.data.symbolSize)}
                                    </div>
                                `;
                            } else if (params.dataType === 'edge') {
                                return `
                                    <div style="padding: 10px">
                                        <strong>知识关联</strong><br/>
                                        类型: 引用关系
                                    </div>
                                `;
                            }
                        }
                    },
                    series: [
                        {
                            type: 'graph',
                            layout: 'none', // 关键修改：不使用力导向布局
                            data: nodesWithPositions,
                            links: data.links,
                            roam: true,
                            draggable: true,
                            focusNodeAdjacency: true,
                            symbolSize: function(val) {
                                return val.symbolSize || 30;
                            },
                            itemStyle: {
                                color: function(params) {
                                    const colors = [
                                        '#5470c6', '#91cc75', '#fac858', '#ee6666',
                                        '#73c0de', '#3ba272', '#fc8452', '#9a60b4',
                                        '#ea7ccc'
                                    ];
                                    return colors[params.data.category % colors.length];
                                },
                                borderColor: '#fff',
                                borderWidth: 2,
                                shadowColor: 'rgba(0, 0, 0, 0.1)',
                                shadowBlur: 10
                            },
                            lineStyle: {
                                color: '#c1c1c1',
                                width: 2,
                                curveness: 0,
                                opacity: 0.8
                            },
                            emphasis: {
                                focus: 'adjacency',
                                lineStyle: {
                                    width: 4,
                                    color: '#ff6b6b'
                                }
                            },
                            label: {
                                show: true,
                                position: 'right',
                                formatter: '{b}',
                                fontSize: 12,
                                color: '#333'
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

    // 处理节点拖动
    const onChartEvents = {
        'click': (params) => {
            if (params.componentType === 'series' && params.dataType === 'node') {
                const nodeId = params.data.id;
                navigate(`/kp/edit/${nodeId}`);
            }
        },
        // 当节点被拖动后，将其标记为固定位置
        'mouseup': () => {
            if (chartRef.current) {
                const echartsInstance = chartRef.current.getEchartsInstance();
                const option = echartsInstance.getOption();
                const series = option.series[0];
                
                // 更新所有节点的位置和固定状态
                const updatedData = series.data.map(node => ({
                    ...node,
                    fixed: true // 拖动后固定位置
                }));
                
                echartsInstance.setOption({
                    series: [{
                        ...series,
                        data: updatedData
                    }]
                }, false); // false 表示不合并选项，强制更新
            }
        }
    };

    // 重新布局按钮
    const handleRelayout = () => {
        // 重置所有节点位置到圆形布局
        const radius = 200;
        const centerX = 0;
        const centerY = 0;
        
        const resetPositions = {};
        graphData.nodes.forEach((node, index) => {
            const angle = (index * 2 * Math.PI) / graphData.nodes.length;
            const x = centerX + radius * Math.cos(angle);
            const y = centerY + radius * Math.sin(angle);
            resetPositions[node.id] = { x, y };
        });
        
        nodePositions.current = resetPositions;
        
        const nodesWithPositions = graphData.nodes.map((node, index) => {
            const pos = resetPositions[node.id] || { x: 0, y: 0 };
            return {
                ...node,
                x: pos.x,
                y: pos.y,
                fixed: false, // 重置后不固定，可以拖动
                category: index % 9
            };
        });

        if (chartRef.current) {
            const echartsInstance = chartRef.current.getEchartsInstance();
            echartsInstance.setOption({
                series: [{
                    data: nodesWithPositions
                }]
            });
        }
    };

    if (loading) {
        return (
            <div style={{ 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center', 
                justifyContent: 'center',
                height: '80vh',
                background: '#f8f9fa'
            }}>
                <div style={{ fontSize: '3rem', marginBottom: '20px' }}>🧠</div>
                <h3 style={{ color: '#495057', marginBottom: '10px' }}>正在生成知识图谱...</h3>
                <p style={{ color: '#868e96' }}>请稍候，正在分析知识点之间的关联</p>
            </div>
        );
    }

    return (
        <div style={{ 
            padding: '20px', 
            maxWidth: '1400px', 
            margin: '0 auto',
            background: 'white',
            minHeight: '100vh'
        }}>
            {/* 头部区域 */}
            <div style={{ 
                marginBottom: '30px',
                paddingBottom: '20px',
                borderBottom: '2px solid #e9ecef'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1 style={{ 
                            margin: '0 0 10px 0', 
                            color: '#333',
                            fontSize: '2.5rem',
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
                        }}>
                            知识图谱
                        </h1>
                        <p style={{ 
                            margin: '0 0 15px 0', 
                            color: '#666',
                            fontSize: '1.1rem',
                            maxWidth: '800px'
                        }}>
                            可视化展示知识点之间的引用关系。点击节点可进行编辑。
                        </p>
                    </div>
                </div>
                
                {/* 操作栏 */}
                <div style={{ 
                    display: 'flex', 
                    gap: '15px', 
                    marginTop: '20px',
                    flexWrap: 'wrap'
                }}>
                    <button
                        onClick={handleRelayout}
                        style={{
                            padding: '12px 20px',
                            background: '#17a2b8',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}
                    >
                        🌀 重新排列节点
                    </button>
                    <div style={{ 
                        padding: '10px 15px',
                        background: '#f8f9fa',
                        borderRadius: '8px',
                        color: '#666',
                        fontSize: '0.9rem'
                    }}>
                        💡 提示：拖动节点不会影响其他节点位置
                    </div>
                </div>
            </div>

            {/* 主图表区域 */}
            <div style={{ 
                border: '2px solid #e9ecef',
                borderRadius: '12px',
                overflow: 'hidden',
                background: 'white',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                marginBottom: '30px'
            }}>
                <ReactECharts
                    ref={chartRef}
                    option={option}
                    style={{ 
                        height: '600px', 
                        width: '100%'
                    }}
                    onEvents={onChartEvents}
                    opts={{ renderer: 'canvas' }}
                />
            </div>

            {/* 说明区域 */}
            <div style={{ 
                background: '#f8f9fa', 
                padding: '20px', 
                borderRadius: '10px'
            }}>
                <h3 style={{ 
                    marginTop: 0, 
                    color: '#495057',
                    borderBottom: '2px solid #28a745',
                    paddingBottom: '10px'
                }}>
                    📝 操作说明
                </h3>
                <ul style={{ 
                    listStyleType: 'none', 
                    padding: 0,
                    margin: 0
                }}>
                    <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                        <strong>🎯 节点拖动:</strong>
                        <div style={{ color: '#666', marginTop: '5px' }}>
                            每个节点都可以独立拖动，拖动一个节点不会影响其他节点的位置。
                            拖动后节点位置会自动固定。
                        </div>
                    </li>
                    <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                        <strong>🔄 重新排列:</strong>
                        <div style={{ color: '#666', marginTop: '5px' }}>
                            点击"重新排列节点"按钮可以将所有节点重置为圆形布局。
                        </div>
                    </li>
                    <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                        <strong>🔍 交互查看:</strong>
                        <div style={{ color: '#666', marginTop: '5px' }}>
                            悬停在节点上可以高亮关联的节点和边，点击节点可以跳转到编辑页面。
                        </div>
                    </li>
                    <li style={{ padding: '10px 0' }}>
                        <strong>🎨 画布操作:</strong>
                        <div style={{ color: '#666', marginTop: '5px' }}>
                            按住鼠标左键拖动可以平移画布，滚动鼠标滚轮可以缩放视图。
                        </div>
                    </li>
                </ul>
            </div>
        </div>
    );
}

export default GraphPage;