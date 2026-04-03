// src/pages/GraphPage.jsx
import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import apiClient from '../api/axios';
import ReactECharts from 'echarts-for-react';
import { useNavigate } from 'react-router-dom';

function GraphPage() {
    const [option, setOption] = useState({});
    const [loading, setLoading] = useState(true);
    const [graphStats, setGraphStats] = useState({ nodes: 0, edges: 0 });
    const [searchTerm, setSearchTerm] = useState('');
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const navigate = useNavigate();
    const chartRef = useRef(null);
    
    // 状态管理
    const [isDragging, setIsDragging] = useState(false);
    const [draggingNodeId, setDraggingNodeId] = useState(null);
    const [originalLinks, setOriginalLinks] = useState([]);
    const [nodePositions, setNodePositions] = useState(new Map());
    const [layoutMode, setLayoutMode] = useState('force'); // 'force' | 'circular' | 'radial' | 'grid'

    // 搜索过滤后的节点
    const filteredNodes = useMemo(() => {
        if (!searchTerm.trim()) return graphData.nodes;
        
        const term = searchTerm.toLowerCase();
        return graphData.nodes.filter(node => 
            node.name.toLowerCase().includes(term) || 
            node.value.toLowerCase().includes(term)
        );
    }, [searchTerm, graphData.nodes]);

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

                // 初始化为力导向布局
                const chartOption = createChartOption(data, positions, 'force');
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

    // 当搜索词变化时重新渲染图表
    useEffect(() => {
        if (!loading && graphData.nodes.length > 0) {
            const newOption = createChartOption(
                { nodes: graphData.nodes, links: originalLinks },
                nodePositions,
                layoutMode
            );
            setOption(newOption);
        }
    }, [searchTerm, graphData, originalLinks, nodePositions, layoutMode, createChartOption, loading]);

    // 计算节点度数
    const calculateNodeDegrees = useCallback((nodes, links) => {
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
    }, []);

    // 创建图表配置 - 添加高亮逻辑
    const createChartOption = useCallback((data, positions, layoutType) => {
        const baseOption = {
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
                    // 修改：圆形和辐射布局使用固定坐标
                    layout: layoutType === 'none' ? 'none' : layoutType,
                    data: data.nodes.map(node => {
                        const nodeData = {
                            ...node,
                            fixed: layoutType === 'none',  // 固定坐标模式时设为固定
                            draggable: true,
                            symbolSize: node.symbolSize || 30
                        };

                        // 搜索高亮逻辑
                        const isMatched = searchTerm.trim() && (
                            node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            node.value.toLowerCase().includes(searchTerm.toLowerCase())
                        );
                        
                        // 高亮匹配的节点
                        if (isMatched) {
                            nodeData.itemStyle = {
                                ...nodeData.itemStyle,
                                color: '#ff6b6b', // 高亮颜色
                                borderColor: '#fff',
                                borderWidth: 3,
                                shadowColor: 'rgba(255, 107, 107, 0.5)',
                                shadowBlur: 20
                            };
                            nodeData.symbolSize = (node.symbolSize || 30) * 1.3; // 放大匹配节点
                        }

                        // 如果已有位置，使用该位置
                        if (positions.has(node.id)) {
                            const pos = positions.get(node.id);
                            nodeData.x = pos.x;
                            nodeData.y = pos.y;
                        }

                        return nodeData;
                    }),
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
                    animation: true,
                    animationDuration: 1000,
                    animationEasing: 'cubicOut'
                }
            ]
        };

        // 根据不同布局类型添加特定配置
        switch(layoutType) {
            case 'force':
                baseOption.series[0].force = {
                    repulsion: 150,
                    edgeLength: 100,
                    gravity: 0.1,
                    friction: 0.6
                };
                break;
            case 'circular':
                baseOption.series[0].circular = {
                    rotateLabel: true
                };
                break;
            case 'radial':
                baseOption.series[0].data = baseOption.series[0].data.map((node, index) => ({
                    ...node,
                    symbolSize: node.symbolSize || 30
                }));
                break;
            case 'grid':
                // 网格布局使用计算好的固定坐标
                const cols = Math.ceil(Math.sqrt(data.nodes.length));
                baseOption.series[0].data = data.nodes.map((node, index) => {
                    const hasPosition = positions && positions.has(node.id);
                    let x, y;
                    
                    if (hasPosition) {
                        // 使用已有的位置
                        const pos = positions.get(node.id);
                        x = pos.x;
                        y = pos.y;
                    } else {
                        // 计算初始网格位置
                        x = 150 + (index % cols) * 200;
                        y = 100 + Math.floor(index / cols) * 150;
                    }
                    
                    return {
                        ...node,
                        x: x,
                        y: y,
                        fixed: true,  // 网格布局设为固定
                        draggable: true,
                        symbolSize: node.symbolSize || 30
                    };
                });
                break;
            case 'none':
                // 固定坐标模式 - 拖拽后的状态
                baseOption.series[0].data = data.nodes.map((node, index) => {
                    const nodeData = {
                        ...node,
                        fixed: true,  // 固定，这样不会自动布局
                        draggable: true,
                        symbolSize: node.symbolSize || 30
                    };

                    // 如果已有位置，使用该位置
                    if (positions.has(node.id)) {
                        const pos = positions.get(node.id);
                        nodeData.x = pos.x;
                        nodeData.y = pos.y;
                    }

                    return nodeData;
                });
                break;
        }

        return baseOption;
    }, [searchTerm]);

    // 处理节点拖拽开始
    const handleDragStart = useCallback((params) => {
        if (params.componentType === 'series' && params.dataType === 'node') {
            const nodeId = params.data.id;
            console.log('开始拖拽节点:', nodeId);
            
            setDraggingNodeId(nodeId);
            setIsDragging(true);
            
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                const currentOption = chartInstance.getOption();
                
                // 获取关联节点
                const connectedNodeIds = new Set([nodeId]);
                originalLinks.forEach(link => {
                    if (link.source === nodeId) connectedNodeIds.add(link.target);
                    if (link.target === nodeId) connectedNodeIds.add(link.source);
                });
                
                // 更新节点样式
                const updatedNodes = currentOption.series[0].data.map(node => {
                    const isDraggingNode = node.id === nodeId;
                    const isRelated = connectedNodeIds.has(node.id);
                    
                    return {
                        ...node,
                        fixed: !isDraggingNode, // 非拖拽节点固定
                        draggable: true,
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
                
                chartInstance.setOption({
                    series: [{
                        ...currentOption.series[0],
                        data: updatedNodes
                    }]
                }, false);
            }
        }
    }, [originalLinks]);

    // 处理节点拖拽结束
    const handleDragEnd = useCallback(() => {
        console.log('结束拖拽节点:', draggingNodeId);
        
        // 清除拖拽状态
        setIsDragging(false);
        setDraggingNodeId(null);
        
        if (chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            const currentOption = chartInstance.getOption();
            
            // 获取当前所有节点的实际位置
            const positions = new Map();
            const updatedNodes = currentOption.series[0].data.map(node => {
                // 保存节点当前位置（最重要的一步！）
                if (node.x && node.y) {
                    positions.set(node.id, { x: node.x, y: node.y });
                } else if (nodePositions.has(node.id)) {
                    // 如果没有新位置，使用原有位置
                    positions.set(node.id, nodePositions.get(node.id));
                }
                
                return {
                    ...node,
                    fixed: false,
                    draggable: true,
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
                };
            });
            
            // 保存所有节点位置（包括未拖拽的节点）
            updatedNodes.forEach(node => {
                if (!positions.has(node.id) && nodePositions.has(node.id)) {
                    positions.set(node.id, nodePositions.get(node.id));
                }
            });
            
            // 重要：立即更新节点位置状态
            setNodePositions(positions);
            
            // 根据当前布局模式重新渲染
            if (layoutMode === 'grid' || layoutMode === 'circular' || layoutMode === 'radial') {
                // 对于网格、圆形、辐射布局，使用固定坐标模式并保留当前位置
                const newOption = createChartOption(
                    { 
                        nodes: graphData.nodes,  // 使用原始节点数据
                        links: originalLinks 
                    },
                    positions,  // 传入拖拽后的位置
                    'none'  // 强制使用固定坐标模式
                );
                
                // 确保使用固定坐标
                newOption.series[0].layout = 'none';
                
                // 为每个节点设置拖拽后的位置
                newOption.series[0].data = graphData.nodes.map(node => {
                    const nodeData = {
                        ...node,
                        fixed: true,  // 设为固定，这样不会回到原位置
                        draggable: true,
                        symbolSize: node.symbolSize || 30
                    };
                    
                    // 使用拖拽后的位置
                    if (positions.has(node.id)) {
                        const pos = positions.get(node.id);
                        nodeData.x = pos.x;
                        nodeData.y = pos.y;
                    }
                    
                    return nodeData;
                });
                
                // 应用新配置
                chartInstance.setOption(newOption, true);
                setOption(newOption);
            } else {
                // 力导向布局保持原有逻辑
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
                
                // 触发轻微的重新布局
                setTimeout(() => {
                    chartInstance.dispatchAction({
                        type: 'forceLayout',
                        animation: {
                            duration: 600,
                            easing: 'cubicOut'
                        }
                    });
                }, 100);
            }
        }
        
        console.log('拖拽状态已清除');
    }, [draggingNodeId, layoutMode, originalLinks, nodePositions, graphData, createChartOption]);

    // 强制退出拖拽模式
    const exitDragMode = useCallback(() => {
        console.log('强制退出拖拽模式');
        
        setIsDragging(false);
        setDraggingNodeId(null);
        
        if (chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            const currentOption = chartInstance.getOption();
            
            // 恢复所有节点样式
            const updatedNodes = currentOption.series[0].data.map(node => ({
                ...node,
                fixed: false,
                draggable: true,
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
                } else if (nodePositions.has(node.id)) {
                    positions.set(node.id, nodePositions.get(node.id));
                }
            });
            setNodePositions(positions);
            
            chartInstance.setOption({
                series: [{
                    ...currentOption.series[0],
                    data: updatedNodes
                }]
            }, false);
        }
    }, [nodePositions]);

    // 切换布局模式
    const changeLayout = useCallback((newLayout) => {
        console.log('切换布局模式:', newLayout);
        
        // 先退出拖拽模式
        exitDragMode();
        
        setLayoutMode(newLayout);
        
        if (chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            
            // 获取当前所有节点的位置
            const currentOption = chartInstance.getOption();
            const currentNodes = currentOption.series[0]?.data || [];
            
            // 收集当前所有节点的位置
            const currentPositions = new Map();
            currentNodes.forEach(node => {
                if (node.x && node.y) {
                    currentPositions.set(node.id, { x: node.x, y: node.y });
                }
            });
            
            // 根据新布局重新计算位置
            const positions = new Map();
            
            // 如果已经有位置（从拖拽或其他操作中获取），优先使用现有位置
            let hasCustomPositions = false;
            graphData.nodes.forEach(node => {
                if (currentPositions.has(node.id)) {
                    positions.set(node.id, currentPositions.get(node.id));
                    hasCustomPositions = true;
                } else if (nodePositions.has(node.id)) {
                    positions.set(node.id, nodePositions.get(node.id));
                    hasCustomPositions = true;
                }
            });
            
            // 如果没有自定义位置，则按布局算法计算位置
            if (!hasCustomPositions) {
                const degrees = calculateNodeDegrees(graphData.nodes, graphData.links);
                
                graphData.nodes.forEach((node, index) => {
                    switch(newLayout) {
                        case 'circular':
                            const radius = 300;
                            const angle = (2 * Math.PI * index) / graphData.nodes.length;
                            positions.set(node.id, {
                                x: 400 + radius * Math.cos(angle),
                                y: 300 + radius * Math.sin(angle)
                            });
                            break;
                        case 'radial':
                            const sortedNodes = [...degrees].sort((a, b) => b.degree - a.degree);
                            const nodeIndex = sortedNodes.findIndex(d => d.id === node.id);
                            const radialRadius = 200 + (nodeIndex < 5 ? 0 : (nodeIndex - 5) * 40);
                            const radialAngle = (2 * Math.PI * nodeIndex) / graphData.nodes.length;
                            positions.set(node.id, {
                                x: 400 + radialRadius * Math.cos(radialAngle),
                                y: 300 + radialRadius * Math.sin(radialAngle)
                            });
                            break;
                        case 'grid':
                            const cols = Math.ceil(Math.sqrt(graphData.nodes.length));
                            const row = Math.floor(index / cols);
                            const col = index % cols;
                            positions.set(node.id, {
                                x: 150 + col * 200,
                                y: 100 + row * 150
                            });
                            break;
                        case 'force':
                        default:
                            if (nodePositions.has(node.id)) {
                                positions.set(node.id, nodePositions.get(node.id));
                            } else {
                                positions.set(node.id, {
                                    x: Math.random() * 700 + 100,
                                    y: Math.random() * 500 + 100
                                });
                            }
                            break;
                    }
                });
            }
            
            // 创建新配置
            const newOption = createChartOption(
                { nodes: graphData.nodes, links: originalLinks },
                positions,
                newLayout
            );
            
            // 应用新配置
            chartInstance.setOption(newOption, true);
            setNodePositions(positions);
            setOption(newOption);
        }
    }, [graphData, exitDragMode, nodePositions, originalLinks, calculateNodeDegrees, createChartOption]);

    // 重置布局
    const resetLayout = useCallback(() => {
        console.log('重置布局');
        exitDragMode();
        changeLayout(layoutMode); // 重新应用当前布局
    }, [layoutMode, changeLayout, exitDragMode]);

    const onChartClick = useCallback((params) => {
        if (params.componentType === 'series' && params.dataType === 'node') {
            const nodeId = params.data.id;
            navigate(`/kp/edit/${nodeId}`);
        }
    }, [navigate]);

    // 图表事件处理
    const onChartEvents = useMemo(() => ({
        'click': onChartClick,
        'dragend': handleDragEnd,
    }), [onChartClick, handleDragEnd]);

    // 初始化图表事件
    useEffect(() => {
        if (chartRef.current && !loading) {
            const chartInstance = chartRef.current.getEchartsInstance();
            
            // 监听鼠标按下事件
            chartInstance.on('mousedown', function(params) {
                if (params.componentType === 'series' && params.dataType === 'node') {
                    handleDragStart(params);
                }
            });
        }
    }, [loading, handleDragStart]);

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

    // 清理事件监听
    useEffect(() => {
        return () => {
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                chartInstance.off('mousedown');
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
                            可视化展示知识点之间的引用关系。支持多种布局模式和智能拖拽。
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
                                border: searchTerm ? '2px solid #ff6b6b' : '2px solid #dee2e6', // 有搜索词时高亮边框
                                borderRadius: '8px',
                                fontSize: '16px',
                                outline: 'none',
                                transition: 'border-color 0.3s',
                                boxShadow: searchTerm ? '0 0 0 3px rgba(255, 107, 107, 0.1)' : 'none' // 搜索时添加阴影
                            }}
                        />
                        
                        {/* 搜索结果展示 */}
                        <div style={{ marginTop: 10, minHeight: 40 }}>
                            {searchTerm.trim() && (
                                <div style={{ 
                                    color: '#666', 
                                    fontSize: '0.9rem',
                                    padding: '8px 10px',
                                    background: '#f8f9fa',
                                    borderRadius: '6px'
                                }}>
                                    找到 {filteredNodes.length} 个匹配结果
                                    {filteredNodes.length > 0 && (
                                        <div style={{ 
                                            marginTop: 10,
                                            maxHeight: 200,
                                            overflowY: 'auto',
                                            backgroundColor: 'white',
                                            borderRadius: '6px',
                                            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                                        }}>
                                            {filteredNodes.slice(0, 5).map(node => (
                                                <div 
                                                    key={node.id}
                                                    onClick={() => navigate(`/kp/edit/${node.id}`)}
                                                    style={{
                                                        padding: '8px 12px',
                                                        borderBottom: '1px solid #f1f1f1',
                                                        cursor: 'pointer'
                                                    }}
                                                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8f9fa'}
                                                    onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                                                >
                                                    <div 
                                                        style={{ fontWeight: 'bold' }}
                                                        dangerouslySetInnerHTML={{
                                                            __html: node.name.replace(
                                                                new RegExp(searchTerm, 'gi'),
                                                                match => `<span style="color: #ff6b6b">${match}</span>`
                                                            )
                                                        }}
                                                    />
                                                    <div style={{ fontSize: '0.8rem', color: '#666' }}>
                                                        {node.value.substring(0, 80)}...
                                                    </div>
                                                </div>
                                            ))}
                                            {filteredNodes.length > 5 && (
                                                <div style={{ padding: '8px 12px', textAlign: 'center', color: '#666' }}>
                                                    还有 {filteredNodes.length - 5} 个结果未显示
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {/* 布局模式选择器 */}
                    <div style={{
                        display: 'flex',
                        gap: '10px',
                        background: '#f8f9fa',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        alignItems: 'center'
                    }}>
                        <span style={{ fontSize: '0.9rem', color: '#495057', fontWeight: 'bold' }}>布局:</span>
                        <select
                            value={layoutMode}
                            onChange={(e) => changeLayout(e.target.value)}
                            style={{
                                padding: '8px 12px',
                                border: '1px solid #dee2e6',
                                borderRadius: '6px',
                                background: 'white',
                                cursor: 'pointer',
                                fontSize: '0.9rem'
                            }}
                        >
                            <option value="force">力导向布局</option>
                            <option value="circular">圆形布局</option>
                            <option value="radial">辐射布局</option>
                            <option value="grid">网格布局</option>
                        </select>
                    </div>
                    
                    {/* 操作按钮 */}
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        {isDragging && (
                            <button
                                onClick={exitDragMode}
                                style={{
                                    padding: '12px 20px',
                                    background: '#ff6b6b',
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
                                🚫 退出拖拽
                            </button>
                        )}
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
                            只有被拖拽节点可移动 | 点击"退出拖拽"按钮或释放鼠标退出
                        </div>
                    </div>
                </div>
            )}

            {/* 当前布局模式提示 */}
            <div style={{
                position: 'fixed',
                top: '70px',
                right: '20px',
                background: 'rgba(108, 117, 125, 0.9)',
                color: 'white',
                padding: '8px 15px',
                borderRadius: '8px',
                zIndex: 999,
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                fontSize: '0.9rem'
            }}>
                当前布局: {
                    layoutMode === 'force' ? '力导向布局' :
                    layoutMode === 'circular' ? '圆形布局' :
                    layoutMode === 'radial' ? '辐射布局' : '网格布局'
                }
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
                    opts={{ 
                        renderer: 'canvas',
                        devicePixelRatio: window.devicePixelRatio || 1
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
                            📝 功能特性说明
                        </h3>
                        <ul style={{ 
                            listStyleType: 'none', 
                            padding: 0,
                            margin: 0
                        }}>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🎯 智能拖拽模式：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    拖拽节点时自动进入，只有被拖拽节点移动。
                                    可点击"退出拖拽"按钮或释放鼠标退出。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🔄 多种布局模式：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    • <strong>力导向布局</strong>：自然分散，显示关联强度<br/>
                                    • <strong>圆形布局</strong>：均匀分布，便于查看所有节点<br/>
                                    • <strong>辐射布局</strong>：核心节点居中，关联节点环绕<br/>
                                    • <strong>网格布局</strong>：整齐排列，便于对比分析
                                </div>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🔍 智能搜索：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    支持按名称和内容搜索知识点，匹配结果会高亮显示，
                                    并在搜索框下方展示匹配列表。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0' }}>
                                <strong>💡 数据管理：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    支持导出完整数据，一键重置布局，
                                    实时显示图谱统计信息。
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
                            <strong>状态信息:</strong>
                            <ul style={{ marginTop: '5px', paddingLeft: '20px' }}>
                                <li>节点总数: {graphStats.nodes}</li>
                                <li>边总数: {graphStats.edges}</li>
                                <li>当前布局: {
                                    layoutMode === 'force' ? '力导向布局' :
                                    layoutMode === 'circular' ? '圆形布局' :
                                    layoutMode === 'radial' ? '辐射布局' : '网格布局'
                                }</li>
                                <li>拖拽状态: {isDragging ? `正在拖拽节点: ${draggingNodeId?.substring(0, 8)}...` : '空闲'}</li>
                                <li>操作提示: {isDragging ? '点击"退出拖拽"按钮退出拖拽模式' : '可拖拽节点或切换布局模式'}</li>
                            </ul>
                            <button
                                onClick={() => {
                                    console.log('完整图谱数据:', graphData);
                                    console.log('节点度数:', nodesWithDegrees);
                                    console.log('节点位置:', Array.from(nodePositions.entries()));
                                    console.log('当前布局模式:', layoutMode);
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