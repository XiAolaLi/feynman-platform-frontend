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
  const [isDragging, setIsDragging] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState(null);
  const [originalLinks, setOriginalLinks] = useState([]);
  const [nodePositions, setNodePositions] = useState(new Map());
  const [layoutMode, setLayoutMode] = useState('force');
  const webSocketRef = useRef(null); // WebSocket实例
  const reconnectTimeoutRef = useRef(null); // 断线重连定时器

  // 1. 初始化WebSocket（接收3D视图的新增连线）
  const initWebSocket = useCallback(() => {
    // 关闭现有连接
    if (webSocketRef.current) {
      webSocketRef.current.close();
    }

    // 创建新连接
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/graph-sync`;
    const ws = new WebSocket(wsUrl);

    // 连接成功
    ws.onopen = () => {
      console.log('WebSocket连接成功（GraphPage）');
      setLoading(prev => prev ? false : prev); // 若已加载完成，保持false
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    // 接收消息（核心：处理新增连线）
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      console.log('GraphPage收到WebSocket消息:', message);

      // 仅处理新增连线消息
      if (message.type === 'ADD_LINK' && message.data) {
        const newLink = message.data;
        // 更新本地数据（避免重复添加）
        setGraphData(prev => {
          const linkExists = prev.links.some(link => 
            (link.source === newLink.source && link.target === newLink.target) ||
            (link.source === newLink.target && link.target === newLink.source)
          );
          if (linkExists) return prev;

          const updatedLinks = [...prev.links, newLink];
          // 更新统计信息
          setGraphStats({
            nodes: prev.nodes.length,
            edges: updatedLinks.length
          });
          // 更新原始链接（用于拖拽等逻辑）
          setOriginalLinks(updatedLinks);
          // 重新创建图表配置
          const positions = nodePositions;
          const newChartOption = createChartOption({ nodes: prev.nodes, links: updatedLinks }, positions, layoutMode);
          setOption(newChartOption);
          return { ...prev, links: updatedLinks };
        });
        console.log('GraphPage已同步新增连线:', newLink);
      }
    };

    // 连接关闭（自动重连）
    ws.onclose = (event) => {
      console.log('WebSocket连接关闭，正在重连...', event.code, event.reason);
      if (!reconnectTimeoutRef.current) {
        reconnectTimeoutRef.current = setTimeout(initWebSocket, 3000);
      }
    };

    // 连接错误
    ws.onerror = (error) => {
      console.error('WebSocket错误:', error);
      ws.close();
    };

    webSocketRef.current = ws;
  }, [createChartOption, layoutMode, nodePositions]);

  // 2. 组件挂载/卸载处理WebSocket和数据初始化
  useEffect(() => {
    // 初始化WebSocket
    initWebSocket();

    // 初始化数据（仅首次加载）
    const fetchData = async () => {
      try {
        const response = await apiClient.get('/graph/knowledge-map');
        const data = response.data;
        console.log('知识图谱初始数据:', data);
        
        setGraphData(data);
        setGraphStats({
          nodes: data.nodes.length,
          edges: data.links.length
        });
        setOriginalLinks(data.links);
        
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
        console.error('获取图谱初始数据失败', error);
        setLoading(false);
      }
    };

    fetchData();

    // 组件卸载时清理
    return () => {
      if (webSocketRef.current) {
        webSocketRef.current.close();
        webSocketRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (chartRef.current) {
        const chartInstance = chartRef.current.getEchartsInstance();
        chartInstance.off('mousedown');
      }
    };
  }, [initWebSocket]);

  // 3. 计算节点度数（不变）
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

  // 4. 创建图表配置（不变）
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
                内容预览: ${params.data.value || '无'}</br>
                关联数: ${params.data.degree || 0}<br/>
                大小: ${Math.round(params.data.symbolSize || 30)}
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
  }, []);

  // 5. 拖拽相关逻辑（不变）
  const handleDragStart = useCallback((params) => {
    if (params.componentType === 'series' && params.dataType === 'node') {
      const nodeId = params.data.id;
      setDraggingNodeId(nodeId);
      setIsDragging(true);
      
      if (chartRef.current) {
        const chartInstance = chartRef.current.getEchartsInstance();
        const currentOption = chartInstance.getOption();
        const connectedNodeIds = new Set([nodeId]);
        originalLinks.forEach(link => {
          if (link.source === nodeId) connectedNodeIds.add(link.target);
          if (link.target === nodeId) connectedNodeIds.add(link.source);
        });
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
        chartInstance.setOption({
          series: [{
            ...currentOption.series[0],
            data: updatedNodes
          }]
        }, false);
      }
    }
  }, [originalLinks]);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
    setDraggingNodeId(null);
    
    if (chartRef.current) {
      const chartInstance = chartRef.current.getEchartsInstance();
      const currentOption = chartInstance.getOption();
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
      updatedNodes.forEach(node => {
        if (!positions.has(node.id) && nodePositions.has(node.id)) {
          positions.set(node.id, nodePositions.get(node.id));
        }
      });
      setNodePositions(positions);
      
      if (layoutMode === 'grid' || layoutMode === 'circular' || layoutMode === 'radial') {
        const newOption = createChartOption(
          { nodes: graphData.nodes, links: originalLinks },
          positions,
          'none'
        );
        newOption.series[0].layout = 'none';
        newOption.series[0].data = graphData.nodes.map(node => {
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
  }, [draggingNodeId, layoutMode, originalLinks, nodePositions, graphData, createChartOption]);

  const exitDragMode = useCallback(() => {
    setIsDragging(false);
    setDraggingNodeId(null);
    
    if (chartRef.current) {
      const chartInstance = chartRef.current.getEchartsInstance();
      const currentOption = chartInstance.getOption();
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

  // 6. 布局切换（不变）
  const changeLayout = useCallback((newLayout) => {
    exitDragMode();
    setLayoutMode(newLayout);
    
    if (chartRef.current) {
      const chartInstance = chartRef.current.getEchartsInstance();
      const currentOption = chartInstance.getOption();
      const currentNodes = currentOption.series[0]?.data || [];
      const currentPositions = new Map();
      currentNodes.forEach(node => {
        if (node.x && node.y) {
          currentPositions.set(node.id, { x: node.x, y: node.y });
        }
      });
      const positions = new Map();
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
      const newOption = createChartOption(
        { nodes: graphData.nodes, links: originalLinks },
        positions,
        newLayout
      );
      chartInstance.setOption(newOption, true);
      setNodePositions(positions);
      setOption(newOption);
    }
  }, [graphData, exitDragMode, nodePositions, originalLinks, calculateNodeDegrees, createChartOption]);

  // 7. 重置布局（不变）
  const resetLayout = useCallback(() => {
    exitDragMode();
    changeLayout(layoutMode);
  }, [layoutMode, changeLayout, exitDragMode]);

  // 8. 节点点击跳转（不变）
  const onChartClick = useCallback((params) => {
    if (params.componentType === 'series' && params.dataType === 'node') {
      const nodeId = params.data.id;
      navigate(`/kp/edit/${nodeId}`);
    }
  }, [navigate]);

  // 9. 图表事件（不变）
  const onChartEvents = useMemo(() => ({
    'click': onChartClick,
    'dragend': handleDragEnd,
  }), [onChartClick, handleDragEnd]);

  // 10. 初始化图表事件（不变）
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

  // 11. 导出数据（不变）
  const exportGraphData = () => {
    const dataStr = JSON.stringify(graphData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `knowledge-graph-${new Date().toISOString().slice(0,10)}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // 加载状态（不变）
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
        <p style={{ color: '#868e96' }}>请稍候，正在连接WebSocket并同步数据</p>
      </div>
    );
  }

  const nodesWithDegrees = calculateNodeDegrees(graphData.nodes, graphData.links);
  const sortedNodes = [...nodesWithDegrees].sort((a, b) => (b.degree || 0) - (a.degree || 0));

  // 界面渲染（不变）
  return (
    <div style={{ 
      padding: '20px', 
      maxWidth: '1400px', 
      margin: '0 auto',
      background: 'white',
      minHeight: '100vh'
    }}>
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
              maxWidth: '80            %',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              共 {graphStats.nodes} 个知识点，{graphStats.edges} 条关联关系
            </p>
          </div>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="搜索知识点..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  padding: '10px 15px 10px 35px',
                  borderRadius: '20px',
                  border: '1px solid #e9ecef',
                  outline: 'none',
                  width: '250px',
                  fontSize: '14px'
                }}
              />
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                fill="currentColor"
                className="bi bi-search"
                viewBox="0 0 16 16"
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#868e96'
                }}
              >
                <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z" />
              </svg>
            </div>
            <button
              onClick={exportGraphData}
              style={{
                padding: '10px 20px',
                borderRadius: '20px',
                border: 'none',
                background: '#667eea',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                fill="currentColor"
                className="bi bi-download"
                viewBox="0 0 16 16"
              >
                <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
                <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
              </svg>
              导出数据
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
          <button
            onClick={() => changeLayout('force')}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: layoutMode === 'force' ? '1px solid #667eea' : '1px solid #e9ecef',
              background: layoutMode === 'force' ? '#667eea' : 'white',
              color: layoutMode === 'force' ? 'white' : '#333',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            力导向布局
          </button>
          <button
            onClick={() => changeLayout('circular')}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: layoutMode === 'circular' ? '1px solid #667eea' : '1px solid #e9ecef',
              background: layoutMode === 'circular' ? '#667eea' : 'white',
              color: layoutMode === 'circular' ? 'white' : '#333',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            环形布局
          </button>
          <button
            onClick={() => changeLayout('radial')}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: layoutMode === 'radial' ? '1px solid #667eea' : '1px solid #e9ecef',
              background: layoutMode === 'radial' ? '#667eea' : 'white',
              color: layoutMode === 'radial' ? 'white' : '#333',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            辐射布局
          </button>
          <button
            onClick={() => changeLayout('grid')}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: layoutMode === 'grid' ? '1px solid #667eea' : '1px solid #e9ecef',
              background: layoutMode === 'grid' ? '#667eea' : 'white',
              color: layoutMode === 'grid' ? 'white' : '#333',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            网格布局
          </button>
          <button
            onClick={resetLayout}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid #ff6b6b',
              background: 'white',
              color: '#ff6b6b',
              cursor: 'pointer',
              fontSize: '14px',
              marginLeft: '10px'
            }}
          >
            重置布局
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px', minHeight: '600px' }}>
        <div style={{ flex: 1, borderRadius: '12px', boxShadow: '0 2px 15px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
          <ReactECharts
            ref={chartRef}
            option={option}
            style={{ width: '100%', height: '600px' }}
            events={onChartEvents}
          />
        </div>

        <div style={{ width: '300px', borderRadius: '12px', boxShadow: '0 2px 15px rgba(0,0,0,0.05)', padding: '20px', maxHeight: '600px', overflowY: 'auto' }}>
          <h3 style={{ margin: '0 0 15px 0', color: '#333', fontSize: '1.2rem' }}>
            知识点列表（按关联数排序）
          </h3>
          {sortedNodes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#868e96' }}>
              <p>暂无知识点数据</p>
            </div>
          ) : (
            sortedNodes
              .filter(node => node.name.toLowerCase().includes(searchTerm.toLowerCase()))
              .map(node => (
                <div
                  key={node.id}
                  onClick={() => navigate(`/kp/edit/${node.id}`)}
                  style={{
                    padding: '12px 15px',
                    borderRadius: '8px',
                    background: '#f8f9fa',
                    marginBottom: '10px',
                    cursor: 'pointer',
                    borderLeft: `4px solid ${node.color || '#667eea'}`
                  }}
                >
                  <div style={{ fontWeight: 'bold', color: '#333', marginBottom: '5px' }}>
                    {node.name}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#666' }}>
                    <span>关联数：{node.degree || 0}</span>
                    <span>ID：{node.id.slice(0, 8)}...</span>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
}

export default GraphPage;