// src/pages/GraphPage.jsx
import { useEffect, useState, useRef, useCallback } from 'react';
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
    const [nodePositions, setNodePositions] = useState(new Map());
    const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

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

    // 处理节点拖拽开始
    const handleDragStart = useCallback((params) => {
        if (params.componentType === 'series' && params.dataType === 'node') {
            const nodeId = params.data.id;
            setDraggingNodeId(nodeId);
            setIsDragging(true);
            
            // 记录拖拽开始位置
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                const currentOption = chartInstance.getOption();
                
                // 获取当前节点的位置
                const nodeData = currentOption.series[0].data.find(node => node.id === nodeId);
                if (nodeData && nodeData.x && nodeData.y) {
                    setDragStartPos({ x: nodeData.x, y: nodeData.y });
                }
                
                // 获取关联节点
                const connectedNodeIds = new Set([nodeId]);
                originalLinks.forEach(link => {
                    if (link.source === nodeId) connectedNodeIds.add(link.target);
                    if (link.target === nodeId) connectedNodeIds.add(link.source);
                });
                
                // 更新节点样式 - 关联节点半透明，其他节点更透明
                const updatedNodes = currentOption.series[0].data.map(node => {
                    const isDraggingNode = node.id === nodeId;
                    const isRelated = connectedNodeIds.has(node.id);
                    
                    return {
                        ...node,
                        // 重要：保持所有节点固定，防止布局算法干扰
                        fixed: true,
                        // 只让拖拽节点可拖拽
                        draggable: isDraggingNode,
                        itemStyle: {
                            ...node.itemStyle,
                            opacity: isRelated ? (isDraggingNode ? 1 : 0.7) : 0.3,
                            borderColor: isDraggingNode ? '#ff6b6b' : '#fff',
                            borderWidth: isDraggingNode ? 3 : 2
                        },
                        label: {
                            ...node.label,
                            opacity: isRelated ? (isDraggingNode ? 1 : 0.7) : 0.3
                        }
                    };
                });
                
                // 更新图表配置，保持力导向布局但降低交互强度
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes,
                        force: {
                            repulsion: 1000, // 增加排斥力，让节点更分散
                            edgeLength: 150,
                            gravity: 0.01, // 降低重力
                            friction: 0.9 // 增加摩擦力
                        }
                    }]
                }, false);
                
                console.log('开始拖拽节点:', nodeId);
            }
        }
    }, [originalLinks]);

    // 处理节点拖拽中
    const handleDragging = useCallback((params) => {
        if (isDragging && draggingNodeId && chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            const currentOption = chartInstance.getOption();
            
            // 获取被拖拽节点的当前数据
            const dragNode = currentOption.series[0].data.find(node => node.id === draggingNodeId);
            if (dragNode) {
                // 获取所有关联节点
                const connectedNodeIds = new Set([draggingNodeId]);
                originalLinks.forEach(link => {
                    if (link.source === draggingNodeId) connectedNodeIds.add(link.target);
                    if (link.target === draggingNodeId) connectedNodeIds.add(link.source);
                });
                
                // 计算偏移量
                const offsetX = dragNode.x - dragStartPos.x;
                const offsetY = dragNode.y - dragStartPos.y;
                setDragOffset({ x: offsetX, y: offsetY });
                
                // 更新关联节点的位置（跟随被拖拽节点）
                const updatedNodes = currentOption.series[0].data.map(node => {
                    if (node.id === draggingNodeId) {
                        return node; // 拖拽节点由ECharts自动更新
                    }
                    
                    if (connectedNodeIds.has(node.id)) {
                        // 关联节点跟随移动
                        return {
                            ...node,
                            x: (node.x || dragStartPos.x) + offsetX,
                            y: (node.y || dragStartPos.y) + offsetY,
                            fixed: true
                        };
                    }
                    
                    return node; // 其他节点保持原样
                });
                
                // 只更新关联节点的位置
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes
                    }]
                }, false);
            }
        }
    }, [isDragging, draggingNodeId, dragStartPos, originalLinks]);

    // 处理节点拖拽结束
    const handleDragEnd = useCallback(() => {
        if (draggingNodeId) {
            console.log('结束拖拽节点:', draggingNodeId);
            
            setIsDragging(false);
            setDraggingNodeId(null);
            setDragOffset({ x: 0, y: 0 });
            
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                const currentOption = chartInstance.getOption();
                
                // 恢复所有节点样式
                const updatedNodes = currentOption.series[0].data.map(node => ({
                    ...node,
                    fixed: false, // 取消固定
                    draggable: true, // 所有节点恢复可拖拽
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
                
                // 保存节点位置
                const positions = new Map();
                updatedNodes.forEach(node => {
                    if (node.x && node.y) {
                        positions.set(node.id, { x: node.x, y: node.y });
                    }
                });
                setNodePositions(positions);
                
                // 恢复原来的物理参数
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes,
                        force: {
                            repulsion: 150,
                            edgeLength: 100,
                            gravity: 0.1,
                            friction: 0.6
                        }
                    }]
                }, false);
                
                // 触发重新布局，让图表自然调整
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
        }
    }, [draggingNodeId]);

    const onChartClick = useCallback((params) => {
        if (params.componentType === 'series' && params.dataType === 'node') {
            const nodeId = params.data.id;
            navigate(`/kp/edit/${nodeId}`);
        }
    }, [navigate]);

    // 优化后的图表事件处理
    const onChartEvents = useMemo(() => ({
        'click': onChartClick,
        'drag': handleDragging, // ECharts内置的拖拽事件
        'dragend': handleDragEnd,
    }), [onChartClick, handleDragging, handleDragEnd]);

    // 初始化图表时的额外配置
    useEffect(() => {
        if (chartRef.current && !loading) {
            const chartInstance = chartRef.current.getEchartsInstance();
            
            // 监听dragstart事件（ECharts不直接暴露，需要通过其他方式）
            chartInstance.on('mousedown', function(params) {
                if (params.componentType === 'series' && params.dataType === 'node') {
                    handleDragStart(params);
                }
            });
            
            // 鼠标移出时恢复样式
            chartInstance.getZr().on('mouseout', function() {
                if (!isDragging && chartRef.current) {
                    const currentOption = chartInstance.getOption();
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
                    
                    chartInstance.setOption({
                        series: [{
                            ...currentOption.series[0],
                            data: updatedNodes
                        }]
                    }, false);
                }
            });
            
            // 确保拖拽事件正常工作
            chartInstance.getZr().on('drag', function(params) {
                // 这个事件由ECharts内部处理，我们主要依赖drag事件
            });
        }
    }, [loading, isDragging, handleDragStart]);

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

    // 添加性能优化：防抖处理
    useEffect(() => {
        return () => {
            // 清理事件监听
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                chartInstance.off('mousedown');
                chartInstance.getZr().off('mouseout');
                chartInstance.getZr().off('drag');
            }
        };
    }, []);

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
                            可视化展示知识点之间的引用关系。拖拽节点时，关联节点会跟随移动。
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
                        <div style={{ fontWeight: 'bold' }}>智能拖拽模式</div>
                        <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                            被拖拽节点移动时，关联节点会跟随移动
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
                    opts={{ 
                        renderer: 'canvas',
                        devicePixelRatio: window.devicePixelRatio || 1 // 适配高分辨率屏幕
                    }}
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
                            📝 智能拖拽交互说明
                        </h3>
                        <ul style={{ 
                            listStyleType: 'none', 
                            padding: 0,
                            margin: 0
                        }}>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🎯 流畅拖拽：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    利用ECharts内置的拖拽机制，确保拖拽过程流畅自然，
                                    不会出现卡顿现象。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>👥 关联跟随：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    拖拽节点时，直接关联的节点会跟随移动，保持知识结构的完整性，
                                    其他非关联节点保持静止。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🔄 智能恢复：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    释放节点后，恢复力导向布局，所有节点重新进行智能布局，
                                    保持图表的美观和自然。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0' }}>
                                <strong>💡 视觉反馈：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    拖拽过程中，被拖拽节点高亮显示，关联节点半透明，
                                    非关联节点淡色，提供清晰的视觉引导。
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
                                <li>拖拽状态: {isDragging ? `正在拖拽节点: ${draggingNodeId?.substring(0, 8)}...` : '空闲'}</li>
                                <li>拖拽偏移量: X:{dragOffset.x.toFixed(1)}, Y:{dragOffset.y.toFixed(1)}</li>
                                <li>布局模式: {isDragging ? '智能拖拽模式' : '力导向布局模式'}</li>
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