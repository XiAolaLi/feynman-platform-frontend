// src/pages/GraphPage.jsx
import { useEffect, useState, useRef, useCallback } from 'react';
import apiClient from '../api/axios';
import ReactECharts from 'echarts-for-react';
import { useNavigate } from 'react-router-dom';

function GraphPage() {
    const [option, setOption] = useState({});
    const [loading, setLoading] = useState(true);
    const [graphStats, setGraphStats] = useState({ nodes: 0, edges: 0 });
    const [searchTerm, setSearchTerm] = useState('');
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [layoutFrozen, setLayoutFrozen] = useState(false);
    const navigate = useNavigate();
    const chartRef = useRef(null);
    const echartsRef = useRef(null);

    // 节点位置缓存
    const nodePositions = useRef(new Map());
    
    // 初始化节点位置
    const initializeNodePositions = useCallback((nodes) => {
        const positions = new Map();
        const radius = 300;
        const centerX = 500;
        const centerY = 300;
        
        nodes.forEach((node, index) => {
            const angle = (index * 2 * Math.PI) / nodes.length;
            const x = centerX + radius * Math.cos(angle);
            const y = centerY + radius * Math.sin(angle);
            positions.set(node.id, { x, y, fixed: false });
        });
        
        nodePositions.current = positions;
        return positions;
    }, []);

    // 更新图表选项
    const updateChartOption = useCallback((data) => {
        const positions = initializeNodePositions(data.nodes);
        
        const nodesWithPositions = data.nodes.map(node => {
            const pos = positions.get(node.id);
            return {
                ...node,
                ...pos,
                category: Math.floor(Math.random() * 9), // 用于颜色分组
                relations: data.links.filter(l => 
                    l.source === node.id || l.target === node.id
                ).length
            };
        });

        const chartOption = {
            backgroundColor: '#f8f9fa',
            tooltip: {
                trigger: 'item',
                formatter: function(params) {
                    if (params.dataType === 'node') {
                        const node = params.data;
                        return `
                            <div style="padding: 10px">
                                <strong>${node.name}</strong><br/>
                                <span style="color:#666">内容预览: ${node.value || '无'}</span><br/>
                                <span style="color:#666">关联数: ${node.relations || 0}</span><br/>
                                <span style="color:#666">状态: ${layoutFrozen ? '固定' : '自由'}</span>
                            </div>
                        `;
                    } else if (params.dataType === 'edge') {
                        return `
                            <div style="padding: 10px">
                                <strong>知识关联</strong><br/>
                                <span style="color:#666">类型: ${params.data.label || '引用'}</span>
                            </div>
                        `;
                    }
                }
            },
            series: [
                {
                    type: 'graph',
                    layout: 'none', // 改为无布局，使用固定位置
                    data: nodesWithPositions,
                    links: data.links,
                    roam: true,
                    draggable: true,
                    focusNodeAdjacency: true,
                    symbolSize: function(val) {
                        return val.symbolSize || 40;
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
                        color: '#999',
                        width: 1.5,
                        curveness: 0,
                        opacity: 0.6
                    },
                    emphasis: {
                        focus: 'adjacency',
                        lineStyle: {
                            width: 3,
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
                        fontSize: 11,
                        color: '#333',
                        backgroundColor: 'rgba(255,255,255,0.7)',
                        padding: [2, 5],
                        borderRadius: 3
                    },
                    categories: Array.from({length: 9}, (_, i) => ({name: `类别${i+1}`})),
                    animation: false // 关闭动画，使拖动更平滑
                }
            ]
        };
        
        setOption(chartOption);
    }, [layoutFrozen, initializeNodePositions]);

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

                updateChartOption(data);
                setLoading(false);
                
                // 初始化ECharts实例
                if (chartRef.current) {
                    echartsRef.current = chartRef.current.getEchartsInstance();
                }
            } catch (error) {
                console.error('获取图谱数据失败', error);
                setLoading(false);
            }
        };
        fetchData();
    }, [updateChartOption]);

    // 处理节点拖动结束事件
    const handleDragEnd = useCallback(() => {
        if (!echartsRef.current) return;
        
        const echartsInstance = echartsRef.current;
        const series = echartsInstance.getOption().series[0];
        
        // 更新节点位置缓存
        series.data.forEach(node => {
            if (node.x && node.y) {
                nodePositions.current.set(node.id, {
                    x: node.x,
                    y: node.y,
                    fixed: true // 标记为已固定位置
                });
            }
        });
        
        // 更新图表数据
        const newNodes = series.data.map(node => ({
            ...node,
            ...nodePositions.current.get(node.id)
        }));
        
        echartsInstance.setOption({
            series: [{
                ...series,
                data: newNodes,
                layout: 'none' // 保持无布局模式
            }]
        });
    }, []);

    // 处理图表事件
    const onChartEvents = {
        'click': (params) => {
            if (params.componentType === 'series' && params.dataType === 'node') {
                navigate(`/kp/edit/${params.data.id}`);
            }
        },
        'mouseup': handleDragEnd,
        'datazoom': () => {
            // 缩放时保持节点位置
            const positions = nodePositions.current;
            if (positions.size > 0 && echartsRef.current) {
                const instance = echartsRef.current;
                const option = instance.getOption();
                const series = option.series[0];
                
                if (series && series.data) {
                    const updatedData = series.data.map(node => {
                        const pos = positions.get(node.id);
                        return pos ? { ...node, x: pos.x, y: pos.y } : node;
                    });
                    
                    instance.setOption({
                        series: [{
                            ...series,
                            data: updatedData
                        }]
                    }, false);
                }
            }
        }
    };

    // 计算节点度数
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

    // 导出数据
    const exportGraphData = () => {
        const dataStr = JSON.stringify(graphData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        const exportFileDefaultName = `knowledge-graph-${new Date().toISOString().slice(0,10)}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    };

    // 重新布局
    const handleRelayout = () => {
        const positions = initializeNodePositions(graphData.nodes);
        const updatedData = graphData.nodes.map(node => {
            const pos = positions.get(node.id);
            return {
                ...node,
                ...pos,
                fixed: false
            };
        });
        
        if (echartsRef.current) {
            echartsRef.current.setOption({
                series: [{
                    data: updatedData,
                    layout: 'none'
                }]
            });
        }
        
        setLayoutFrozen(false);
    };

    // 固定/解冻布局
    const toggleLayoutFreeze = () => {
        setLayoutFrozen(!layoutFrozen);
        if (echartsRef.current) {
            const instance = echartsRef.current;
            const option = instance.getOption();
            const series = option.series[0];
            
            const updatedData = series.data.map(node => ({
                ...node,
                fixed: !layoutFrozen // 切换固定状态
            }));
            
            instance.setOption({
                series: [{
                    ...series,
                    data: updatedData,
                    layout: 'none'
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
                            可视化展示知识点之间的引用关系。点击节点可进行编辑，拖拽单个节点不会影响其他节点。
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
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: layoutFrozen ? '#ff6b6b' : '#6c757d' }}>
                                    {layoutFrozen ? '🔒' : '🔓'}
                                </div>
                                <div style={{ color: '#6c757d', fontSize: '0.8rem' }}>
                                    {layoutFrozen ? '已锁定' : '可拖动'}
                                </div>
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
                        onClick={toggleLayoutFreeze}
                        style={{
                            padding: '12px 20px',
                            background: layoutFrozen ? '#28a745' : '#ffc107',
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
                        {layoutFrozen ? '🔓 解锁布局' : '🔒 锁定布局'}
                    </button>
                    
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
                        🌀 重新布局
                    </button>
                    
                    <button
                        onClick={exportGraphData}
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
                        📥 导出数据
                    </button>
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
                    opts={{ 
                        renderer: 'canvas',
                        devicePixelRatio: 2 // 高清显示
                    }}
                />
            </div>

            {/* 操作说明 */}
            <div style={{ 
                background: '#f8f9fa', 
                padding: '15px', 
                borderRadius: '10px',
                marginBottom: '20px'
            }}>
                <h3 style={{ 
                    marginTop: 0, 
                    color: '#495057',
                    borderBottom: '2px solid #28a745',
                    paddingBottom: '10px'
                }}>
                    🎮 操作指南
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                            <span style={{ 
                                background: '#007bff', 
                                color: 'white',
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: '10px'
                            }}>1</span>
                            <strong>节点拖动</strong>
                        </div>
                        <p style={{ color: '#666', margin: '5px 0 0 38px', lineHeight: '1.5' }}>
                            鼠标按住节点可以单独拖动，不会影响其他节点位置。
                        </p>
                    </div>
                    
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                            <span style={{ 
                                background: '#28a745', 
                                color: 'white',
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: '10px'
                            }}>2</span>
                            <strong>布局锁定</strong>
                        </div>
                        <p style={{ color: '#666', margin: '5px 0 0 38px', lineHeight: '1.5' }}>
                            点击"锁定布局"按钮可以固定所有节点位置，防止意外拖动。
                        </p>
                    </div>
                    
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                            <span style={{ 
                                background: '#ff6b6b', 
                                color: 'white',
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: '10px'
                            }}>3</span>
                            <strong>画布操作</strong>
                        </div>
                        <p style={{ color: '#666', margin: '5px 0 0 38px', lineHeight: '1.5' }}>
                            按住鼠标左键拖动可以平移画布，滚动鼠标滚轮可以缩放。
                        </p>
                    </div>
                    
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                            <span style={{ 
                                background: '#9a60b4', 
                                color: 'white',
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: '10px'
                            }}>4</span>
                            <strong>关系查看</strong>
                        </div>
                        <p style={{ color: '#666', margin: '5px 0 0 38px', lineHeight: '1.5' }}>
                            悬停在节点上可以高亮显示关联的节点和边，点击节点可以跳转到编辑页面。
                        </p>
                    </div>
                </div>
            </div>

            {/* 节点列表 */}
            <div style={{ 
                background: '#f8f9fa', 
                padding: '20px', 
                borderRadius: '10px'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <h3 style={{ 
                        margin: 0, 
                        color: '#495057',
                        borderBottom: '2px solid #007bff',
                        paddingBottom: '10px',
                        flex: 1
                    }}>
                        📊 知识点列表（按关联度排序）
                    </h3>
                    <span style={{ 
                        background: '#007bff', 
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.9rem'
                    }}>
                        共 {sortedNodes.length} 个知识点
                    </span>
                </div>
                <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
                    gap: '15px',
                    maxHeight: '400px',
                    overflowY: 'auto',
                    padding: '10px'
                }}>
                    {sortedNodes.map((node, index) => (
                        <div 
                            key={node.id}
                            onClick={() => navigate(`/kp/edit/${node.id}`)}
                            style={{
                                padding: '15px',
                                background: 'white',
                                border: '2px solid #e9ecef',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                position: 'relative'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#f0f8ff';
                                e.currentTarget.style.borderColor = '#007bff';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,123,255,0.15)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'white';
                                e.currentTarget.style.borderColor = '#e9ecef';
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <div style={{ 
                                        display: 'flex', 
                                        alignItems: 'center',
                                        marginBottom: '8px'
                                    }}>
                                        <span style={{
                                            background: '#6c757d',
                                            color: 'white',
                                            width: '24px',
                                            height: '24px',
                                            borderRadius: '50%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '0.8rem',
                                            fontWeight: 'bold',
                                            marginRight: '10px'
                                        }}>
                                            {index + 1}
                                        </span>
                                        <div style={{ 
                                            fontWeight: 'bold', 
                                            color: '#333',
                                            fontSize: '1.1rem'
                                        }}>
                                            {node.name}
                                        </div>
                                    </div>
                                    <div style={{ 
                                        fontSize: '0.9rem', 
                                        color: '#6c757d',
                                        marginLeft: '34px',
                                        lineHeight: '1.4'
                                    }}>
                                        {node.value?.substring(0, 80) || '暂无内容预览'}...
                                    </div>
                                </div>
                                <div style={{
                                    background: '#007bff',
                                    color: 'white',
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    fontSize: '0.85rem',
                                    fontWeight: 'bold',
                                    minWidth: '60px',
                                    textAlign: 'center'
                                }}>
                                    {node.degree} 关联
                                </div>
                            </div>
                            <div style={{ 
                                display: 'flex', 
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginTop: '15px',
                                paddingTop: '10px',
                                borderTop: '1px solid #f0f0f0'
                            }}>
                                <span style={{ 
                                    fontSize: '0.8rem', 
                                    color: '#999',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '5px'
                                }}>
                                    📏 {(node.contentLength || 0)} 字
                                </span>
                                <span style={{ 
                                    fontSize: '0.8rem', 
                                    color: '#999',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '5px'
                                }}>
                                    ⚡ {Math.round(node.symbolSize || 30)} 像素
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default GraphPage;