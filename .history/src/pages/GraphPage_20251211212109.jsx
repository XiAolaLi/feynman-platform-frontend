// src/pages/GraphPage.jsx
import { useEffect, useState, useRef } from 'react';
import apiClient from '../api/axios';
import ReactECharts from 'echarts-for-react';
import { useNavigate } from 'react-router-dom';

function GraphPage() {
    const [option, setOption] = useState({});
    const [loading, setLoading] = useState(true);
    const [graphStats, setGraphStats] = useState({ nodes: 0, edges: 0 });
    const [filteredNodes, setFilteredNodes] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const navigate = useNavigate();
    const chartRef = useRef(null);
    
    // 新增：追踪拖拽状态
    const [isDragging, setIsDragging] = useState(false);
    const [draggingNodeId, setDraggingNodeId] = useState(null);
    const [originalNodes, setOriginalNodes] = useState([]);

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
                setOriginalNodes(data.nodes);

                const chartOption = {
                    backgroundColor: '#f8f9fa',
                    tooltip: {
                        trigger: 'item',
                        formatter: function(params) {
                            if (params.dataType === 'node') {
                                return `
                                    <div style="padding: 10px">
                                        <strong>${params.data.name}</strong><br/>
                                        内容预览: ${params.data.value}<br/>
                                        关联数: ${params.data.relations || 0}<br/>
                                        大小: ${Math.round(params.data.symbolSize)}
                                    </div>
                                `;
                            } else if (params.dataType === 'edge') {
                                return `
                                    <div style="padding: 10px">
                                        <strong>知识关联</strong><br/>
                                        来源: ${params.data.source}<br/>
                                        目标: ${params.data.target}<br/>
                                        类型: 引用关系
                                    </div>
                                `;
                            }
                        }
                    },
                    series: [
                        {
                            type: 'graph',
                            layout: 'force',
                            data: data.nodes,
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
                                    return colors[params.dataIndex % colors.length];
                                },
                                borderColor: '#fff',
                                borderWidth: 2,
                                shadowColor: 'rgba(0, 0, 0, 0.1)',
                                shadowBlur: 10
                            },
                            lineStyle: {
                                color: '#c1c1c1',
                                width: 2,
                                curveness: 0.2,
                                opacity: 0.8
                            },
                            emphasis: {
                                focus: 'adjacency',
                                lineStyle: {
                                    width: 4,
                                    color: '#ff6b6b'
                                },
                                itemStyle: {
                                    shadowColor: 'rgba(0, 0, 0, 0.3)',
                                    shadowBlur: 15
                                }
                            },
                            label: {
                                show: true,
                                position: 'right',
                                formatter: '{b}',
                                fontSize: 12,
                                color: '#333'
                            },
                            force: {
                                repulsion: 150,
                                edgeLength: 100,
                                gravity: 0.1,
                                friction: 0.6
                            },
                            animation: true, // 启用动画
                            animationDuration: 1000,
                            animationEasing: 'cubicOut'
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

    // 搜索过滤函数
    useEffect(() => {
        if (searchTerm.trim() === '') {
            setFilteredNodes(graphData.nodes);
        } else {
            const filtered = graphData.nodes.filter(node => 
                node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                node.value.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredNodes(filtered);
        }
    }, [searchTerm, graphData]);

    // 处理节点拖拽开始
    const handleDragStart = (params) => {
        if (params.componentType === 'series' && params.dataType === 'node') {
            const nodeId = params.data.id;
            setDraggingNodeId(nodeId);
            setIsDragging(true);
            
            // 获取图表实例
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                const currentOption = chartInstance.getOption();
                
                // 找到与拖拽节点相关的所有节点ID
                const connectedNodeIds = new Set();
                connectedNodeIds.add(nodeId); // 包括被拖拽节点本身
                
                graphData.links.forEach(link => {
                    if (link.source === nodeId) {
                        connectedNodeIds.add(link.target);
                    } else if (link.target === nodeId) {
                        connectedNodeIds.add(link.source);
                    }
                });
                
                // 更新节点数据：将关联节点的fixed设为true，让它们保持位置
                const updatedNodes = currentOption.series[0].data.map(node => {
                    const isConnected = connectedNodeIds.has(node.id);
                    
                    // 如果是被拖拽节点本身，不固定
                    // 如果是关联节点，固定位置
                    return {
                        ...node,
                        fixed: node.id === nodeId ? false : isConnected,
                        // 保存原始坐标，用于固定位置
                        x: isConnected && node.id !== nodeId ? (node.x || node.initialX) : node.x,
                        y: isConnected && node.id !== nodeId ? (node.y || node.initialY) : node.y,
                        // 设置节点类别用于样式区分
                        category: node.id === nodeId ? 'dragging' : (isConnected ? 'connected' : 'normal')
                    };
                });
                
                // 更新图表，使用更极端的力导向参数让关联节点更难移动
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes,
                        lineStyle: {
                            ...currentOption.series[0].lineStyle,
                            color: (params) => {
                                const sourceId = params.data.source;
                                const targetId = params.data.target;
                                if (sourceId === nodeId || targetId === nodeId) {
                                    return '#ff6b6b'; // 高亮相关连接线
                                }
                                return '#c1c1c1';
                            },
                            width: (params) => {
                                const sourceId = params.data.source;
                                const targetId = params.data.target;
                                if (sourceId === nodeId || targetId === nodeId) {
                                    return 3; // 加粗相关连接线
                                }
                                return 2;
                            }
                        },
                        force: {
                            repulsion: 500, // 大幅增加排斥力
                            edgeLength: 150, // 增加连线长度
                            gravity: 0.05, // 减小重力
                            friction: 0.8 // 增加摩擦
                        },
                        animation: false // 拖拽期间禁用动画，避免跳变
                    }]
                }, true);
            }
        }
    };

    // 处理节点拖拽结束
    const handleDragEnd = () => {
        if (draggingNodeId) {
            setIsDragging(false);
            
            // 获取图表实例
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                const currentOption = chartInstance.getOption();
                
                // 移除所有节点的固定状态，恢复原始数据
                const updatedNodes = currentOption.series[0].data.map(node => ({
                    ...node,
                    fixed: false,
                    category: undefined
                }));
                
                // 恢复原始配置
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes,
                        lineStyle: {
                            color: '#c1c1c1',
                            width: 2,
                            curveness: 0.2,
                            opacity: 0.8
                        },
                        force: {
                            repulsion: 150,
                            edgeLength: 100,
                            gravity: 0.1,
                            friction: 0.6
                        },
                        animation: true // 恢复动画
                    }]
                }, true);
                
                // 强制图表重新布局
                chartInstance.dispatchAction({
                    type: 'forceLayout',
                    animation: {
                        duration: 1000,
                        easing: 'cubicOut'
                    }
                });
            }
            
            setDraggingNodeId(null);
        }
    };

    const onChartClick = (params) => {
        if (params.componentType === 'series' && params.dataType === 'node') {
            const nodeId = params.data.id;
            navigate(`/kp/edit/${nodeId}`);
        }
    };

    const onChartEvents = {
        'click': onChartClick,
        'mouseover': function(params) {
            console.log('鼠标悬停:', params);
        },
        'dragstart': handleDragStart,
        'dragend': handleDragEnd,
    };

    // 计算节点度数函数
    const calculateNodeDegrees = (nodes, links) => {
        const nodeMap = new Map();
        nodes.forEach(node => {
            nodeMap.set(node.id, { ...node, degree: 0 });
        });

        links.forEach(link => {
            const sourceNode = nodeMap.get(link.source);
            const targetNode = nodeMap.get(link.target);
            if (sourceNode) sourceNode.degree = (sourceNode.degree || 0) + 1;
            if (targetNode) targetNode.degree = (targetNode.degree || 0) + 1;
        });

        return Array.from(nodeMap.values());
    };

    // 导出图谱数据
    const exportGraphData = () => {
        const dataStr = JSON.stringify(graphData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        const exportFileDefaultName = `knowledge-graph-${new Date().toISOString().slice(0,10)}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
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

    const nodesWithDegrees = calculateNodeDegrees(graphData.nodes, graphData.links);
    const sortedNodes = [...nodesWithDegrees].sort((a, b) => (b.degree || 0) - (a.degree || 0));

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
                {/* ... (头部区域保持不变) ... */}
            </div>

            {/* 拖拽状态提示 */}
            {isDragging && (
                <div style={{
                    position: 'fixed',
                    top: '20px',
                    right: '20px',
                    background: 'rgba(255, 107, 107, 0.9)',
                    color: 'white',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    zIndex: 1000,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                }}>
                    <div style={{ fontSize: '1.2rem' }}>✋</div>
                    <div>
                        <div style={{ fontWeight: 'bold' }}>智能拖拽模式</div>
                        <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                            关联节点已锁定位置，红色连线表示关系
                        </div>
                    </div>
                </div>
            )}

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

            {/* 节点列表和说明 */}
            <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '300px' }}>
                    <div style={{ 
                        background: '#f8f9fa', 
                        padding: '20px', 
                        borderRadius: '10px',
                        height: '100%'
                    }}>
                        <h3 style={{ 
                            marginTop: 0, 
                            color: '#495057',
                            borderBottom: '2px solid #007bff',
                            paddingBottom: '10px'
                        }}>
                            📊 重要知识点（按关联度排序）
                        </h3>
                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                            {sortedNodes.slice(0, 10).map((node, index) => (
                                <div 
                                    key={node.id}
                                    onClick={() => navigate(`/kp/edit/${node.id}`)}
                                    style={{
                                        padding: '12px 15px',
                                        marginBottom: '8px',
                                        background: 'white',
                                        border: '1px solid #e9ecef',
                                        borderRadius: '6px',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#f0f8ff';
                                        e.currentTarget.style.borderColor = '#007bff';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = 'white';
                                        e.currentTarget.style.borderColor = '#e9ecef';
                                    }}
                                >
                                    <div>
                                        <div style={{ fontWeight: 'bold', color: '#333' }}>
                                            {index + 1}. {node.name}
                                        </div>
                                        <div style={{ 
                                            fontSize: '0.9rem', 
                                            color: '#6c757d',
                                            marginTop: '4px'
                                        }}>
                                            {node.value?.substring(0, 60)}...
                                        </div>
                                    </div>
                                    <div style={{
                                        background: '#007bff',
                                        color: 'white',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        fontSize: '0.8rem',
                                        fontWeight: 'bold'
                                    }}>
                                        {node.degree} 关联
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div style={{ flex: 1, minWidth: '300px' }}>
                    <div style={{ 
                        background: '#f8f9fa', 
                        padding: '20px', 
                        borderRadius: '10px',
                        height: '100%'
                    }}>
                        <h3 style={{ 
                            marginTop: 0, 
                            color: '#495057',
                            borderBottom: '2px solid #28a745',
                            paddingBottom: '10px'
                        }}>
                            📝 智能拖拽说明
                        </h3>
                        <ul style={{ 
                            listStyleType: 'none', 
                            padding: 0,
                            margin: 0
                        }}>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🎯 精确调整：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    拖拽一个知识点时，与它相关的其他知识点会保持位置固定。
                                    这样您可以精确地调整单个知识点的位置，而不会打乱整个知识网络。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🔗 关系可视化：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    拖拽期间，与当前知识点相关的连接线会变成红色并加粗，
                                    清晰地展示出当前知识点与其他知识点之间的关系。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0' }}>
                                <strong>🔄 智能恢复：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    释放鼠标后，所有知识点会重新进行力导向布局，
                                    自动优化位置，保持网络的美观和可读性。
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* 调试信息 */}
            <details style={{ marginTop: '30px' }}>
                <summary style={{ 
                    cursor: 'pointer', 
                    color: '#6c757d',
                    fontSize: '0.9rem'
                }}>
                    🔧 调试信息
                </summary>
                <div style={{ 
                    background: '#f8f9fa', 
                    padding: '15px', 
                    borderRadius: '8px',
                    marginTop: '10px',
                    fontSize: '0.85rem'
                }}>
                    {/* ... (调试信息保持不变) ... */}
                </div>
            </details>
        </div>
    );
}

export default GraphPage;