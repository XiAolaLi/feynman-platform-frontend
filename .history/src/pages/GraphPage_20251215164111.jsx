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
    const [layoutMode, setLayoutMode] = useState('force');
    
    // 新增：追踪拖拽状态和临时数据
    const [isDragging, setIsDragging] = useState(false);
    const [draggingNodeId, setDraggingNodeId] = useState(null);
    const [originalLinks, setOriginalLinks] = useState([]);
    const [tempLinks, setTempLinks] = useState([]);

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
                setOriginalLinks(data.links);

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
                            animation: true,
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
                
                // 找出与拖拽节点相关的所有连接
                const connectedLinks = originalLinks.filter(link => 
                    link.source === nodeId || link.target === nodeId
                );
                
                // 找出与拖拽节点无关的连接（临时保留的）
                const unrelatedLinks = originalLinks.filter(link => 
                    link.source !== nodeId && link.target !== nodeId
                );
                
                setTempLinks(unrelatedLinks);
                
                // 获取所有关联的节点ID（不包括被拖拽的节点）
                const connectedNodeIds = new Set();
                originalLinks.forEach(link => {
                    if (link.source === nodeId) {
                        connectedNodeIds.add(link.target);
                    } else if (link.target === nodeId) {
                        connectedNodeIds.add(link.source);
                    }
                });
                
                // 标记关联节点为半透明
                const updatedNodes = currentOption.series[0].data.map(node => {
                    const isConnected = connectedNodeIds.has(node.id);
                    
                    return {
                        ...node,
                        // 关联节点变为半透明
                        itemStyle: {
                            ...node.itemStyle,
                            opacity: isConnected ? 0.5 : 1
                        },
                        label: {
                            ...node.label,
                            opacity: isConnected ? 0.5 : 1
                        }
                    };
                });
                
                // 更新图表：移除与拖拽节点相关的连接线
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes,
                        links: unrelatedLinks, // 只显示不相关的连接线
                        lineStyle: {
                            ...currentOption.series[0].lineStyle,
                            opacity: 0.5 // 降低剩余连接线的透明度
                        },
                        force: {
                            repulsion: 300, // 增加排斥力
                            edgeLength: 150,
                            gravity: 0.05,
                            friction: 0.7
                        },
                        animation: false // 拖拽期间禁用动画
                    }]
                }, true);
                
                console.log('拖拽开始，断开的连接:', connectedLinks);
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
                
                // 恢复所有节点的正常样式
                const updatedNodes = currentOption.series[0].data.map(node => ({
                    ...node,
                    itemStyle: {
                        ...node.itemStyle,
                        opacity: 1
                    },
                    label: {
                        ...node.label,
                        opacity: 1
                    }
                }));
                
                // 恢复所有连接线
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes,
                        links: originalLinks, // 恢复所有连接线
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
                
                // 强制重新布局
                setTimeout(() => {
                    chartInstance.dispatchAction({
                        type: 'forceLayout',
                        animation: {
                            duration: 800,
                            easing: 'cubicOut'
                        }
                    });
                }, 100);
            }
            
            setDraggingNodeId(null);
            setTempLinks([]);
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
                            可视化展示知识点之间的引用关系。拖拽节点时，关联的连接线会暂时断开。
                        </p>
                    </div>
                    
                    <div style={{ 
                        background: '#f8f9fa', 
                        padding: '15px', 
                        borderRadius: '10px',
                        minWidth: '200px'
                    }}>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#007bff' }}>
                                {graphStats.nodes}
                            </div>
                            <div style={{ color: '#6c757d', fontSize: '0.9rem' }}>知识点</div>
                        </div>
                        <div style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between',
                            marginTop: '10px'
                        }}>
                            <div style={{ textAlign: 'center', flex: 1 }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#28a745' }}>
                                    {graphStats.edges}
                                </div>
                                <div style={{ color: '#6c757d', fontSize: '0.8rem' }}>关联</div>
                            </div>
                            <div style={{ 
                                width: '1px', 
                                background: '#dee2e6',
                                margin: '0 10px'
                            }}></div>
                            <div style={{ textAlign: 'center', flex: 1 }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ff6b6b' }}>
                                    {Math.round(graphStats.edges / Math.max(graphStats.nodes, 1) * 100) / 100}
                                </div>
                                <div style={{ color: '#6c757d', fontSize: '0.8rem' }}>平均关联度</div>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* 搜索和操作栏 */}
                <div style={{ 
                    display: 'flex', 
                    gap: '15px', 
                    marginTop: '20px',
                    flexWrap: 'wrap'
                }}>
                    <div style={{ flex: 1, minWidth: '300px' }}>
                        <input
                            type="text"
                            placeholder="搜索知识点..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '12px 15px',
                                border: '2px solid #dee2e6',
                                borderRadius: '8px',
                                fontSize: '16px',
                                outline: 'none',
                                transition: 'border-color 0.3s'
                            }}
                        />
                    </div>
                    <button
                        onClick={exportGraphData}
                        style={{
                            padding: '12px 20px',
                            background: '#17a2b8',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontWeight: 'bold'
                        }}
                    >
                        📥 导出数据
                    </button>
                    <button
                        onClick={() => window.location.reload()}
                        style={{
                            padding: '12px 20px',
                            background: '#6c757d',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}
                    >
                        🔄 刷新图谱
                    </button>
                </div>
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
                    <div style={{ fontSize: '1.2rem' }}>🔗</div>
                    <div>
                        <div style={{ fontWeight: 'bold' }}>连接线暂时断开</div>
                        <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                            拖拽期间关联连接线已断开，释放后重新连接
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
                            📝 拖拽交互说明
                        </h3>
                        <ul style={{ 
                            listStyleType: 'none', 
                            padding: 0,
                            margin: 0
                        }}>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🔗 连接线暂时断开：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    拖拽节点时，与该节点相关的连接线会暂时"断开"，
                                    关联节点变为半透明。这样可以清楚地看到只拖动了这一个节点。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🎯 精准定位：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    拖拽结束后，连接线会根据新位置重新"连接"，
                                    并且整个知识网络会重新进行力导向布局，保持美观。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0' }}>
                                <strong>💡 设计意义：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    这种设计让您可以精确调整单个知识点的位置，
                                    而不受连接线的"拉扯"影响，体验更自然直观。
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
                    <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                        <div>
                            <strong>图谱结构:</strong>
                            <pre style={{ 
                                background: '#e9ecef', 
                                padding: '10px', 
                                borderRadius: '5px',
                                maxHeight: '200px',
                                overflow: 'auto',
                                marginTop: '5px'
                            }}>
                                {JSON.stringify({
                                    nodes: graphData.nodes.map(n => ({ name: n.name, id: n.id.substring(0, 8) })),
                                    links: graphData.links.map(l => ({ 
                                        source: l.source.substring(0, 8), 
                                        target: l.target.substring(0, 8) 
                                    }))
                                }, null, 2)}
                            </pre>
                        </div>
                        <div>
                            <strong>数据统计:</strong>
                            <ul style={{ marginTop: '5px', paddingLeft: '20px' }}>
                                <li>节点总数: {graphStats.nodes}</li>
                                <li>边总数: {graphStats.edges}</li>
                                <li>当前显示边数: {tempLinks.length > 0 ? tempLinks.length : originalLinks.length}</li>
                                <li>拖拽状态: {isDragging ? `正在拖拽节点: ${draggingNodeId?.substring(0, 8)}...` : '空闲'}</li>
                                <li>连接线状态: {isDragging ? '关联连接线已断开' : '所有连接线正常'}</li>
                            </ul>
                            <button
                                onClick={() => {
                                    console.log('完整图谱数据:', graphData);
                                    alert('图谱数据已输出到控制台');
                                }}
                                style={{
                                    marginTop: '10px',
                                    padding: '8px 15px',
                                    background: '#6c757d',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '5px',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem'
                                }}
                            >
                                输出完整数据到控制台
                            </button>
                        </div>
                    </div>
                </div>
            </details>
        </div>
    );
}

export default GraphPage;