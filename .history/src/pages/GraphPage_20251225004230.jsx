import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useNavigate } from 'react-router-dom';
// 请确保你的apiClient路径正确，若路径不同请自行调整
import apiClient from '../api/axios';

function GraphPage() {
    // 基础状态（保留原有所有状态）
    const [option, setOption] = useState({});
    const [loading, setLoading] = useState(true);
    const [graphStats, setGraphStats] = useState({ nodes: 0, edges: 0 });
    const [searchTerm, setSearchTerm] = useState('');
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [filteredData, setFilteredData] = useState({ nodes: [], links: [] }); // 搜索过滤后的数据
    const navigate = useNavigate();
    const chartRef = useRef(null);
    
    // 拖拽&布局状态（保留原有）
    const [isDragging, setIsDragging] = useState(false);
    const [draggingNodeId, setDraggingNodeId] = useState(null);
    const [originalLinks, setOriginalLinks] = useState([]);
    const [nodePositions, setNodePositions] = useState(new Map());
    const [layoutMode, setLayoutMode] = useState('force'); // 'force' | 'circular' | 'radial' | 'grid'

    // 【关键】先定义createChartOption，解决暂时性死区问题（在使用它的useEffect之前定义）
    // 创建图表配置（集成搜索高亮，保留原有所有布局逻辑）
    const createChartOption = useCallback((data, positions, layoutType) => {
        const term = searchTerm.toLowerCase().trim();
        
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
                    layout: layoutType === 'none' ? 'none' : layoutType,
                    data: data.nodes.map(node => {
                        const nodeData = {
                            ...node,
                            fixed: layoutType === 'none',
                            draggable: true,
                            symbolSize: node.symbolSize || 30
                        };

                        // 使用已有节点位置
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
                        // 搜索结果高亮：红色节点+金色边框
                        color: function(params) {
                            const term = searchTerm.toLowerCase().trim();
                            const isMatch = term && (
                                params.data.name.toLowerCase().includes(term) ||
                                (params.data.value && params.data.value.toLowerCase().includes(term))
                            );
                            
                            // 匹配节点高亮色
                            if (isMatch) {
                                return '#ff6b6b';
                            }
                            
                            // 普通节点原有配色
                            const colors = [
                                '#5470c6', '#91cc75', '#fac858', '#ee6666',
                                '#73c0de', '#3ba272', '#fc8452', '#9a60b4',
                                '#ea7ccc'
                            ];
                            return colors[params.dataIndex % colors.length];
                        },
                        borderColor: function(params) {
                            const term = searchTerm.toLowerCase().trim();
                            // 匹配节点金色边框
                            if (term && (
                                params.data.name.toLowerCase().includes(term) ||
                                (params.data.value && params.data.value.toLowerCase().includes(term))
                            )) {
                                return '#ffd700';
                            }
                            return '#fff';
                        },
                        borderWidth: function(params) {
                            const term = searchTerm.toLowerCase().trim();
                            // 匹配节点加粗边框
                            if (term && (
                                params.data.name.toLowerCase().includes(term) ||
                                (params.data.value && params.data.value.toLowerCase().includes(term))
                            )) {
                                return 4;
                            }
                            return 2;
                        },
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

        // 原有四种布局配置（完整保留）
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
                const cols = Math.ceil(Math.sqrt(data.nodes.length));
                baseOption.series[0].data = data.nodes.map((node, index) => {
                    const hasPosition = positions && positions.has(node.id);
                    let x, y;
                    
                    if (hasPosition) {
                        const pos = positions.get(node.id);
                        x = pos.x;
                        y = pos.y;
                    } else {
                        x = 150 + (index % cols) * 200;
                        y = 100 + Math.floor(index / cols) * 150;
                    }
                    
                    return {
                        ...node,
                        x: x,
                        y: y,
                        fixed: true,
                        draggable: true,
                        symbolSize: node.symbolSize || 30
                    };
                });
                break;
            case 'none':
                baseOption.series[0].data = data.nodes.map((node, index) => {
                    const nodeData = {
                        ...node,
                        fixed: true,
                        draggable: true,
                        symbolSize: node.symbolSize || 30
                    };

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
    }, [searchTerm]); // 依赖搜索词，实现搜索高亮动态更新

    // 原有：初始化加载图谱数据
    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await apiClient.get('/graph/knowledge-map');
                const data = response.data;
                console.log('知识图谱数据:', data);
                
                setGraphData(data);
                setOriginalLinks(data.links);
                setFilteredData(data); // 初始化过滤数据为完整数据
                
                setGraphStats({
                    nodes: data.nodes.length,
                    edges: data.links.length
                });

                // 初始化节点位置
                const positions = new Map();
                data.nodes.forEach(node => {
                    positions.set(node.id, {
                        x: Math.random() * 700 + 100,
                        y: Math.random() * 500 + 100
                    });
                });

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
    }, [createChartOption]);

    // 新增：搜索过滤逻辑（不影响原有功能）
    useEffect(() => {
        if (!graphData.nodes || graphData.nodes.length === 0) return;

        const term = searchTerm.toLowerCase().trim();
        if (!term) {
            // 搜索词为空，恢复完整数据
            setFilteredData(graphData);
            const chartOption = createChartOption(graphData, nodePositions, layoutMode);
            setOption(chartOption);
            return;
        }

        // 过滤匹配节点（名称/内容包含搜索词）
        const matchedNodes = graphData.nodes.filter(node => 
            node.name.toLowerCase().includes(term) || 
            (node.value && node.value.toLowerCase().includes(term))
        );
        
        // 过滤关联（仅保留匹配节点之间的关联）
        const matchedNodeIds = new Set(matchedNodes.map(node => node.id));
        const matchedLinks = graphData.links.filter(link => 
            matchedNodeIds.has(link.source) && matchedNodeIds.has(link.target)
        );
        
        // 更新过滤后的数据
        const newFilteredData = {
            nodes: matchedNodes,
            links: matchedLinks
        };
        setFilteredData(newFilteredData);
        
        // 更新图表为过滤后的数据
        const chartOption = createChartOption(newFilteredData, nodePositions, layoutMode);
        setOption(chartOption);
    }, [searchTerm, graphData, nodePositions, layoutMode, createChartOption]);

    // 原有：计算节点度数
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

    // 原有：拖拽开始逻辑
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
                        fixed: !isDraggingNode,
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

    // 原有：拖拽结束逻辑
    const handleDragEnd = useCallback(() => {
        console.log('结束拖拽节点:', draggingNodeId);
        
        setIsDragging(false);
        setDraggingNodeId(null);
        
        if (chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            const currentOption = chartInstance.getOption();
            
            // 保存拖拽后节点位置
            const positions = new Map();
            const updatedNodes = currentOption.series[0].data.map(node => {
                if (node.x && node.y) {
                    positions.set(node.id, { x: node.x, y: node.y });
                } else if (nodePositions.has(node.id)) {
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
            
            // 补全未拖拽节点的位置
            updatedNodes.forEach(node => {
                if (!positions.has(node.id) && nodePositions.has(node.id)) {
                    positions.set(node.id, nodePositions.get(node.id));
                }
            });
            
            setNodePositions(positions);
            
            // 根据当前布局重新渲染
            if (layoutMode === 'grid' || layoutMode === 'circular' || layoutMode === 'radial') {
                const newOption = createChartOption(
                    { nodes: filteredData.nodes, links: filteredData.links },
                    positions,
                    'none'
                );
                
                newOption.series[0].layout = 'none';
                newOption.series[0].data = filteredData.nodes.map(node => {
                    const nodeData = {
                        ...node,
                        fixed: true,
                        draggable: true,
                        symbolSize: node.symbolSize || 30
                    };
                    
                    if (positions.has(node.id)) {
                        const pos = positions.get(node.id);
                        nodeData.x = pos.x;
                        nodeData.y = pos.y;
                    }
                    
                    return nodeData;
                });
                
                chartInstance.setOption(newOption, true);
                setOption(newOption);
            } else {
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
                
                // 轻微重新布局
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
    }, [draggingNodeId, layoutMode, filteredData, nodePositions, createChartOption]);

    // 原有：强制退出拖拽模式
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

    // 原有：切换布局模式
    const changeLayout = useCallback((newLayout) => {
        console.log('切换布局模式:', newLayout);
        
        exitDragMode();
        setLayoutMode(newLayout);
        
        if (chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            const currentOption = chartInstance.getOption();
            const currentNodes = currentOption.series[0]?.data || [];
            
            // 收集当前节点位置
            const currentPositions = new Map();
            currentNodes.forEach(node => {
                if (node.x && node.y) {
                    currentPositions.set(node.id, { x: node.x, y: node.y });
                }
            });
            
            // 计算新布局位置
            const positions = new Map();
            let hasCustomPositions = false;
            filteredData.nodes.forEach(node => {
                if (currentPositions.has(node.id)) {
                    positions.set(node.id, currentPositions.get(node.id));
                    hasCustomPositions = true;
                } else if (nodePositions.has(node.id)) {
                    positions.set(node.id, nodePositions.get(node.id));
                    hasCustomPositions = true;
                }
            });
            
            // 无自定义位置时，按布局算法生成
            if (!hasCustomPositions) {
                const degrees = calculateNodeDegrees(filteredData.nodes, filteredData.links);
                
                filteredData.nodes.forEach((node, index) => {
                    switch(newLayout) {
                        case 'circular':
                            const radius = 300;
                            const angle = (2 * Math.PI * index) / filteredData.nodes.length;
                            positions.set(node.id, {
                                x: 400 + radius * Math.cos(angle),
                                y: 300 + radius * Math.sin(angle)
                            });
                            break;
                        case 'radial':
                            const sortedNodes = [...degrees].sort((a, b) => b.degree - a.degree);
                            const nodeIndex = sortedNodes.findIndex(d => d.id === node.id);
                            const radialRadius = 200 + (nodeIndex < 5 ? 0 : (nodeIndex - 5) * 40);
                            const radialAngle = (2 * Math.PI * nodeIndex) / filteredData.nodes.length;
                            positions.set(node.id, {
                                x: 400 + radialRadius * Math.cos(radialAngle),
                                y: 300 + radialRadius * Math.sin(radialAngle)
                            });
                            break;
                        case 'grid':
                            const cols = Math.ceil(Math.sqrt(filteredData.nodes.length));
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
            
            // 应用新布局
            const newOption = createChartOption(
                { nodes: filteredData.nodes, links: filteredData.links },
                positions,
                newLayout
            );
            chartInstance.setOption(newOption, true);
            setNodePositions(positions);
            setOption(newOption);
        }
    }, [filteredData, exitDragMode, nodePositions, calculateNodeDegrees, createChartOption]);

    // 原有：重置布局
    const resetLayout = useCallback(() => {
        console.log('重置布局');
        exitDragMode();
        changeLayout(layoutMode);
    }, [layoutMode, changeLayout, exitDragMode]);

    // 原有：节点点击跳转编辑页
    const onChartClick = useCallback((params) => {
        if (params.componentType === 'series' && params.dataType === 'node') {
            const nodeId = params.data.id;
            navigate(`/kp/edit/${nodeId}`);
        }
    }, [navigate]);

    // 原有：图表事件绑定
    const onChartEvents = useMemo(() => ({
        'click': onChartClick,
        'dragend': handleDragEnd,
    }), [onChartClick, handleDragEnd]);

    // 原有：初始化图表鼠标按下事件
    useEffect(() => {
        if (chartRef.current && !loading) {
            const chartInstance = chartRef.current.getEchartsInstance();
            chartInstance.on('mousedown', function(params) {
                if (params.componentType === 'series' && params.dataType === 'node') {
                    handleDragStart(params);
                }
            });
        }
    }, [loading, handleDragStart]);

    // 原有：导出图谱数据（导出完整原始数据，不受搜索过滤影响）
    const exportGraphData = () => {
        const dataStr = JSON.stringify(graphData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        const exportFileDefaultName = `knowledge-graph-${new Date().toISOString().slice(0,10)}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    };

    // 原有：清理图表事件监听
    useEffect(() => {
        return () => {
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                chartInstance.off('mousedown');
            }
        };
    }, []);

    // 加载中状态（原有样式）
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

    // 计算过滤后节点的度数并排序（原有逻辑）
    const nodesWithDegrees = calculateNodeDegrees(filteredData.nodes, filteredData.links);
    const sortedNodes = [...nodesWithDegrees].sort((a, b) => (b.degree || 0) - (a.degree || 0));

    return (
        <div style={{ 
            padding: '20px', 
            maxWidth: '1400px', 
            margin: '0 auto',
            background: 'white',
            minHeight: '100vh'
        }}>
            {/* 头部区域：保留原有统计+新增搜索框 */}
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
                    
                    {/* 原有：统计信息（知识点数、关联数、平均关联度） */}
                    <div style={{ 
                        background: '#f8f9fa', 
                        padding: '15px', 
                        borderRadius: '10px',
                        minWidth: '200px'
                    }}>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#007bff' }}>
                                {filteredData.nodes.length}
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
                                    {filteredData.links.length}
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
                                    {Math.round(filteredData.links.length / Math.max(filteredData.nodes.length, 1) * 100) / 100}
                                </div>
                                <div style={{ color: '#6c757d', fontSize: '0.8rem' }}>平均关联度</div>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* 搜索+布局+操作按钮（集成搜索框，保留原有所有按钮） */}
                <div style={{ 
                    display: 'flex', 
                    gap: '15px', 
                    marginTop: '20px',
                    flexWrap: 'wrap'
                }}>
                    {/* 新增：搜索框 */}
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
                        {/* 新增：搜索结果数量提示 */}
                        {searchTerm && (
                            <div style={{ 
                                marginTop: 8, 
                                fontSize: 14, 
                                color: '#6c757d' 
                            }}>
                                找到 {filteredData.nodes.length} 个匹配的知识点
                            </div>
                        )}
                    </div>
                    
                    {/* 原有：布局选择器 */}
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
                    
                    {/* 原有：操作按钮（导出、重置、退出拖拽） */}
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

            {/* 原有：拖拽状态提示 */}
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

            {/* 原有：当前布局提示 */}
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

            {/* 原有：主图表区域 */}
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

            {/* 原有：重要知识点列表 + 功能特性说明 */}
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
                                        <div style={{ 
                                            fontWeight: 'bold', 
                                            // 搜索匹配项高亮
                                            color: searchTerm && node.name.toLowerCase().includes(searchTerm.toLowerCase()) 
                                                ? '#ff6b6b' 
                                                : '#333'
                                        }}>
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
                                <strong>🔍 搜索功能：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    支持按名称和内容搜索知识点，匹配结果会高亮显示（红色节点+金色边框）
                                </div>
                            </li>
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
                                <strong>🔍 智能交互：</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    鼠标悬停高亮关联，点击节点跳转到编辑页面，
                                    支持搜索过滤和拖拽调整。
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

            {/* 原有：调试信息 */}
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
                                    nodes: filteredData.nodes.map(n => ({ 
                                        name: n.name, 
                                        id: n.id.substring(0, 8),
                                        degree: nodesWithDegrees.find(nd => nd.id === n.id)?.degree || 0
                                    })),
                                    links: filteredData.links.map(l => ({ 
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
                                <li>节点总数: {filteredData.nodes.length}</li>
                                <li>边总数: {filteredData.links.length}</li>
                                <li>当前布局: {
                                    layoutMode === 'force' ? '力导向布局' :
                                    layoutMode === 'circular' ? '圆形布局' :
                                    layoutMode === 'radial' ? '辐射布局' : '网格布局'
                                }</li>
                                <li>搜索关键词: {searchTerm || '无'}</li>
                                <li>拖拽状态: {isDragging ? `正在拖拽节点: ${draggingNodeId?.substring(0, 8)}...` : '空闲'}</li>
                                <li>操作提示: {isDragging ? '点击"退出拖拽"按钮退出拖拽模式' : '可拖拽节点或切换布局模式'}</li>
                            </ul>
                            <button
                                onClick={() => {
                                    console.log('完整图谱数据:', graphData);
                                    console.log('过滤后数据:', filteredData);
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