// src/pages/ThreeJSPage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';

function ThreeJSPage() {
  const mountRef = useRef(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [colorMode, setColorMode] = useState('dark');
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [linkSource, setLinkSource] = useState(null);

  const isRendering = useRef(false);
  const cleanupRef = useRef(false);
  const cameraRef = useRef(null);

  // 1. 获取数据
  useEffect(() => {
    const controller = new AbortController();
    apiClient.get('/graph/knowledge-map', { signal: controller.signal })
      .then(res => {
        const data = res.data || {};
        setGraphData({
          nodes: data.nodes || [],
          links: data.links || data.edges || []
        });
        setLoading(false);
      })
      .catch(err => {
        // 模拟数据
        const mockNodes = Array.from({ length: 12 }, (_, i) => ({
          id: `node${i}`,
          name: `知识点${i + 1}`,
          symbolSize: 25 + Math.random() * 10
        }));
        const mockLinks = Array.from({ length: 15 }, () => ({
          source: mockNodes[Math.floor(Math.random() * mockNodes.length)].id,
          target: mockNodes[Math.floor(Math.random() * mockNodes.length)].id
        }));
        setGraphData({ nodes: mockNodes, links: mockLinks });
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  // 2. 颜色配置
  const getColorConfig = () => {
    const nodeColors = [
      0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xff9a76,
      0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0,
      0x9d4edd, 0x4cc9f0
    ];
    return colorMode === 'light' 
      ? {
          bg: 0xfff5e6,
          nodeColors,
          lineColor: 0xff7b54,
          highlight: 0xff0000,
          ambientLight: 0xffffff
        }
      : {
          bg: 0x0a0a2a,
          nodeColors,
          lineColor: 0x4488ff,
          highlight: 0xffd700,
          ambientLight: 0x4444ff
        };
  };

  // 3. Three.js 核心渲染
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
    camera.position.set(0, 15, 30);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);

    // 控制器配置
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = true;
    controls.enableRotate = true;
    controls.enableZoom = true;

    // 基础光照
    scene.add(new THREE.AmbientLight(colorConfig.ambientLight, 0.6));
    scene.add(new THREE.DirectionalLight(0xffffff, 0.5));

    // 核心对象存储
    const nodeObjects = new Map();
    const spheres = [];
    const lines = [];
    const materials = [];

    // 创建节点（不同颜色）
    const sphereGeo = new THREE.SphereGeometry(1, 32, 32);
    graphData.nodes.forEach((node, index) => {
      const color = colorConfig.nodeColors[index % colorConfig.nodeColors.length];
      const material = new THREE.MeshStandardMaterial({
        color,
        metalness: isDarkMode ? 0.7 : 0.3,
        roughness: isDarkMode ? 0.3 : 0.7,
        emissive: 0x000000
      });
      materials.push(material);

      const sphere = new THREE.Mesh(sphereGeo, material);
      const angle = (Math.PI * 2 * index) / graphData.nodes.length;
      sphere.position.set(
        Math.cos(angle) * 12,
        (Math.random() - 0.5) * 5,
        Math.sin(angle) * 12
      );
      sphere.userData = { id: node.id, name: node.name };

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
        opacity: 0.5,
        transparent: true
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
      if (cleanupRef.current) return;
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

    // 点击创建连线
    const handleCanvasClick = (e) => {
      if (cleanupRef.current) return;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(spheres);
      if (!intersects.length) return;

      const clickedId = intersects[0].object.userData.id;
      if (isCreatingLink) {
        if (!linkSource) {
          setLinkSource(clickedId);
          nodeObjects.get(clickedId).material.emissive.setHex(colorConfig.highlight);
        } else if (linkSource !== clickedId) {
          const newLink = { source: linkSource, target: clickedId };
          const newGraphData = { ...graphData, links: [...graphData.links, newLink] };
          setGraphData(newGraphData);
          createLinks(newGraphData.links);

          // 同步后端
          // apiClient.post('/graph/links', newLink);

          nodeObjects.get(linkSource).material.emissive.setHex(0x000000);
          setIsCreatingLink(false);
          setLinkSource(null);
        }
      }
    };

    // 双击恢复初始状态
    const handleDblClick = () => {
      camera.position.set(0, 15, 30);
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

    // 动画循环
    const animate = () => {
      if (cleanupRef.current) return;
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 清理
    return () => {
      cleanupRef.current = true;
      isRendering.current = false;

      renderer.domElement.removeEventListener('mousemove', handleMouseMove);
      renderer.domElement.removeEventListener('click', handleCanvasClick);
      renderer.domElement.removeEventListener('dblclick', handleDblClick);
      window.removeEventListener('resize', () => {});

      materials.forEach(mat => mat.dispose());
      spheres.forEach(sphere => scene.remove(sphere));
      lines.forEach(line => scene.remove(line));
      scene.clear();
      renderer.dispose();
      controls.dispose();
      mountRef.current?.removeChild(renderer.domElement);
    };
  }, [graphData, colorMode, isCreatingLink, linkSource]);

  // 切换深浅色
  const toggleColorMode = () => setColorMode(prev => prev === 'dark' ? 'light' : 'dark');

  // 创建/取消连线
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
          <h3 style={{ color: colorMode === 'dark' ? '#4ecdc4' : '#ff6b6b' }}>初始化3D图谱...</h3>
        </div>
      </div>
    );
  }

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
          {linkSource ? '选择目标节点' : '选择源节点'}
        </div>
      )}

      <div ref={mountRef} style={{ width: '100%', height: '100%', cursor: isCreatingLink ? 'crosshair' : 'grab' }} />
    </div>
  );
}

export default ThreeJSPage;