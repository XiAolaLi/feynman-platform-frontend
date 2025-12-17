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
    const [layoutType, setLayoutType] = useState('conservative');
    const [isDragging, setIsDragging] = useState(false);
    const [draggedNodeId, setDraggedNodeId] = useState(null);
    // 新增状态跟踪布局是否稳定
    const [layoutStable, setLayoutStable] = useState(false);
    
    const navigate = useNavigate();
    const chartRef = useRef(null);
    // 用于跟踪布局稳定的计时器
    const stableTimerRef = useRef(null);

    // 计算节点之间的连接关系
    const getConnectedNodes = useCallback((nodeId) => {
        const connected = new Set();
        graphData.links.forEach(link => {
            if (link.source === nodeId) {
                connected.add(link.target);
            }
            if (link.target === nodeId) {
                connected.add(link.source);
            }
        });
        return Array.from(connected);
    }, [graphData.links]);

    // 根据布局类型获取力参数 - 调整参数使布局更稳定
    const getForceConfig = (isDraggingNode = false) => {
        if (isDraggingNode) {
            // 拖动时的力参数
            return {
                repulsion: 800,
                edgeLength: 100,
                gravity: 0.4,
                friction: 0.95, // 更高的摩擦系数
                layoutAnimation: false
            };
        }
        
        if (layoutType === 'conservative') {
            return {
                repulsion: 200,
                edgeLength: 120,
                gravity: 0.5, // 增加重力使布局更快稳定
                friction: 0.98, // 更高的摩擦系数，减少弹动
                // 新增参数帮助布局稳定
                edgeSymbol: ['none', 'arrow'],
                edgeSymbolSize: [4, 10],
                edgeLabel: {
                    fontSize: 12
                }
            };
        } else {
            return {
                repulsion: 800,
                edgeLength: 50,
                gravity: 0.1, // 适当增加重力
                friction: 0.98, // 更高的摩擦系数
                // 新增参数帮助布局稳定
                edgeSymbol: ['none', 'arrow'],
                edgeSymbolSize: [4, 10],
                edgeLabel: {
                    fontSize: 12
                }
            };
        }
    };

    // 更新图表选项
    const updateChartOption = useCallback((data, forceConfig, draggingNodeId = null) => {
        const connectedNodeIds = draggingNodeId ? getConnectedNodes(draggingNodeId) : [];
        
        // 拖动时使用无布局模式，否则使用力引导布局
        const useForceLayout = !draggingNodeId;
        
        // 为节点计算位置（拖动时保持当前位置）
        const positionedNodes = data.nodes.map((node) => {
            const baseNode = {
                ...node,
                // 拖动时固定关联节点
                fixed: draggingNodeId && connectedNodeIds.includes(node.id)
            };
            
            // 无布局模式下保持节点当前位置或使用已有位置
            if (!useForceLayout) {
                return {
                    ...baseNode,
                    // 保留当前位置，没有则使用已存储的位置或默认位置
                    x: node.x !== undefined ? node.x : node.fx,
                    y: node.y !== undefined ? node.y : node.fy,
                    // 清除力引导相关的固定属性，避免冲突
                    fx: undefined,
                    fy: undefined
                };
            }
            
            // 布局稳定后固定节点位置
            if (layoutStable && !draggingNodeId) {
                return {
                    ...baseNode,
                    fx: node.x,
                    fy: node.y
                };
            }
            
            // 力引导模式下使用固定位置属性
            return {
                ...baseNode,
                fx: draggingNodeId && connectedNodeIds.includes(node.id) ? node.x : node.fx,
                fy: draggingNodeId && connectedNodeIds.includes(node.id) ? node.y : node.fy
            };
        });
        
        const chartOption = {
            backgroundColor: '#f8f9fa',
            tooltip: {
                // 保持原有配置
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
                    layout: useForceLayout ? 'force' : 'none', // 拖动时使用无布局
                    data: positionedNodes,
                    links: data.links,
                    roam: true,
                    draggable: true,
                    focusNodeAdjacency: true,
                    symbolSize: function(val) {
                        return val.symbolSize || 30;
                    },
                    itemStyle: {
                        // 保持原有配置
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
                        // 保持原有配置
                        color: '#c1c1c1',
                        width: 2,
                        curveness: 0.2,
                        opacity: 0.8
                    },
                    emphasis: {
                        // 保持原有配置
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
                    force: useForceLayout ? {
                        ...forceConfig,
                        layoutAnimation: false, // 禁用布局动画减少抖动
                        // 新增参数：迭代次数限制，防止无限计算
                        iterations: 100,
                        // 物理模拟的时间步长，较小的值会使布局更稳定
                        timestep: 0.5
                    } : undefined,
                    // 只有在拖动或布局不稳定时启用动画
                    animation: useForceLayout && !layoutStable,
                    animationDuration: 500,
                    animationEasing: 'cubicOut'
                }
            ]
        };
        
        return chartOption;
    }, [getConnectedNodes, layoutStable]);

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

                // 重置布局稳定状态
                setLayoutStable(false);
                
                // 使用当前的布局类型创建图表选项
                const forceConfig = getForceConfig();
                const chartOption = updateChartOption(data, forceConfig);
                setOption(chartOption);
                setLoading(false);

                // 设置计时器，一段时间后标记布局为稳定
                if (stableTimerRef.current) {
                    clearTimeout(stableTimerRef.current);
                }
                stableTimerRef.current = setTimeout(() => {
                    setLayoutStable(true);
                }, 3000); // 3秒后认为布局稳定
            } catch (error) {
                console.error('获取图谱数据失败', error);
                setLoading(false);
            }
        };
        fetchData();

        // 清理函数
        return () => {
            if (stableTimerRef.current) {
                clearTimeout(stableTimerRef.current);
            }
        };
    }, [updateChartOption]);

    // 当布局类型改变时，更新图表选项
    useEffect(() => {
        if (graphData.nodes.length > 0 && !isDragging) {
            // 布局改变时重置稳定状态
            setLayoutStable(false);
            
            const forceConfig = getForceConfig();
            const newOption = updateChartOption(graphData, forceConfig);
            setOption(newOption);
            
            // 强制图表重新渲染
            if (chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                chartInstance.setOption(newOption, true);
            }

            // 重新设置稳定计时器
            if (stableTimerRef.current) {
                clearTimeout(stableTimerRef.current);
            }
            stableTimerRef.current = setTimeout(() => {
                setLayoutStable(true);
            }, 3000);
        }
    }, [layoutType, graphData, isDragging, updateChartOption]);

    // 搜索过滤函数 (保持不变)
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

    const onChartClick = (params) => {
        if (params.componentType === 'series' && params.dataType === 'node') {
            const nodeId = params.data.id;
            navigate(`/kp/edit/${nodeId}`);
        }
    };

    // 图表事件处理
    const onChartEvents = {
        'click': onChartClick,
        'mouseover': function(params) {
            console.log('鼠标悬停:', params);
        },
        'mousedown': function(params) {
            if (params.dataType === 'node') {
                const nodeId = params.data.id;
                setIsDragging(true);
                setDraggedNodeId(nodeId);
                // 拖动时重置稳定状态
                setLayoutStable(false);
                
                // 更新图表选项，固定关联节点
                const forceConfig = getForceConfig(true);
                const newOption = updateChartOption(graphData, forceConfig, nodeId);
                setOption(newOption);
                
                if (chartRef.current) {
                    const chartInstance = chartRef.current.getEchartsInstance();
                    chartInstance.setOption(newOption, true);
                }
            }
        },
        'mouseup': function() {
            if (isDragging) {
                setIsDragging(false);
                setDraggedNodeId(null);
                // 拖动结束后重置稳定状态
                setLayoutStable(false);
                
                // 恢复原始图表选项
                const forceConfig = getForceConfig();
                const originalOption = updateChartOption(graphData, forceConfig);
                setOption(originalOption);
                
                if (chartRef.current) {
                    const chartInstance = chartRef.current.getEchartsInstance();
                    chartInstance.setOption(originalOption, true);
                }

                // 重新设置稳定计时器
                if (stableTimerRef.current) {
                    clearTimeout(stableTimerRef.current);
                }
                stableTimerRef.current = setTimeout(() => {
                    setLayoutStable(true);
                }, 3000);
            }
        },
        // 监听力导向布局更新事件
        'forceUpdate': function() {
            // 布局更新时如果已经稳定，则重新固定节点位置
            if (layoutStable && !isDragging && chartRef.current) {
                const chartInstance = chartRef.current.getEchartsInstance();
                const option = chartInstance.getOption();
                if (option.series && option.series[0] && option.series[0].data) {
                    // 固定所有节点位置
                    option.series[0].data.forEach(node => {
                        node.fx = node.x;
                        node.fy = node.y;
                    });
                    chartInstance.setOption(option, true);
                }
            }
        }
    };

    // 计算节点度数函数 (保持不变)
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

    // 导出图谱数据 (保持不变)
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
        setLayoutType('conservative');
        // 重置布局时取消稳定状态
        setLayoutStable(false);
        
        if (chartRef.current) {
            const chartInstance = chartRef.current.getEchartsInstance();
            chartInstance.clear();
            
            // 重新设置选项
            const forceConfig = getForceConfig();
            const newOption = updateChartOption(graphData, forceConfig);
            chartInstance.setOption(newOption, true);
        }

        // 重新设置稳定计时器
        if (stableTimerRef.current) {
            clearTimeout(stableTimerRef.current);
        }
        stableTimerRef.current = setTimeout(() => {
            setLayoutStable(true);
        }, 3000);
    };

    // 加载状态 (保持不变)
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

    // 节点处理和渲染 (保持不变)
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
                            可视化展示知识点之间的引用关系。点击节点可进行编辑，拖拽画布可查看不同区域。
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
                    
                    {/* 布局切换按钮 */}
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                            onClick={() => setLayoutType('conservative')}
                            style={{
                                padding: '12px 20px',
                                background: layoutType === 'conservative' ? '#007bff' : '#6c757d',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontWeight: layoutType === 'conservative' ? 'bold' : 'normal'
                            }}
                        >
                            📏 保守布局
                            <span style={{ fontSize: '0.8rem', opacity: 0.9 }}>(显示所有节点)</span>
                        </button>
                        <button
                            onClick={() => setLayoutType('separated')}
                            style={{
                                padding: '12px 20px',
                                background: layoutType === 'separated' ? '#007bff' : '#6c757d',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontWeight: layoutType === 'separated' ? 'bold' : 'normal'
                            }}
                        >
                            🎯 分离布局
                            <span style={{ fontSize: '0.8rem', opacity: 0.9 }}>(拖动时独立)</span>
                        </button>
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
                            background: '#ffc107',
                            color: '#212529',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontWeight: 'bold'
                        }}
                    >
                        🔄 重置布局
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
                
                {/* 布局说明 */}
                <div style={{ 
                    marginTop: '15px', 
                    padding: '10px 15px',
                    background: '#f0f8ff',
                    borderRadius: '6px',
                    borderLeft: '4px solid #007bff',
                    fontSize: '0.9rem',
                    color: '#495057'
                }}>
                    <strong>当前布局:</strong> {layoutType === 'conservative' 
                        ? '保守布局 - 确保所有节点可见，适合整体查看' 
                        : '分离布局 - 节点更独立，拖动时非连接节点受影响小，适合局部调整'}
                    {isDragging && (
                        <div style={{ marginTop: '5px', color: '#28a745' }}>
                            🎯 正在拖动节点，关联节点已被固定
                        </div>
                    )}
                    {layoutStable && !isDragging && (
                        <div style={{ marginTop: '5px', color: '#28a745' }}>
                            ✅ 布局已稳定
                        </div>
                    )}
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

            {/* 节点列表和说明 (保持不变) */}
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
                            📝 使用说明
                        </h3>
                        <ul style={{ 
                            listStyleType: 'none', 
                            padding: 0,
                            margin: 0
                        }}>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🔍 交互操作:</strong>
                                <ul style={{ margin: '5px 0 0 20px', color: '#666' }}>
                                    <li>拖拽画布：鼠标左键按住拖动</li>
                                    <li>缩放图谱：鼠标滚轮或触控板手势</li>
                                    <li>悬停节点：查看详细信息</li>
                                    <li>点击节点：跳转到知识点编辑页</li>
                                    <li>拖动节点：拖动时，有关联的节点保持不动</li>
                                </ul>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🎯 布局模式:</strong>
                                <ul style={{ margin: '5px 0 0 20px', color: '#666' }}>
                                    <li>保守布局：显示所有节点，适合整体查看</li>
                                    <li>分离布局：节点更独立，拖动时非连接节点受影响小</li>
                                </ul>
                            </li>
                            <li style={{ padding: '10px 0', borderBottom: '1px solid #e9ecef' }}>
                                <strong>🧠 关系检测:</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    系统会自动检测知识点内容中是否包含其他知识点的标题。
                                    例如：如果"计算机网络"的内容中提到了"操作系统"，
                                    就会建立从"计算机网络"到"操作系统"的关联。
                                </div>
                            </li>
                            <li style={{ padding: '10px 0' }}>
                                <strong>💡 创建关联:</strong>
                                <div style={{ color: '#666', marginTop: '5px' }}>
                                    在编辑知识点时，如果在内容中提到其他知识点，
                                    系统会自动建立关联。关联越多，知识网络越丰富。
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
                                <li>密度: {(graphStats.edges / (graphStats.nodes * (graphStats.nodes - 1)) * 100 || 0).toFixed(2)}%</li>
                                <li>最大关联度: {Math.max(...sortedNodes.map(n => n.degree || 0))}</li>
                                <li>当前布局: {layoutType}</li>
                                <li>是否正在拖动: {isDragging ? '是' : '否'}</li>
                                <li>拖动节点ID: {draggedNodeId ? draggedNodeId.substring(0, 8) + '...' : '无'}</li>
                                <li>布局是否稳定: {layoutStable ? '是' : '否'}</li>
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