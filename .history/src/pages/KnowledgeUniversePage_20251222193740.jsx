// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
  const mountRef = useRef(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [colorMode, setColorMode] = useState('dark');
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [linkSource, setLinkSource] = useState(null);
  const navigate = useNavigate();
  const labelObjects = useRef(new Map());
  const webSocketRef = useRef(null); // WebSocket实例
  const reconnectTimeoutRef = useRef(null); // 断线重连定时器

  // 1. 初始化WebSocket连接
  const initWebSocket = useCallback(() => {
    // 关闭现有连接
    if (webSocketRef.current) {
      webSocketRef.current.close();
    }

    // 创建新连接（根据环境切换ws/wss）
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/graph-sync`;
    const ws = new WebSocket(wsUrl);

    // 连接成功
    ws.onopen = () => {
      console.log('WebSocket连接成功（3D宇宙）');
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    // 接收消息（无需处理，仅发送新增连线）
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('3D宇宙收到WebSocket消息:', data);
      // 若需双向同步，可在此处理其他页面发送的消息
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
  }, []);

  // 2. 组件挂载时初始化WebSocket，卸载时关闭
  useEffect(() => {
    initWebSocket();
    return () => {
      if (webSocketRef.current) {
        webSocketRef.current.close();
        webSocketRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [initWebSocket]);

  // 3. 数据获取（不变，仅初始化用）
  useEffect(() => {
    const controller = new AbortController();
    apiClient.get('/knowledge-points', { signal: controller.signal })
      .then(res => {
        const data = res.data || [];
        const formattedData = {
          nodes: data.map(kp => ({ id: kp._id, name: kp.title, content: kp.content })),
          links: generateDefaultLinks(data)
        };
        setGraphData(formattedData);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message || '数据加载失败，使用模拟数据');
        const mockNodes = Array.from({ length: 15 }, (_, i) => ({
          id: `kp_${i}`,
          name: `知识点${i + 1}`,
          content: `知识点${i + 1}的详细说明`
        }));
        setGraphData({
          nodes: mockNodes,
          links: generateDefaultLinks(mockNodes)
        });
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  // 生成默认关联（简化逻辑）
  const generateDefaultLinks = (nodes) => {
    const links = [];
    nodes.forEach((node, i) => {
      const targetIdx = (i + 1) % nodes.length;
      links.push({ source: node.id, target: nodes[targetIdx].id });
    });
    return links;
  };

  // 4. 颜色配置（不变）
  const getColorConfig = () => {
    const nodeColors = [
      0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xff9a76,
      0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0,
      0x9d4edd, 0x4cc9f0, 0x4361ee, 0x3a0ca3, 0x7209b7
    ];
    return colorMode === 'light' 
      ? {
          bg: 0xfff5e6,
          ambientLight: 0xffffff,
          nodeColors,
          lineColor: 0xff7b54,
          highlight: 0xff0000
        }
      : {
          bg: 0x0a0a2a,
          ambientLight: 0x4444ff,
          nodeColors,
          lineColor: 0x4488ff,
          highlight: 0xffd700
        };
  };

  // 5. 创建节点标题标签（不变）
  const createNodeLabel = useCallback((nodeName, isDarkMode) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontSize = 14;
    ctx.font = `bold ${fontSize}px "Microsoft YaHei", sans-serif`;
    
    const textWidth = ctx.measureText(nodeName).width;
    canvas.width = textWidth + 20;
    canvas.height = fontSize + 10;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = isDarkMode ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = isDarkMode ? '#fff' : '#333';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nodeName, canvas.width / 2, canvas.height / 2);
    
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(canvas.width / 50, canvas.height / 50, 1);
    return { sprite, material, canvas };
  }, []);

  // 6. Three.js 核心渲染逻辑（新增：WebSocket发送消息）
  useEffect(() => {
    if (graphData.nodes.length === 0 || loading) return;
    if (mountRef.current?.children.length > 0) return;

    const colorConfig = getColorConfig();
    const isDarkMode = colorMode === 'dark';
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(colorConfig.bg);
    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
    camera.position.set(0, 20, 40);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = true;
    controls.enableRotate = true;
    controls.enableZoom = true;

    // 光照
    const ambientLight = new THREE.AmbientLight(colorConfig.ambientLight, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
    directionalLight.position.set(10, 20, 15);
    scene.add(directionalLight);

    // 核心对象存储
    const nodeObjects = new Map();
    const spheres = [];
    const lines = [];
    const materials = [];
    const labels = [];

    // 创建节点
    const sphereGeo = new THREE.SphereGeometry(1.5, 32, 32);
    graphData.nodes.forEach((node, index) => {
      const color = colorConfig.nodeColors[index % colorConfig.nodeColors.length];
      const material = new THREE.MeshStandardMaterial({
        color,
        metalness: isDarkMode ? 0.8 : 0.3,
        roughness: isDarkMode ? 0.2 : 0.6,
        emissive: 0x000000,
        emissiveIntensity: 0
      });
      materials.push(material);

      const sphere = new THREE.Mesh(sphereGeo, material);
      const angle = (Math.PI * 2 * index) / graphData.nodes.length;
      sphere.position.set(
        Math.cos(angle) * 15,
        (Math.random() - 0.5) * 8,
        Math.sin(angle) * 15
      );
      sphere.userData = { id: node.id, name: node.name, color };

      // 添加标签
      const { sprite: labelSprite, material: labelMat, canvas } = createNodeLabel(node.name, isDarkMode);
      labelSprite.position.copy(sphere.position);
      labelSprite.position.y += 3;
      scene.add(labelSprite);
      nodeObjects.set(node.id, { sphere, label: labelSprite });
      spheres.push(sphere);
      labels.push({ material: labelMat, canvas });

      scene.add(sphere);
    });

    // 创建连线
    const createLinks = (links) => {
      lines.forEach(line => {
        scene.remove(line);
        line.geometry.dispose();
        line.material.dispose();
      });
      lines.length = 0;

      const lineMat = new THREE.LineBasicMaterial({
        color: colorConfig.lineColor,
        transparent: true,
        opacity: 0.6
      });
      materials.push(lineMat);

      links.forEach(link => {
        const source = nodeObjects.get(link.source)?.sphere;
        const target = nodeObjects.get(link.target)?.sphere;
        if (!source || !target) return;

        const geo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(source.position.x, source.position.y, source.position.z),
          new THREE.Vector3(target.position.x, target.position.y, target.position.z)
        ]);
        const line = new THREE.Line(geo, lineMat);
        line.userData = { source: link.source, target: link.target };
        scene.add(line);
        lines.push(line);
      });
    };
    createLinks(graphData.links);

    // 鼠标交互
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // 悬停高亮
    const handleMouseMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      spheres.forEach(sphere => {
        sphere.material.emissive.setHex(0x000000);
      });

      const intersects = raycaster.intersectObjects(spheres);
      if (intersects.length > 0) {
        intersects[0].object.material.emissive.setHex(colorConfig.highlight);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    // 点击事件（双击跳转+创建连线）
    const handleCanvasClick = (e) => {
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(spheres);
      if (!intersects.length) return;

      const clickedSphere = intersects[0].object;
      const nodeId = clickedSphere.userData.id;

      // 双击跳转
      if (e.detail === 2) {
        navigate(`/kp/edit/${nodeId}`);
        return;
      }

      // 单击创建连线
      if (isCreatingLink) {
        if (!linkSource) {
          setLinkSource(nodeId);
          clickedSphere.material.emissive.setHex(colorConfig.highlight);
          clickedSphere.material.emissiveIntensity = 0.8;
        } else if (linkSource !== nodeId) {
          const newLink = { source: linkSource, target: nodeId, id: `link_${Date.now()}` };
          const newGraphData = {
            ...graphData,
            links: [...graphData.links, newLink]
          };
          setGraphData(newGraphData);
          createLinks(newGraphData.links);

          // 1. 同步到后端（持久化）
          apiClient.put('/graph/sync', { nodes: graphData.nodes, links: newGraphData.links })
            .catch(err => console.warn('后端同步失败:', err));

          // 2. WebSocket发送消息（通知其他页面）
          if (webSocketRef.current?.readyState === WebSocket.OPEN) {
            webSocketRef.current.send(JSON.stringify({
              type: 'ADD_LINK',
              data: newLink,
              timestamp: Date.now()
            }));
            console.log('WebSocket发送新增连线:', newLink);
          }

          // 重置状态
          nodeObjects.get(linkSource).sphere.material.emissive.setHex(0x000000);
          setIsCreatingLink(false);
          setLinkSource(null);
        }
      }
    };

    // 双击恢复初始状态
    const handleDblClick = () => {
      camera.position.set(0, 20, 40);
      controls.reset();
    };

    // 事件监听
    renderer.domElement.addEventListener('mousemove', handleMouseMove);
    renderer.domElement.addEventListener('click', handleCanvasClick);
    renderer.domElement.addEventListener('dblclick', (e) => e.preventDefault());
    window.addEventListener('resize', () => {
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    });

    // 动画循环
    const animate = () => {
      requestAnimationFrame(animate);
      
      // 更新标签位置
      graphData.nodes.forEach(node => {
        const { sphere, label } = nodeObjects.get(node.id) || {};
        if (sphere && label) {
          label.position.copy(sphere.position);
          label.position.y += 3;
        }
      });
      
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 清理函数
    return () => {
      // 移除事件
      renderer.domElement.removeEventListener('mousemove', handleMouseMove);
      renderer.domElement.removeEventListener('click', handleCanvasClick);
      renderer.domElement.removeEventListener('dblclick', () => {});
      window.removeEventListener('resize', () => {});

      // 清理标签资源
      labels.forEach(({ material, canvas }) => {
        material.dispose();
        material.map.dispose();
        canvas.remove();
      });

      // 清理Three.js资源
      materials.forEach(mat => mat.dispose());
      spheres.forEach(sphere => scene.remove(sphere));
      lines.forEach(line => scene.remove(line));
      scene.clear();
      renderer.dispose();
      controls.dispose();
      mountRef.current?.removeChild(renderer.domElement);
    };
  }, [graphData, colorMode, isCreatingLink, linkSource, createNodeLabel, navigate]);

  // 7. 切换深浅色模式（不变）
  const toggleColorMode = () => setColorMode(prev => prev === 'dark' ? 'light' : 'dark');

  // 8. 开始/取消创建连线（不变）
  const startCreatingLink = () => setIsCreatingLink(true);
  const cancelCreatingLink = () => {
    setIsCreatingLink(false);
    setLinkSource(null);
  };

  // 加载状态（不变）
  if (loading) {
    return (
      <div style={{ width: '100%', height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: colorMode === 'dark' ? '#0a0a2a' : '#fff5e6' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '4rem' }}>🌌</div>
          <h3 style={{ color: colorMode === 'dark' ? '#4ecdc4' : '#ff6b6b' }}>加载3D知识宇宙...</h3>
        </div>
      </div>
    );
  }

  // 界面渲染（不变）
  return (
    <div style={{ width: '100%', height: '80vh', position: 'relative', background: colorMode === 'dark' ? '#0a0a2a' : '#fff5e6' }}>
      <div style={{ position: 'absolute', top: '20px', left: '20px', zIndex: 1000, display: 'flex', gap: '10px' }}>
        <button
          onClick={toggleColorMode}
          style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: colorMode === 'dark' ? 'rgba(74,107,255,0.8)' : 'rgba(255,154,118,0.8)', color: 'white', cursor: 'pointer' }}
        >
          {colorMode === 'dark' ? '🌙 浅色模式' : '☀️ 深色模式'}
        </button>
        <button
          onClick={isCreatingLink ? cancelCreatingLink : startCreatingLink}
          style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: isCreatingLink ? 'rgba(255,0,0,0.8)' : 'rgba(0,255,0,0.8)', color: 'white', cursor: 'pointer' }}
        >
          {isCreatingLink ? '❌ 取消连线' : '🔗 创建连线'}
        </button>
      </div>

      {isCreatingLink && (
        <div style={{ position: 'absolute', top: '70px', left: '20px', zIndex: 1000, background: colorMode === 'dark' ? 'rgba(0,255,0,0.3)' : 'rgba(0,150,0,0.3)', color: colorMode === 'dark' ? '#00ff00' : '#006600', padding: '10px 15px', borderRadius: '8px' }}>
          {linkSource ? '选择目标节点（ESC取消）' : '选择源节点（ESC取消）'}
        </div>
      )}

      <div style={{
        position: 'absolute',
        bottom: '20px',
        right: '20px',
        zIndex: 1000,
        background: colorMode === 'dark' ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.8)',
        color: colorMode === 'dark' ? '#fff' : '#333',
        padding: '12px 15px',
        borderRadius: '8px',
        fontSize: '14px',
        maxWidth: '280px'
      }}>
        <div style={{ fontWeight: 'bold', marginBottom: '8px', color: colorMode === 'dark' ? '#ffd700' : '#ff6b6b' }}>🎮 操作指南</div>
        <div style={{ marginBottom: '4px' }}>• 左键拖拽：旋转视角</div>
        <div style={{ marginBottom: '4px' }}>• 滚轮：缩放画面</div>
        <div style={{ marginBottom: '4px' }}>• 右键拖拽：平移场景</div>
        <div style={{ marginBottom: '4px' }}>• 双击节点：进入编辑页</div>
        <div style={{ marginBottom: '4px' }}>• 悬停节点：高亮显示</div>
        <div>• 点击"创建连线"：手动关联知识点（实时同步）</div>
      </div>

      <div ref={mountRef} style={{ width: '100%', height: '100%', cursor: isCreatingLink ? 'crosshair' : 'grab' }} />
    </div>
  );
}

export default KnowledgeUniversePage;