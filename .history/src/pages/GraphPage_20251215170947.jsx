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
    
    // 新增：追踪拖拽状态和临时数据
    const [isDragging, setIsDragging] = useState(false);
    const [draggingNodeId, setDraggingNodeId] = useState(null);
    const [originalLinks, setOriginalLinks] = useState([]);
    const [tempLinks, setTempLinks] = useState([]);
    const [nodePositions, setNodePositions] = useState(new Map());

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

                // 为每个节点生成初始位置
                const positions = new Map();
                data.nodes.forEach(node => {
                    positions.set(node.id, {
                        x: Math.random() * 700 + 100,
                        y: Math.random() * 500 + 100
                    });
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
                                        内容预览: ${params.data.value}<br/>
                                        关联数: ${params.data.degree || 0}<br/>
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
                            data: data.nodes.map(node => ({
                                ...node,
                                x: positions.get(node.id)?.x,
                                y: positions.get(node.id)?.y,
                                fixed: false,
                                draggable: true
                            })),
                            links: data.links,
                            roam: true,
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
                setNodePositions(positions);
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

    // 处理节点拖拽开始 - 混合模式
    // const handleDragStart = (params) => {
    //     if (params.componentType === 'series' && params.dataType === 'node') {
    //         const nodeId = params.data.id;
    //         setDraggingNodeId(nodeId);
    //         setIsDragging(true);
            
    //         if (chartRef.current) {
    //             const chartInstance = chartRef.current.getEchartsInstance();
    //             const currentOption = chartInstance.getOption();
                
    //             // 保存所有节点的当前位置
    //             const positions = new Map();
    //             currentOption.series[0].data.forEach(node => {
    //                 if (node.x && node.y) {
    //                     positions.set(node.id, { x: node.x, y: node.y });
    //                 }
    //             });
                
    //             // 获取所有关联的节点ID
    //             const connectedNodeIds = new Set([nodeId]);
    //             originalLinks.forEach(link => {
    //                 if (link.source === nodeId) {
    //                     connectedNodeIds.add(link.target);
    //                 }
    //                 if (link.target === nodeId) {
    //                     connectedNodeIds.add(link.source);
    //                 }
    //             });
                
    //             // 更新所有节点为固定位置
    //             const updatedNodes = currentOption.series[0].data.map(node => {
    //                 const pos = positions.get(node.id);
    //                 const isDraggingNode = node.id === nodeId;
    //                 const isRelated = connectedNodeIds.has(node.id);
                    
    //                 return {
    //                     ...node,
    //                     x: pos?.x || node.x,
    //                     y: pos?.y || node.y,
    //                     fixed: true, // 所有节点固定
    //                     draggable: isDraggingNode, // 只有被拖拽节点可拖拽
    //                     itemStyle: {
    //                         ...node.itemStyle,
    //                         opacity: isRelated ? (isDraggingNode ? 1 : 0.7) : 0.4,
    //                         borderColor: isDraggingNode ? '#ff6b6b' : '#fff',
    //                         borderWidth: isDraggingNode ? 3 : 2
    //                     },
    //                     label: {
    //                         ...node.label,
    //                         opacity: isRelated ? (isDraggingNode ? 1 : 0.7) : 0.4
    //                     }
    //                 };
    //             });
                
    //             // 隐藏所有连接线
    //             setTempLinks([]);
                
    //             // 切换到无布局模式
    //             chartInstance.setOption({
    //                 series: [{
    //                     ...currentOption.series[0],
    //                     layout: 'none', // 切换到无布局模式
    //                     data: updatedNodes,
    //                     links: [], // 隐藏所有连接线
    //                     animation: false // 拖拽期间禁用动画
    //                 }]
    //             }, true);
                
    //             console.log('混合模式：切换到手动拖拽');
    //         }
    //     }
    // };

    // 处理节点拖拽开始 - 完全手动模式
const handleDragStart = (params) => {
    if (params.componentType === 'series' && params.dataType === 'node') {
        const nodeId = params.data.id;
        setDraggingNodeId(nodeId);
        setIsDragging(true);
        
        if (chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            
            // 完全禁用物理模拟
            chartInstance.setOption({
                series: [{
                    layout: 'none', // 不使用任何布局算法
                    force: null, // 完全移除力导向设置
                    nodes: null // 移除节点间的物理关系
                }]
            }, false);
            
            // 获取所有关联的节点ID
            const connectedNodeIds = new Set([nodeId]);
            originalLinks.forEach(link => {
                if (link.source === nodeId) {
                    connectedNodeIds.add(link.target);
                }
                if (link.target === nodeId) {
                    connectedNodeIds.add(link.source);
                }
            });
            
            // 更新节点样式
            const currentOption = chartInstance.getOption();
            const updatedNodes = currentOption.series[0].data.map(node => {
                const isDraggingNode = node.id === nodeId;
                const isRelated = connectedNodeIds.has(node.id);
                
                return {
                    ...node,
                    // 关键：确保所有节点都有固定的x,y坐标
                    x: node.x || Math.random() * 800,
                    y: node.y || Math.random() * 600,
                    fixed: true,
                    draggable: false, // 禁用所有节点的ECharts拖拽
                    itemStyle: {
                        ...node.itemStyle,
                        opacity: isRelated ? (isDraggingNode ? 1 : 0.7) : 0.4,
                        borderColor: isDraggingNode ? '#ff6b6b' : '#fff'
                    }
                };
            });
            
            // 隐藏所有连接线
            chartInstance.setOption({
                series: [{
                    data: updatedNodes,
                    links: [] // 完全隐藏连接线
                }]
            }, false);
            
            console.log('完全手动模式：所有物理模拟已禁用');
        }
    }
};

    // 处理节点拖拽结束
    const handleDragEnd = () => {
        if (draggingNodeId) {
            setIsDragging(false);
            
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                const currentOption = chartInstance.getOption();
                
                // 保存拖拽后所有节点的位置
                const positions = new Map();
                currentOption.series[0].data.forEach(node => {
                    if (node.x && node.y) {
                        positions.set(node.id, { x: node.x, y: node.y });
                    }
                });
                
                // 恢复所有节点的样式
                const updatedNodes = currentOption.series[0].data.map(node => ({
                    ...node,
                    fixed: false, // 取消固定
                    draggable: true, // 恢复所有节点可拖拽
                    itemStyle: {
                        ...node.itemStyle,
                        opacity: 1,
                        borderColor: '#fff',
                        borderWidth: 2
                    },
                    label: {
                        ...node.label,
                        opacity: 1
                    }
                }));
                
                // 先显示所有连接线
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        layout: 'force', // 先切换回力导向布局
                        data: updatedNodes.map(node => ({
                            ...node,
                            x: positions.get(node.id)?.x,
                            y: positions.get(node.id)?.y
                        })),
                        links: originalLinks, // 恢复所有连接线
                        lineStyle: {
                            color: '#c1c1c1',
                            width: 2,
                            curveness: 0.2,
                            opacity: 0.8
                        },
                        animation: true
                    }]
                }, false);
                
                // 保存节点位置
                setNodePositions(positions);
                
                // 触发重新布局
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
            if (!isDragging && params.componentType === 'series' && params.dataType === 'node') {
                if (chartRef.current) {
                    const chartInstance = chartRef.current.getEchartsInstance();
                    const currentOption = chartInstance.getOption();
                    
                    // 获取关联节点
                    const nodeId = params.data.id;
                    const connectedNodeIds = new Set([nodeId]);
                    originalLinks.forEach(link => {
                        if (link.source === nodeId) {
                            connectedNodeIds.add(link.target);
                        }
                        if (link.target === nodeId) {
                            connectedNodeIds.add(link.source);
                        }
                    });
                    
                    // 高亮关联节点
                    const updatedNodes = currentOption.series[0].data.map(node => {
                        const isConnected = connectedNodeIds.has(node.id);
                        const isHovered = node.id === nodeId;
                        
                        return {
                            ...node,
                            itemStyle: {
                                ...node.itemStyle,
                                opacity: isConnected ? 1 : 0.3,
                                borderColor: isHovered ? '#ff6b6b' : (isConnected ? '#5470c6' : '#fff')
                            },
                            label: {
                                ...node.label,
                                opacity: isConnected ? 1 : 0.3
                            }
                        };
                    });
                    
                    // 高亮关联连接线
                    const updatedLinks = originalLinks.map(link => ({
                        ...link,
                        lineStyle: {
                            ...link.lineStyle,
                            opacity: connectedNodeIds.has(link.source) && connectedNodeIds.has(link.target) ? 1 : 0.1,
                            width: connectedNodeIds.has(link.source) && connectedNodeIds.has(link.target) ? 3 : 1
                        }
                    }));
                    
                    chartInstance.setOption({
                        series: [{
                            ...currentOption.series[0],
                            data: updatedNodes,
                            links: updatedLinks
                        }]
                    }, false);
                }
            }
        },
        'mouseout': function() {
            if (!isDragging && chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                const currentOption = chartInstance.getOption();
                
                // 恢复所有节点样式
                const updatedNodes = currentOption.series[0].data.map(node => ({
                    ...node,
                    itemStyle: {
                        ...node.itemStyle,
                        opacity: 1,
                        borderColor: '#fff'
                    },
                    label: {
                        ...node.label,
                        opacity: 1
                    }
                }));
                
                // 恢复所有连接线
                const updatedLinks = originalLinks.map(link => ({
                    ...link,
                    lineStyle: {
                        ...link.lineStyle,
                        opacity: 0.8,
                        width: 2
                    }
                }));
                
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes,
                        links: updatedLinks
                    }]
                }, false);
            }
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

    // 重置布局
    const resetLayout = () => {
        if (chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            
            // 重新生成随机位置
            const positions = new Map();
            graphData.nodes.forEach(node => {
                positions.set(node.id, {
                    x: Math.random() * 700 + 100,
                    y: Math.random() * 500 + 100
                });
            });
            
            const updatedNodes = graphData.nodes.map(node => ({
                ...node,
                x: positions.get(node.id)?.x,
                y: positions.get(node.id)?.y,
                fixed: false
            }));
            
            chartInstance.setOption({
                series: [{
                    data: updatedNodes,
                    links: originalLinks,
                    layout: 'force'
                }]
            }, false);
            
            // 触发重新布局
            setTimeout(() => {
                chartInstance.dispatchAction({
                    type: 'forceLayout',
                    animation: {
                        duration: 1000,
                        easing: 'cubicOut'
                    }
                });
            }, 100);
            
            setNodePositions(positions);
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
                            可视化展示知识点之间的引用关系。拖拽节点时，只有被拖拽节点移动。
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
                        onClick={resetLayout}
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
                        🔄 重置布局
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
                    <div style={{ fontSize: '1.2rem' }}>🎯</div>
                    <div>
                        <div style={{ fontWeight: 'bold' }}>混合拖拽模式</div>
                        <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                            只有被拖拽节点可移动，关联节点固定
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
                            📝 混合拖拽交互说明
                        </h3>
                        <ul style={{ 
                            listStyleType: 'none', 
                            padding: 0,
                            margin: 0
                        }}>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🎯 精确拖拽：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    拖拽节点时，切换到手动模式，只有被拖拽节点可以移动。
                                    关联节点变为半透明并固定位置，其他节点变为淡色。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🔄 智能恢复：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    释放节点后，恢复为力导向布局，所有节点重新进行物理模拟，
                                    保持图表美观和自然。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🔍 悬停高亮：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    鼠标悬停在节点上时，会自动高亮该节点及其关联的节点和连接线，
                                    帮助理解知识结构。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0' }}>
                                <strong>💡 设计优势：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    结合了精确手动控制（拖拽时）和美观自动布局（静止时），
                                    提供最佳的用户体验。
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
                                    nodes: graphData.nodes.map(n => ({ 
                                        name: n.name, 
                                        id: n.id.substring(0, 8),
                                        degree: nodesWithDegrees.find(nd => nd.id === n.id)?.degree || 0
                                    })),
                                    links: graphData.links.map(l => ({ 
                                        source: l.source.substring(0, 8), 
                                        target: l.target.substring(0, 8),
                                        value: l.value || 1.0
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
                                <li>布局模式: {isDragging ? '手动拖拽模式' : '力导向布局模式'}</li>
                                <li>节点固定状态: {isDragging ? '所有节点固定，只有拖拽节点可移动' : '所有节点自由移动'}</li>
                            </ul>
                            <button
                                onClick={() => {
                                    console.log('完整图谱数据:', graphData);
                                    console.log('节点度数:', nodesWithDegrees);
                                    console.log('节点位置:', Array.from(nodePositions.entries()));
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