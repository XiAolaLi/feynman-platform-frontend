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

    // 创建图表配置 - 添加高亮逻辑（移到useEffect前面定义）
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
                </div>
            </div>

            {/* 图表区域 */}
            <div style={{ 
                height: '70vh', 
                border: '1px solid #e9ecef',
                borderRadius: '10px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                overflow: 'hidden'
            }}>
                <ReactECharts
                    ref={chartRef}
                    option={option}
                    style={{ width: '100%', height: '100%' }}
                    onEvents={onChartEvents}
                />
            </div>
        </div>
    );
}

export default GraphPage;