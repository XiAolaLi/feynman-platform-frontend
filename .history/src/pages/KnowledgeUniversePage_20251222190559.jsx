// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
  const mountRef = useRef(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [colorMode, setColorMode] = useState('dark');
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [linkSource, setLinkSource] = useState(null);

  // 场景核心引用
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const nodeObjectsRef = useRef(new Map());
  const lineObjectsRef = useRef([]);
  const animationIdRef = useRef(null);

  // 获取图谱数据（支持同步GraphPage数据）
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await apiClient.get('/graph/knowledge-map');
        const data = response.data;
        setGraphData({ nodes: data.nodes || [], links: data.links || [] });
      } catch (error) {
        console.error('获取数据失败，使用模拟数据', error);
        setGraphData(generateMockData());
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // 生成模拟数据（精简版）
  const generateMockData = () => {
    const topics = ['JavaScript', 'React', 'Three.js', 'Node.js', 'Python', '机器学习', '深度学习', '数据可视化'];
    const nodes = topics.map((topic, i) => ({
      id: `kp_${i + 1}`,
      name: topic,
      content: `关于${topic}的核心知识点`
    }));
    const links = [
      { source: 'kp_1', target: 'kp_2' },
      { source: 'kp_1', target: 'kp_4' },
      { source: 'kp_2', target: 'kp_8' },
      { source: 'kp_3', target: 'kp_8' },
      { source: 'kp_5', target: 'kp_6' },
      { source: 'kp_6', target: 'kp_7' }
    ];
    return { nodes, links };
  };

  // 颜色配置（差异化节点颜色）
  const getColorConfig = () => ({
    light: {
      bg: 0xfff5e6,
      ambient: 0xffffff,
      nodeColors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ff9a76', '#dda0dd', '#98d8c8', '#f7b7a3'],
      line: 0xff7b54,
      highlight: 0xff0000
    },
    dark: {
      bg: 0x0a0a2a,
      ambient: 0x4444ff,
      nodeColors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8', '#f7b7a3'],
      line: 0x4488ff,
      highlight: 0xffd700
    }
  })[colorMode];

  // 初始化3D场景（精简核心逻辑）
  useEffect(() => {
    if (graphData.nodes.length === 0 || !mountRef.current) return;
    const config = getColorConfig();
    const isDark = colorMode === 'dark';

    // 场景+相机+渲染器
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(config.bg);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
    camera.position.set(0, 20, 40);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 控制器（配置指定鼠标操作）
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.screenSpacePanning = true; // 右键平移
    controls.doubleClickZoom = false; // 禁用默认双击缩放
    controlsRef.current = controls;

    // 双击恢复初始状态
    controls.addEventListener('dblclick', () => {
      camera.position.set(0, 20, 40);
      controls.reset();
    });

    // 光照
    const ambientLight = new THREE.AmbientLight(config.ambient, isDark ? 0.3 : 0.6);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(20, 30, 20);
    scene.add(dirLight);

    // 创建节点（差异化颜色）
    const nodeObjects = new Map();
    const spheres = [];
    graphData.nodes.forEach((node, index) => {
      const color = config.nodeColors[index % config.nodeColors.length];
      const material = new THREE.MeshStandardMaterial({
        color,
        metalness: isDark ? 0.8 : 0.3,
        roughness: isDark ? 0.2 : 0.6
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 32), material);
      sphere.position.set(
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 30
      );
      sphere.userData = { id: node.id, name: node.name, originalColor: color, material };
      scene.add(sphere);
      nodeObjects.set(node.id, sphere);
      spheres.push(sphere);
    });
    nodeObjectsRef.current = nodeObjects;

    // 创建连接线
    const createLine = (sourceId, targetId) => {
      const source = nodeObjects.get(sourceId);
      const target = nodeObjects.get(targetId);
      if (!source || !target) return null;

      const geometry = new THREE.BufferGeometry().setFromPoints([source.position, target.position]);
      const material = new THREE.LineBasicMaterial({ color: config.line, transparent: true, opacity: 0.6, linewidth: 2 });
      const line = new THREE.Line(geometry, material);
      line.userData = { sourceId, targetId, geometry };
      return line;
    };

    // 初始连线
    const lines = graphData.links.map(link => createLine(link.source, link.target)).filter(Boolean);
    lines.forEach(line => scene.add(line));
    lineObjectsRef.current = lines;

    // 鼠标交互（悬停高亮+连线创建）
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let currentSelected = null;
    let tempLine = null;

    // 悬停高亮
    const onMouseMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      // 重置所有节点
      spheres.forEach(sphere => {
        sphere.material.color.setHex(sphere.userData.originalColor);
        sphere.material.emissive.setHex(0x000000);
      });

      // 高亮悬停节点
      const intersects = raycaster.intersectObjects(spheres);
      if (intersects.length > 0) {
        const hovered = intersects[0].object;
        hovered.material.emissive.setHex(config.highlight);
        renderer.domElement.style.cursor = 'pointer';

        // 连线预览
        if (isCreatingLink && linkSource && hovered.userData.id !== linkSource) {
          const source = nodeObjects.get(linkSource);
          if (!tempLine) {
            tempLine = createLine(linkSource, hovered.userData.id);
            tempLine.material.color.setHex(config.highlight);
            scene.add(tempLine);
          } else {
            tempLine.geometry.setFromPoints([source.position, hovered.position]);
          }
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        if (tempLine) {
          scene.remove(tempLine);
          tempLine = null;
        }
      }
    };

    // 点击创建连线
    const onClick = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(spheres);

      if (intersects.length > 0) {
        const clicked = intersects[0].object;
        if (isCreatingLink) {
          if (!linkSource) {
            setLinkSource(clicked.userData.id);
            clicked.material.emissive.setHex(config.highlight);
          } else if (linkSource !== clicked.userData.id) {
            // 新增连线并同步数据
            const newLink = { source: linkSource, target: clicked.userData.id };
            const newLine = createLine(linkSource, clicked.userData.id);
            newLine.material.color.setHex(config.highlight);
            scene.add(newLine);

            setGraphData(prev => ({
              ...prev,
              links: [...prev.links, newLink]
            }));
            lineObjectsRef.current.push(newLine);

            // 重置状态
            nodeObjects.get(linkSource).material.emissive.setHex(0x000000);
            setIsCreatingLink(false);
            setLinkSource(null);
            scene.remove(tempLine);
            tempLine = null;
          }
        }
      } else {
        // 点击空白处取消
        if (linkSource) nodeObjects.get(linkSource).material.emissive.setHex(0x000000);
        setIsCreatingLink(false);
        setLinkSource(null);
        if (tempLine) scene.remove(tempLine);
        tempLine = null;
      }
    };

    // 键盘取消（ESC）
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (linkSource) nodeObjects.get(linkSource).material.emissive.setHex(0x000000);
        setIsCreatingLink(false);
        setLinkSource(null);
        if (tempLine) scene.remove(tempLine);
        tempLine = null;
      }
    };

    // 事件监听
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown);

    // 动画循环（精简）
    const animate = () => {
      animationIdRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 窗口适配
    const handleResize = () => {
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // 清理函数
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('click', onClick);
      cancelAnimationFrame(animationIdRef.current);
      controls.dispose();
      renderer.dispose();
      if (mountRef.current) mountRef.current.removeChild(renderer.domElement);
    };
  }, [graphData, colorMode, isCreatingLink, linkSource]);

  // 切换颜色模式
  const toggleColorMode = () => setColorMode(prev => prev === 'dark' ? 'light' : 'dark');

  // 加载状态
  if (loading) {
    return (
      <div style={{ width: '100%', height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: colorMode === 'dark' ? '#0a0a1a' : '#fff5e6' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🌌</div>
          <h3 style={{ color: colorMode === 'dark' ? '#4ecdc4' : '#ff6b6b' }}>正在构建3D知识宇宙...</h3>
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '80vh', position: 'relative', background: colorMode === 'dark' ? '#0a0a1a' : '#fff5e6' }}>
      {/* 控制栏 */}
      <div style={{ position: 'absolute', top: '20px', left: '20px', zIndex: 1000, display: 'flex', gap: '10px' }}>
        <button
          onClick={toggleColorMode}
          style={{ padding: '10px 20px', background: colorMode === 'dark' ? 'rgba(74, 107, 255, 0.8)' : 'rgba(255, 154, 118, 0.8)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
        >
          {colorMode === 'dark' ? '🌙 深色模式' : '☀️ 浅色模式'}
        </button>
        <button
          onClick={() => setIsCreatingLink(!isCreatingLink)}
          style={{ padding: '10px 20px', background: isCreatingLink ? 'rgba(255, 0, 0, 0.8)' : 'rgba(0, 255, 0, 0.8)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
        >
          {isCreatingLink ? '❌ 取消连线' : '🔗 创建连线'}
        </button>
      </div>

      {/* 连线提示 */}
      {isCreatingLink && (
        <div style={{ position: 'absolute', top: '70px', left: '20px', zIndex: 1000, background: colorMode === 'dark' ? 'rgba(0, 255, 0, 0.3)' : 'rgba(0, 150, 0, 0.3)', color: colorMode === 'dark' ? '#00ff00' : '#006600', padding: '12px 20px', borderRadius: '8px', border: `2px solid ${colorMode === 'dark' ? '#00ff00' : '#006600'}` }}>
          {linkSource ? '已选源节点，点击目标节点创建连线（ESC取消）' : '点击第一个节点作为源节点（ESC取消）'}
        </div>
      )}

      {/* 数据统计 */}
      <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 1000, background: colorMode === 'dark' ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.8)', color: colorMode === 'dark' ? 'white' : '#333', padding: '15px', borderRadius: '10px' }}>
        <div style={{ marginBottom: '10px', fontWeight: 'bold' }}>📊 知识宇宙统计</div>
        <div>知识点：{graphData.nodes.length}</div>
        <div>关联数：{graphData.links.length}</div>
      </div>

      {/* 操作指南 */}
      <div style={{ position: 'absolute', bottom: '20px', right: '20px', zIndex: 1000, background: colorMode === 'dark' ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.8)', color: colorMode === 'dark' ? 'white' : '#333', padding: '15px', borderRadius: '10px', fontSize: '14px' }}>
        <div style={{ marginBottom: '8px', fontWeight: 'bold' }}>🎮 操作指南</div>
        <div>• 左键拖拽：旋转视角</div>
        <div>• 滚轮：缩放画面</div>
        <div>• 右键拖拽：平移场景</div>
        <div>• 双击：恢复初始状态</div>
        <div>• 悬停：高亮节点</div>
      </div>

      {/* 3D渲染容器 */}
      <div ref={mountRef} style={{ width: '100%', height: '100%', cursor: isCreatingLink ? 'crosshair' : 'grab' }} />
    </div>
  );
}

export default KnowledgeUniversePage;