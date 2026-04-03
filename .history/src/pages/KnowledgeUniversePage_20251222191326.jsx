// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
  const mountRef = useRef(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [colorMode, setColorMode] = useState('dark'); // 深浅色模式
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [linkSource, setLinkSource] = useState(null);

  // 渲染状态控制（仅保留必要）
  const isRendering = useRef(false);
  const cleanupRef = useRef(false);
  const cameraRef = useRef(null); // 用于双击恢复初始位置

  // 1. 获取/初始化数据
  useEffect(() => {
    const controller = new AbortController();
    apiClient.get('/knowledge-points', { signal: controller.signal })
      .then(res => {
        const data = res.data || [];
        const formattedData = {
          nodes: data.map(kp => ({ id: kp._id, name: kp.title, content: kp.content })),
          links: generateDefaultLinks(data) // 生成默认关联（同分类优先）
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
      const targetIdx = (i + 1) % nodes.length; // 简单相邻关联
      links.push({ source: node.id, target: nodes[targetIdx].id });
    });
    return links;
  };

  // 2. 颜色配置（不同节点不同颜色）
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

  // 3. Three.js 核心渲染逻辑
  useEffect(() => {
    if (graphData.nodes.length === 0 || isRendering.current || !mountRef.current) return;
    if (mountRef.current.children.length > 0) return;

    isRendering.current = true;
    cleanupRef.current = false;
    const colorConfig = getColorConfig();
    const isDarkMode = colorMode === 'dark';

    // 基础初始化
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(colorConfig.bg);
    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
    camera.position.set(0, 20, 40);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);

    // 控制器配置（满足鼠标操作需求）
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = true; // 右键平移
    controls.enableRotate = true; // 左键旋转
    controls.enableZoom = true; // 滚轮缩放

    // 光照（简化）
    const ambientLight = new THREE.AmbientLight(colorConfig.ambientLight, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
    directionalLight.position.set(10, 20, 15);
    scene.add(directionalLight);

    // 存储核心对象
    const nodeObjects = new Map(); // id -> 3D节点对象
    const spheres = []; // 节点数组（用于射线检测）
    const lines = []; // 连线数组
    const materials = []; // 材质缓存（用于清理）

    // 创建节点（不同颜色）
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
      // 简化节点位置初始化
      const angle = (Math.PI * 2 * index) / graphData.nodes.length;
      sphere.position.set(
        Math.cos(angle) * 15,
        (Math.random() - 0.5) * 8,
        Math.sin(angle) * 15
      );
      sphere.userData = { id: node.id, name: node.name, color };

      scene.add(sphere);
      nodeObjects.set(node.id, sphere);
      spheres.push(sphere);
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
        const source = nodeObjects.get(link.source);
        const target = nodeObjects.get(link.target);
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

    // 鼠标交互：悬停高亮
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const handleMouseMove = (e) => {
      if (cleanupRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      // 重置所有节点高亮
      spheres.forEach(sphere => {
        sphere.material.emissive.setHex(0x000000);
        sphere.material.emissiveIntensity = 0;
      });

      // 高亮悬停节点
      const intersects = raycaster.intersectObjects(spheres);
      if (intersects.length > 0) {
        const hovered = intersects[0].object;
        hovered.material.emissive.setHex(colorConfig.highlight);
        hovered.material.emissiveIntensity = 0.5;
        renderer.domElement.style.cursor = 'pointer';
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    // 手动添加连线逻辑
    const handleCanvasClick = (e) => {
      if (cleanupRef.current) return;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(spheres);
      if (!intersects.length) return;

      const clickedNode = intersects[0].object.userData.id;
      if (isCreatingLink) {
        if (!linkSource) {
          setLinkSource(clickedNode);
          nodeObjects.get(clickedNode).material.emissive.setHex(colorConfig.highlight);
          nodeObjects.get(clickedNode).material.emissiveIntensity = 0.8;
        } else if (linkSource !== clickedNode) {
          // 添加新连线并同步数据
          const newLink = { source: linkSource, target: clickedNode };
          const newGraphData = {
            ...graphData,
            links: [...graphData.links, newLink]
          };
          setGraphData(newGraphData);
          createLinks(newGraphData.links);

          // 同步到后端（根据实际需求对接）
          // apiClient.post('/graph/links', newLink);

          // 重置状态
          nodeObjects.get(linkSource).material.emissive.setHex(0x000000);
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
    renderer.domElement.addEventListener('dblclick', handleDblClick);
    window.addEventListener('resize', () => {
      if (cleanupRef.current) return;
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    });

    // 动画循环（简化）
    const animate = () => {
      if (cleanupRef.current) return;
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 清理函数
    return () => {
      cleanupRef.current = true;
      isRendering.current = false;

      // 移除事件
      renderer.domElement.removeEventListener('mousemove', handleMouseMove);
      renderer.domElement.removeEventListener('click', handleCanvasClick);
      renderer.domElement.removeEventListener('dblclick', handleDblClick);
      window.removeEventListener('resize', () => {});

      // 清理Three.js资源
      materials.forEach(mat => mat.dispose());
      spheres.forEach(sphere => scene.remove(sphere));
      lines.forEach(line => scene.remove(line));
      scene.clear();
      renderer.dispose();
      controls.dispose();
      mountRef.current?.removeChild(renderer.domElement);
    };
  }, [graphData, colorMode, isCreatingLink, linkSource]);

  // 切换深浅色模式
  const toggleColorMode = () => setColorMode(prev => prev === 'dark' ? 'light' : 'dark');

  // 开始/取消创建连线
  const startCreatingLink = () => setIsCreatingLink(true);
  const cancelCreatingLink = () => {
    setIsCreatingLink(false);
    setLinkSource(null);
  };

  // 加载状态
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

  return (
    <div style={{ width: '100%', height: '80vh', position: 'relative', background: colorMode === 'dark' ? '#0a0a2a' : '#fff5e6' }}>
      {/* 控制栏 */}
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

      {/* 创建连线提示 */}
      {isCreatingLink && (
        <div style={{ position: 'absolute', top: '70px', left: '20px', zIndex: 1000, background: colorMode === 'dark' ? 'rgba(0,255,0,0.3)' : 'rgba(0,150,0,0.3)', color: colorMode === 'dark' ? '#00ff00' : '#006600', padding: '10px 15px', borderRadius: '8px' }}>
          {linkSource ? '选择目标节点（ESC取消）' : '选择源节点（ESC取消）'}
        </div>
      )}

      {/* 3D渲染容器 */}
      <div ref={mountRef} style={{ width: '100%', height: '100%', cursor: isCreatingLink ? 'crosshair' : 'grab' }} />
    </div>
  );
}

export default KnowledgeUniversePage;