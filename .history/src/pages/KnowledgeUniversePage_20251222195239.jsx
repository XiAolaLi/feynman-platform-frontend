// // src/pages/KnowledgeUniversePage.jsx
// import { useEffect, useRef, useState } from 'react';
// import * as THREE from 'three';
// import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
// import * as d3 from 'd3-force-3d';
// import TWEEN from '@tweenjs/tween.js';
// import apiClient from '../api/axios';

// function KnowledgeUniversePage() {
//     const mountRef = useRef(null);
//     const [knowledgePoints, setKnowledgePoints] = useState([]);
//     const [selectedNode, setSelectedNode] = useState(null);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [stats, setStats] = useState({ nodes: 0, links: 0 });
//     const [colorMode, setColorMode] = useState('dark'); // 'dark' or 'light'
//     const [isCreatingLink, setIsCreatingLink] = useState(false);
//     const [linkSource, setLinkSource] = useState(null);
//     const [tempLink, setTempLink] = useState(null);
    
//     // 添加状态跟踪
//     const isRendering = useRef(false);
//     const cleanupRef = useRef(false);

//     // 1. 获取知识点数据
//     useEffect(() => {
//         console.log('开始请求知识点数据...');
//         setLoading(true);
        
//         const controller = new AbortController();
        
//         apiClient.get('/knowledge-points', { signal: controller.signal })
//             .then(response => {
//                 console.log('知识点数据获取成功:', response.data);
//                 const data = Array.isArray(response.data) ? response.data : [];
//                 console.log(`获取到 ${data.length} 个知识点`);
//                 setKnowledgePoints(data);
//                 setLoading(false);
//                 setError(null);
//             })
//             .catch(error => {
//                 if (error.name === 'AbortError') {
//                     console.log('请求被取消');
//                     return;
//                 }
                
//                 console.error('获取知识点数据失败:', error);
//                 setLoading(false);
                
//                 if (error.response?.status === 404) {
//                     setError('API /knowledge-points 未找到');
//                 } else if (error.response?.status === 401) {
//                     setError('未授权，请先登录');
//                 } else {
//                     setError('网络连接错误，请检查服务器状态');
//                 }
                
//                 // 使用模拟数据演示
//                 console.log('使用模拟数据进行演示...');
//                 const mockData = generateMockKnowledgeData();
//                 setKnowledgePoints(mockData);
//             });
            
//         return () => {
//             controller.abort();
//         };
//     }, []);

//     // 生成模拟知识点数据
//     const generateMockKnowledgeData = () => {
//         const mockNodes = [];
//         const topics = [
//             'JavaScript基础', 'React核心概念', 'Three.js入门', 'Node.js应用',
//             'Python编程', '机器学习原理', '深度学习框架', '神经网络结构',
//             '数据可视化技术', 'WebGL原理', 'HTML5特性', 'CSS3动画',
//             'TypeScript类型', 'Vue.js响应式', '后端开发实践'
//         ];
        
//         for (let i = 0; i < 20; i++) {
//             mockNodes.push({
//                 _id: `kp_${i + 1}`,
//                 title: topics[i] || `知识点${i + 1}`,
//                 content: `这是关于${topics[i] || `知识点${i + 1}`}的详细内容，包含核心概念、应用场景和实践案例。`,
//                 category: Math.floor(Math.random() * 5),
//                 createdAt: new Date(Date.now() - Math.random() * 1000000000).toISOString(),
//                 updatedAt: new Date().toISOString()
//             });
//         }
        
//         console.log('模拟数据生成完成:', mockNodes.length);
//         return mockNodes;
//     };

//     // 根据颜色模式获取颜色配置
//     const getColorConfig = () => {
//         if (colorMode === 'light') {
//             return {
//                 backgroundColor: 0xfff5e6, // 浅橙色
//                 ambientLightColor: 0xffffff,
//                 ambientLightIntensity: 0.6,
//                 directionalLightColor: 0xffffff,
//                 directionalLightIntensity: 0.8,
//                 lineColor: 0xff7b54, // 橙色
//                 nodeColors: [
//                     0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xff9a76,
//                     0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0,
//                     0xff9a3c, 0x4d96ff, 0x6bcf7f, 0xffd166, 0x118ab2,
//                     0xef476f, 0x06d6a0, 0xffd166, 0x118ab2, 0x073b4c
//                 ],
//                 starColor: 0x888888,
//                 highlightColor: 0xff0000,
//                 linkPreviewColor: 0xff0000
//             };
//         } else {
//             // 深色模式 - 蓝紫色调
//             return {
//                 backgroundColor: 0x0a0a2a, // 深蓝紫色
//                 ambientLightColor: 0x4444ff,
//                 ambientLightIntensity: 0.3,
//                 directionalLightColor: 0xffffff,
//                 directionalLightIntensity: 0.7,
//                 lineColor: 0x4488ff, // 蓝色
//                 nodeColors: [
//                     0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7,
//                     0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0,
//                     0x9d4edd, 0x4cc9f0, 0x4361ee, 0x3a0ca3, 0x7209b7,
//                     0xf72585, 0x560bad, 0x480ca8, 0x3f37c9, 0x4cc9f0
//                 ],
//                 starColor: 0xffffff,
//                 highlightColor: 0xffd700, // 金色高亮
//                 linkPreviewColor: 0x00ff00 // 绿色预览线
//             };
//         }
//     };

//     // 创建更真实的球形材质
//     const createSphereMaterial = (color, isDarkMode) => {
//         if (isDarkMode) {
//             return new THREE.MeshStandardMaterial({
//                 color: color,
//                 metalness: 0.8,
//                 roughness: 0.2,
//                 emissive: new THREE.Color(color).multiplyScalar(0.3),
//                 emissiveIntensity: 0.5,
//                 envMapIntensity: 1
//             });
//         } else {
//             return new THREE.MeshStandardMaterial({
//                 color: color,
//                 metalness: 0.3,
//                 roughness: 0.6,
//                 emissive: new THREE.Color(color).multiplyScalar(0.1),
//                 emissiveIntensity: 0.2,
//                 envMapIntensity: 0.5
//             });
//         }
//     };

//     // 2. Three.js 主渲染逻辑 - 增强版本
//     useEffect(() => {
//         if (knowledgePoints.length === 0) return;
//         if (isRendering.current) return;
        
//         const currentMount = mountRef.current;
//         if (!currentMount) return;
        
//         // 检查是否已经渲染
//         if (currentMount.children.length > 0) {
//             console.log('已经渲染过了，跳过重复渲染');
//             return;
//         }

//         console.log('开始渲染3D知识宇宙，知识点数:', knowledgePoints.length);
//         isRendering.current = true;
//         cleanupRef.current = false;

//         const colorConfig = getColorConfig();
//         const isDarkMode = colorMode === 'dark';

//         // === 初始化Three.js场景 ===
//         const scene = new THREE.Scene();
//         scene.background = new THREE.Color(colorConfig.backgroundColor);

//         const camera = new THREE.PerspectiveCamera(
//             75,
//             currentMount.clientWidth / currentMount.clientHeight,
//             0.1,
//             1000
//         );
//         camera.position.set(0, 20, 40);

//         // 改进渲染器配置
//         const renderer = new THREE.WebGLRenderer({ 
//             antialias: true,
//             alpha: true,
//             powerPreference: 'high-performance',
//             preserveDrawingBuffer: false,
//             stencil: false,
//             depth: true,
//             logarithmicDepthBuffer: true
//         });
//         renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
//         renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
//         renderer.outputEncoding = THREE.sRGBEncoding;
//         renderer.shadowMap.enabled = true;
//         renderer.shadowMap.type = THREE.PCFSoftShadowMap;
//         currentMount.appendChild(renderer.domElement);

//         const controls = new OrbitControls(camera, renderer.domElement);
//         controls.enableDamping = true;
//         controls.dampingFactor = 0.05;

//         // === 存储对象 ===
//         const nodeObjects = new Map();
//         const spheres = [];
//         const lines = [];
//         const materials = [];
//         const geometries = [];
//         const labels = [];
//         let simulation = null;

//         // === 创建知识点节点（真实球形）===
//         // 使用更多分段数创建更平滑的球体
//         const sphereGeometry = new THREE.SphereGeometry(1.5, 64, 64);
//         geometries.push(sphereGeometry);
        
//         knowledgePoints.forEach((kp, index) => {
//             const colorIndex = index % colorConfig.nodeColors.length;
//             const nodeMaterial = createSphereMaterial(colorConfig.nodeColors[colorIndex], isDarkMode);
//             materials.push(nodeMaterial);
            
//             const sphere = new THREE.Mesh(sphereGeometry, nodeMaterial);
//             sphere.castShadow = true;
//             sphere.receiveShadow = true;
            
//             sphere.position.set(
//                 (Math.random() - 0.5) * 50,
//                 (Math.random() - 0.5) * 50,
//                 (Math.random() - 0.5) * 50
//             );
            
//             sphere.userData = { 
//                 id: kp._id,
//                 title: kp.title,
//                 content: kp.content,
//                 originalColor: colorConfig.nodeColors[colorIndex],
//                 category: kp.category || 0,
//                 material: nodeMaterial
//             };
            
//             scene.add(sphere);
//             nodeObjects.set(kp._id, sphere);
//             spheres.push(sphere);

//             // 创建文字标签
//             const canvas = document.createElement('canvas');
//             const context = canvas.getContext('2d');
//             canvas.width = 256;
//             canvas.height = 128;
            
//             // 根据模式设置标签背景
//             context.fillStyle = isDarkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.8)';
//             context.fillRect(0, 0, canvas.width, canvas.height);
            
//             context.font = 'bold 24px Arial';
//             context.textAlign = 'center';
//             context.textBaseline = 'middle';
//             context.fillStyle = isDarkMode ? '#ffffff' : '#333333';
            
//             // 确保标题不会太长
//             const title = kp.title.length > 15 ? kp.title.substring(0, 15) + '...' : kp.title;
//             context.fillText(title, canvas.width / 2, canvas.height / 2);
            
//             const texture = new THREE.CanvasTexture(canvas);
//             const labelMaterial = new THREE.SpriteMaterial({ 
//                 map: texture,
//                 transparent: true,
//                 opacity: 0.9
//             });
//             materials.push(labelMaterial);
            
//             const label = new THREE.Sprite(labelMaterial);
//             label.position.copy(sphere.position);
//             label.position.y += 3; // 在球体上方显示
//             label.scale.set(10, 5, 1);
//             label.userData = { id: kp._id };
            
//             scene.add(label);
//             labels.push(label);
//         });

//         // === 应用力导向布局 ===
//         const simulationData = knowledgePoints.map(kp => ({
//             id: kp._id,
//             x: nodeObjects.get(kp._id).position.x,
//             y: nodeObjects.get(kp._id).position.y,
//             z: nodeObjects.get(kp._id).position.z
//         }));

//         // 生成连接关系
//         const links = [];
//         for (let i = 0; i < knowledgePoints.length; i++) {
//             for (let j = i + 1; j < knowledgePoints.length; j++) {
//                 const kp1 = knowledgePoints[i];
//                 const kp2 = knowledgePoints[j];
//                 const timeDiff = Math.abs(
//                     new Date(kp1.createdAt).getTime() - 
//                     new Date(kp2.createdAt).getTime()
//                 );
                
//                 if (kp1.category === kp2.category || 
//                     timeDiff < 24 * 60 * 60 * 1000) {
//                     links.push({
//                         source: kp1._id,
//                         target: kp2._id,
//                         strength: 0.3 + Math.random() * 0.7
//                     });
//                 }
//             }
//         }

//         const maxLinks = Math.min(links.length, knowledgePoints.length * 3);
//         const selectedLinks = links.slice(0, maxLinks);
        
//         setStats({
//             nodes: knowledgePoints.length,
//             links: selectedLinks.length
//         });

//         simulation = d3.forceSimulation(simulationData)
//             .force('charge', d3.forceManyBody().strength(-50))
//             .force('center', d3.forceCenter(0, 0, 0).strength(0.1))
//             .force('link', d3.forceLink(selectedLinks)
//                 .id(d => d.id)
//                 .distance(20)
//                 .strength(d => d.strength || 0.5))
//             .force('collision', d3.forceCollide().radius(3))
//             .alphaDecay(0.02)
//             .velocityDecay(0.4);

//         // === 创建连接线 ===
//         const lineMaterial = new THREE.LineBasicMaterial({ 
//             color: colorConfig.lineColor, 
//             transparent: true, 
//             opacity: 0.3,
//             linewidth: 2
//         });
//         materials.push(lineMaterial);
        
//         selectedLinks.forEach(link => {
//             const sourceNode = nodeObjects.get(link.source);
//             const targetNode = nodeObjects.get(link.target);
            
//             if (sourceNode && targetNode) {
//                 const lineGeometry = new THREE.BufferGeometry();
//                 const positions = new Float32Array(6);
//                 lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
//                 geometries.push(lineGeometry);
                
//                 const line = new THREE.Line(lineGeometry, lineMaterial);
                
//                 line.userData = {
//                     sourceId: link.source,
//                     targetId: link.target,
//                     geometry: lineGeometry
//                 };
                
//                 scene.add(line);
//                 lines.push(line);
//             }
//         });

//         // === 临时连线预览（当创建连接时） ===
//         let tempLinkLine = null;

//         // === 添加光照 ===
//         const ambientLight = new THREE.AmbientLight(
//             colorConfig.ambientLightColor,
//             colorConfig.ambientLightIntensity
//         );
//         scene.add(ambientLight);
        
//         const directionalLight = new THREE.DirectionalLight(
//             colorConfig.directionalLightColor,
//             colorConfig.directionalLightIntensity
//         );
//         directionalLight.position.set(20, 30, 20);
//         directionalLight.castShadow = true;
//         directionalLight.shadow.mapSize.width = 2048;
//         directionalLight.shadow.mapSize.height = 2048;
//         scene.add(directionalLight);

//         // 添加补充光照
//         const hemisphereLight = new THREE.HemisphereLight(
//             isDarkMode ? 0x0000ff : 0xfff5e6,
//             isDarkMode ? 0x000066 : 0xffcc99,
//             0.3
//         );
//         scene.add(hemisphereLight);

//         // === 添加星空背景 ===
//         const starGeometry = new THREE.BufferGeometry();
//         const starCount = isDarkMode ? 2000 : 800; // 深色模式更多星星
//         const starPositions = new Float32Array(starCount * 3);
        
//         for (let i = 0; i < starCount * 3; i += 3) {
//             starPositions[i] = (Math.random() - 0.5) * 300;
//             starPositions[i + 1] = (Math.random() - 0.5) * 300;
//             starPositions[i + 2] = (Math.random() - 0.5) * 300;
//         }
        
//         starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
//         geometries.push(starGeometry);
        
//         const starMaterial = new THREE.PointsMaterial({
//             color: colorConfig.starColor,
//             size: isDarkMode ? 0.2 : 0.1,
//             transparent: true,
//             opacity: isDarkMode ? 0.8 : 0.5
//         });
//         materials.push(starMaterial);
        
//         const stars = new THREE.Points(starGeometry, starMaterial);
//         scene.add(stars);

//         // === 鼠标交互：点击选中节点 ===
//         const raycaster = new THREE.Raycaster();
//         const mouse = new THREE.Vector2();
//         let currentSelectedSphere = null;

//         const handleCanvasClick = (event) => {
//             if (cleanupRef.current) return;
            
//             const rect = renderer.domElement.getBoundingClientRect();
//             mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
//             mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

//             raycaster.setFromCamera(mouse, camera);
//             const intersects = raycaster.intersectObjects(spheres);

//             if (intersects.length > 0) {
//                 const clickedSphere = intersects[0].object;
                
//                 if (isCreatingLink) {
//                     // 如果是创建连线模式
//                     if (!linkSource) {
//                         // 选择第一个节点
//                         setLinkSource(clickedSphere.userData.id);
//                         clickedSphere.material.emissive.setHex(colorConfig.linkPreviewColor);
//                         clickedSphere.material.emissiveIntensity = 0.8;
//                     } else if (linkSource !== clickedSphere.userData.id) {
//                         // 选择第二个节点，创建连线
//                         console.log('创建连线:', linkSource, '->', clickedSphere.userData.id);
                        
//                         // 这里可以添加API调用保存连线
                        
//                         // 创建新连线
//                         const sourceNode = nodeObjects.get(linkSource);
//                         const targetNode = clickedSphere;
                        
//                         if (sourceNode && targetNode) {
//                             const lineGeometry = new THREE.BufferGeometry();
//                             const positions = new Float32Array(6);
//                             positions[0] = sourceNode.position.x;
//                             positions[1] = sourceNode.position.y;
//                             positions[2] = sourceNode.position.z;
//                             positions[3] = targetNode.position.x;
//                             positions[4] = targetNode.position.y;
//                             positions[5] = targetNode.position.z;
//                             lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
//                             geometries.push(lineGeometry);
                            
//                             const lineMaterial = new THREE.LineBasicMaterial({ 
//                                 color: colorConfig.highlightColor, 
//                                 transparent: true, 
//                                 opacity: 0.6,
//                                 linewidth: 3
//                             });
//                             materials.push(lineMaterial);
                            
//                             const line = new THREE.Line(lineGeometry, lineMaterial);
//                             line.userData = {
//                                 sourceId: linkSource,
//                                 targetId: clickedSphere.userData.id,
//                                 geometry: lineGeometry,
//                                 isNew: true
//                             };
                            
//                             scene.add(line);
//                             lines.push(line);
                            
//                             // 更新统计
//                             setStats(prev => ({
//                                 ...prev,
//                                 links: prev.links + 1
//                             }));
//                         }
                        
//                         // 重置创建连线状态
//                         const sourceSphere = nodeObjects.get(linkSource);
//                         if (sourceSphere) {
//                             sourceSphere.material.emissive.setHex(0x000000);
//                             sourceSphere.material.emissiveIntensity = 0;
//                         }
                        
//                         setIsCreatingLink(false);
//                         setLinkSource(null);
//                         setTempLink(null);
//                     }
//                 } else {
//                     // 正常选中模式
//                     if (currentSelectedSphere && currentSelectedSphere !== clickedSphere) {
//                         currentSelectedSphere.material.emissive.setHex(0x000000);
//                         currentSelectedSphere.material.emissiveIntensity = 0;
//                     }

//                     // 高亮选中的节点
//                     currentSelectedSphere = clickedSphere;
//                     currentSelectedSphere.material.emissive.setHex(colorConfig.highlightColor);
//                     currentSelectedSphere.material.emissiveIntensity = 0.8;
                    
//                     // 更新React状态
//                     setSelectedNode({
//                         id: clickedSphere.userData.id,
//                         title: clickedSphere.userData.title,
//                         content: clickedSphere.userData.content
//                     });

//                     // 平滑移动到选中节点
//                     new TWEEN.Tween(camera.position)
//                         .to({
//                             x: clickedSphere.position.x * 0.7,
//                             y: clickedSphere.position.y + 10,
//                             z: clickedSphere.position.z + 15
//                         }, 1000)
//                         .easing(TWEEN.Easing.Quadratic.Out)
//                         .start();
//                 }

//             } else {
//                 if (isCreatingLink && linkSource) {
//                     // 点击空白处取消创建连线
//                     const sourceSphere = nodeObjects.get(linkSource);
//                     if (sourceSphere) {
//                         sourceSphere.material.emissive.setHex(0x000000);
//                         sourceSphere.material.emissiveIntensity = 0;
//                     }
//                     setIsCreatingLink(false);
//                     setLinkSource(null);
//                     setTempLink(null);
//                 } else if (currentSelectedSphere && !isCreatingLink) {
//                     // 点击空白区域，取消选中
//                     currentSelectedSphere.material.emissive.setHex(0x000000);
//                     currentSelectedSphere.material.emissiveIntensity = 0;
//                     currentSelectedSphere = null;
//                     setSelectedNode(null);
//                 }
//             }
//         };

//         // 添加鼠标移动事件（连线预览）
//         const handleMouseMove = (event) => {
//             if (cleanupRef.current || !currentMount || currentSelectedSphere) return;
            
//             const rect = renderer.domElement.getBoundingClientRect();
//             mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
//             mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
//             raycaster.setFromCamera(mouse, camera);
//             const intersects = raycaster.intersectObjects(spheres);
            
//             // 重置所有悬停效果
//             spheres.forEach(sphere => {
//                 if (sphere.userData.isHovered) {
//                     sphere.material.emissive.setHex(0x000000);
//                     sphere.material.emissiveIntensity = 0;
//                     sphere.userData.isHovered = false;
//                 }
//             });
            
//             // 设置新的悬停效果
//             if (intersects.length > 0) {
//                 const hoveredSphere = intersects[0].object;
//                 hoveredSphere.material.emissive.setHex(isDarkMode ? 0xffffff : 0x000000);
//                 hoveredSphere.material.emissiveIntensity = 0.3;
//                 hoveredSphere.userData.isHovered = true;
//                 renderer.domElement.style.cursor = 'pointer';
                
//                 // 如果是创建连线模式且有源节点，显示预览线
//                 if (isCreatingLink && linkSource) {
//                     const sourceSphere = nodeObjects.get(linkSource);
//                     if (sourceSphere && hoveredSphere !== sourceSphere) {
//                         // 更新或创建临时连线
//                         if (!tempLinkLine) {
//                             const lineGeometry = new THREE.BufferGeometry();
//                             const positions = new Float32Array(6);
//                             lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                            
//                             const tempLineMaterial = new THREE.LineBasicMaterial({ 
//                                 color: colorConfig.linkPreviewColor,
//                                 transparent: true,
//                                 opacity: 0.4,
//                                 linewidth: 2,
//                                 dashed: true,
//                                 dashSize: 0.5,
//                                 gapSize: 0.2
//                             });
                            
//                             tempLinkLine = new THREE.Line(lineGeometry, tempLineMaterial);
//                             scene.add(tempLinkLine);
//                         }
                        
//                         const positions = tempLinkLine.geometry.attributes.position.array;
//                         positions[0] = sourceSphere.position.x;
//                         positions[1] = sourceSphere.position.y;
//                         positions[2] = sourceSphere.position.z;
//                         positions[3] = hoveredSphere.position.x;
//                         positions[4] = hoveredSphere.position.y;
//                         positions[5] = hoveredSphere.position.z;
//                         tempLinkLine.geometry.attributes.position.needsUpdate = true;
//                     }
//                 }
//             } else {
//                 renderer.domElement.style.cursor = 'grab';
                
//                 // 移除临时连线
//                 if (tempLinkLine) {
//                     scene.remove(tempLinkLine);
//                     tempLinkLine.geometry.dispose();
//                     tempLinkLine.material.dispose();
//                     tempLinkLine = null;
//                 }
//             }
//         };

//         // 添加键盘交互
//         const handleKeyDown = (event) => {
//             if (cleanupRef.current) return;
            
//             if (event.key === 'Escape') {
//                 if (currentSelectedSphere) {
//                     currentSelectedSphere.material.emissive.setHex(0x000000);
//                     currentSelectedSphere.material.emissiveIntensity = 0;
//                     currentSelectedSphere = null;
//                     setSelectedNode(null);
//                 }
//                 if (isCreatingLink && linkSource) {
//                     const sourceSphere = nodeObjects.get(linkSource);
//                     if (sourceSphere) {
//                         sourceSphere.material.emissive.setHex(0x000000);
//                         sourceSphere.material.emissiveIntensity = 0;
//                     }
//                     setIsCreatingLink(false);
//                     setLinkSource(null);
//                     setTempLink(null);
//                 }
//             }
//         };

//         // 添加事件监听器
//         renderer.domElement.addEventListener('click', handleCanvasClick);
//         renderer.domElement.addEventListener('mousemove', handleMouseMove);
//         window.addEventListener('keydown', handleKeyDown);

//         // === 动画循环 ===
//         const clock = new THREE.Clock();
//         let animationFrameId = null;
        
//         const animate = () => {
//             if (cleanupRef.current) return;
            
//             animationFrameId = requestAnimationFrame(animate);
            
//             const deltaTime = clock.getDelta();
//             const elapsedTime = clock.getElapsedTime();
            
//             // 更新力导向模拟
//             if (simulation && !cleanupRef.current) {
//                 simulation.tick();
                
//                 simulationData.forEach((nodeData, index) => {
//                     const sphere = spheres[index];
//                     const label = labels[index];
//                     if (sphere && !cleanupRef.current) {
//                         const targetPos = new THREE.Vector3(
//                             nodeData.x || 0,
//                             nodeData.y || 0,
//                             nodeData.z || 0
//                         );
//                         sphere.position.lerp(targetPos, 0.1);
                        
//                         // 更新标签位置
//                         if (label) {
//                             label.position.copy(sphere.position);
//                             label.position.y += 3;
//                         }
//                     }
//                 });
//             }
            
//             // 更新连接线位置
//             if (!cleanupRef.current) {
//                 lines.forEach(line => {
//                     const sourceNode = nodeObjects.get(line.userData.sourceId);
//                     const targetNode = nodeObjects.get(line.userData.targetId);
                    
//                     if (sourceNode && targetNode) {
//                         const positions = line.userData.geometry.attributes.position.array;
//                         positions[0] = sourceNode.position.x;
//                         positions[1] = sourceNode.position.y;
//                         positions[2] = sourceNode.position.z;
//                         positions[3] = targetNode.position.x;
//                         positions[4] = targetNode.position.y;
//                         positions[5] = targetNode.position.z;
//                         line.userData.geometry.attributes.position.needsUpdate = true;
//                     }
//                 });
//             }
            
//             // 星球浮动动画
//             if (!cleanupRef.current) {
//                 spheres.forEach((sphere, index) => {
//                     const floatSpeed = 0.3 + index * 0.015;
//                     sphere.position.y += Math.sin(elapsedTime * floatSpeed) * 0.01;
//                     sphere.rotation.y += deltaTime * 0.3;
//                     sphere.rotation.x += deltaTime * 0.15;
//                 });
//             }
            
//             // 星空旋转
//             if (!cleanupRef.current) {
//                 stars.rotation.y += deltaTime * 0.01;
                
//                 // 更新TWEEN动画
//                 TWEEN.update();
                
//                 controls.update();
//                 renderer.render(scene, camera);
//             }
//         };

//         animate();
        
//         // === 窗口大小调整 ===
//         const handleResize = () => {
//             if (cleanupRef.current || !currentMount) return;
            
//             camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
//             camera.updateProjectionMatrix();
//             renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
//         };
        
//         window.addEventListener('resize', handleResize);

//         // === 清理函数 ===
//         return () => {
//             console.log('清理3D场景资源...');
//             cleanupRef.current = true;
//             isRendering.current = false;
            
//             // 停止动画
//             if (animationFrameId) {
//                 cancelAnimationFrame(animationFrameId);
//             }
            
//             // 移除事件监听
//             window.removeEventListener('resize', handleResize);
//             window.removeEventListener('keydown', handleKeyDown);
            
//             if (renderer && renderer.domElement) {
//                 renderer.domElement.removeEventListener('click', handleCanvasClick);
//                 renderer.domElement.removeEventListener('mousemove', handleMouseMove);
//             }
            
//             // 移除渲染器
//             if (currentMount && renderer && renderer.domElement) {
//                 try {
//                     currentMount.removeChild(renderer.domElement);
//                 } catch (e) {
//                     console.warn('移除渲染器DOM元素失败:', e);
//                 }
//             }
            
//             // 停止力模拟
//             if (simulation) {
//                 try {
//                     simulation.stop();
//                     simulation.on('tick', null);
//                 } catch (e) {
//                     console.warn('停止力模拟失败:', e);
//                 }
//             }
            
//             // 清理Three.js资源
//             try {
//                 materials.forEach(material => {
//                     if (material && material.dispose) {
//                         material.dispose();
//                         if (material.map) material.map.dispose();
//                     }
//                 });
                
//                 geometries.forEach(geometry => {
//                     if (geometry && geometry.dispose) {
//                         geometry.dispose();
//                     }
//                 });
                
//                 scene.clear();
                
//             } catch (error) {
//                 console.error('资源清理时出错:', error);
//             }
            
//             // 最后清理渲染器和控制器
//             if (renderer) {
//                 try {
//                     renderer.dispose();
//                 } catch (e) {
//                     console.warn('清理渲染器失败:', e);
//                 }
//             }
            
//             if (controls) {
//                 try {
//                     controls.dispose();
//                 } catch (e) {
//                     console.warn('清理控制器失败:', e);
//                 }
//             }
            
//             console.log('3D场景资源清理完成');
//         };
//     }, [knowledgePoints, colorMode, isCreatingLink, linkSource]);

//     // 开始创建连线
//     const startCreatingLink = () => {
//         setIsCreatingLink(true);
//         setLinkSource(null);
//     };

//     // 取消创建连线
//     const cancelCreatingLink = () => {
//         setIsCreatingLink(false);
//         setLinkSource(null);
//     };

//     // 切换颜色模式
//     const toggleColorMode = () => {
//         setColorMode(prev => prev === 'dark' ? 'light' : 'dark');
//     };

//     // === 渲染UI ===
//     if (loading) {
//         return (
//             <div style={{ 
//                 width: '100%', 
//                 height: '80vh', 
//                 display: 'flex', 
//                 flexDirection: 'column',
//                 alignItems: 'center', 
//                 justifyContent: 'center',
//                 background: colorMode === 'dark' 
//                     ? 'linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 100%)' 
//                     : 'linear-gradient(135deg, #fff5e6 0%, #ffcc99 100%)',
//                 color: colorMode === 'dark' ? 'white' : '#333'
//             }}>
//                 <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🌌</div>
//                 <h3 style={{ color: colorMode === 'dark' ? '#4ecdc4' : '#ff6b6b' }}>
//                     正在构建知识宇宙...
//                 </h3>
//                 <p style={{ 
//                     color: colorMode === 'dark' ? '#a0a0c0' : '#666',
//                     marginTop: '10px' 
//                 }}>
//                     加载知识点数据并初始化三维场景
//                 </p>
//             </div>
//         );
//     }

//     return (
//         <div style={{ 
//             width: '100%', 
//             height: '80vh', 
//             position: 'relative',
//             background: colorMode === 'dark' ? '#0a0a1a' : '#fff5e6'
//         }}>
//             {/* 错误提示 */}
//             {error && (
//                 <div style={{
//                     position: 'absolute',
//                     top: '20px',
//                     left: '20px',
//                     zIndex: 1000,
//                     background: colorMode === 'dark' 
//                         ? 'rgba(255, 107, 107, 0.9)' 
//                         : 'rgba(255, 107, 107, 0.8)',
//                     color: 'white',
//                     padding: '15px',
//                     borderRadius: '10px',
//                     border: '2px solid #ff8e8e',
//                     maxWidth: '400px',
//                     backdropFilter: 'blur(10px)'
//                 }}>
//                     <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
//                         <span style={{ fontSize: '1.5rem', marginRight: '10px' }}>⚠️</span>
//                         <strong style={{ fontSize: '1.1rem' }}>数据加载失败</strong>
//                     </div>
//                     <div style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>
//                         {error}<br/>
//                         <span style={{ opacity: 0.8 }}>当前显示模拟数据进行演示</span>
//                     </div>
//                 </div>
//             )}
            
//             {/* 顶部控制栏 */}
//             <div style={{
//                 position: 'absolute',
//                 top: '20px',
//                 left: '20px',
//                 zIndex: 1000,
//                 display: 'flex',
//                 gap: '10px',
//                 flexWrap: 'wrap'
//             }}>
//                 {/* 模式切换按钮 */}
//                 <button
//                     onClick={toggleColorMode}
//                     style={{
//                         padding: '10px 20px',
//                         background: colorMode === 'dark' 
//                             ? 'rgba(74, 107, 255, 0.8)' 
//                             : 'rgba(255, 154, 118, 0.8)',
//                         color: 'white',
//                         border: 'none',
//                         borderRadius: '8px',
//                         cursor: 'pointer',
//                         display: 'flex',
//                         alignItems: 'center',
//                         gap: '8px',
//                         fontWeight: 'bold',
//                         backdropFilter: 'blur(10px)'
//                     }}
//                 >
//                     {colorMode === 'dark' ? '🌙 深色模式' : '☀️ 浅色模式'}
//                 </button>

//                 {/* 创建连线按钮 */}
//                 <button
//                     onClick={isCreatingLink ? cancelCreatingLink : startCreatingLink}
//                     style={{
//                         padding: '10px 20px',
//                         background: isCreatingLink 
//                             ? 'rgba(255, 0, 0, 0.8)' 
//                             : 'rgba(0, 255, 0, 0.8)',
//                         color: 'white',
//                         border: 'none',
//                         borderRadius: '8px',
//                         cursor: 'pointer',
//                         display: 'flex',
//                         alignItems: 'center',
//                         gap: '8px',
//                         fontWeight: 'bold',
//                         backdropFilter: 'blur(10px)'
//                     }}
//                 >
//                     {isCreatingLink ? '❌ 取消连线' : '🔗 创建连线'}
//                 </button>
//             </div>

//             {/* 创建连线提示 */}
//             {isCreatingLink && (
//                 <div style={{
//                     position: 'absolute',
//                     top: '70px',
//                     left: '20px',
//                     zIndex: 1000,
//                     background: colorMode === 'dark' 
//                         ? 'rgba(0, 255, 0, 0.3)' 
//                         : 'rgba(0, 150, 0, 0.3)',
//                     color: colorMode === 'dark' ? '#00ff00' : '#006600',
//                     padding: '12px 20px',
//                     borderRadius: '8px',
//                     border: `2px solid ${colorMode === 'dark' ? '#00ff00' : '#006600'}`,
//                     backdropFilter: 'blur(10px)',
//                     maxWidth: '300px'
//                 }}>
//                     <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
//                         <span style={{ fontSize: '1.5rem' }}>🎯</span>
//                         <div>
//                             <strong>创建连接模式</strong>
//                             <div style={{ fontSize: '0.9rem', marginTop: '5px' }}>
//                                 {linkSource ? 
//                                     `已选择源节点，请点击目标节点 (ESC取消)` :
//                                     `请点击第一个知识点作为源节点 (ESC取消)`
//                                 }
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             )}
            
//             {/* 数据统计 */}
//             <div style={{
//                 position: 'absolute',
//                 top: '20px',
//                 right: '20px',
//                 zIndex: 1000,
//                 background: colorMode === 'dark' 
//                     ? 'rgba(0, 0, 0, 0.7)' 
//                     : 'rgba(255, 255, 255, 0.8)',
//                 color: colorMode === 'dark' ? 'white' : '#333',
//                 padding: '15px',
//                 borderRadius: '10px',
//                 border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'}`,
//                 backdropFilter: 'blur(10px)',
//                 minWidth: '180px'
//             }}>
//                 <div style={{ 
//                     marginBottom: '10px', 
//                     color: colorMode === 'dark' ? '#4ecdc4' : '#ff6b6b', 
//                     fontWeight: 'bold' 
//                 }}>
//                     📊 知识宇宙统计
//                 </div>
//                 <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
//                     <span>知识星球:</span>
//                     <span style={{ 
//                         color: colorMode === 'dark' ? '#ff6b6b' : '#ff7b54', 
//                         fontWeight: 'bold' 
//                     }}>
//                         {stats.nodes}
//                     </span>
//                 </div>
//                 <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
//                     <span>知识连接:</span>
//                     <span style={{ 
//                         color: colorMode === 'dark' ? '#45b7d1' : '#4d96ff', 
//                         fontWeight: 'bold' 
//                     }}>
//                         {stats.links}
//                     </span>
//                 </div>
//                 <div style={{ display: 'flex', justifyContent: 'space-between' }}>
//                     <span>选中节点:</span>
//                     <span style={{ 
//                         color: colorMode === 'dark' ? '#ffd700' : '#ff9a3c', 
//                         fontWeight: 'bold' 
//                     }}>
//                         {selectedNode ? '●' : '无'}
//                     </span>
//                 </div>
//             </div>
            
//             {/* 操作指南 */}
//             <div style={{
//                 position: 'absolute',
//                 bottom: '20px',
//                 right: '20px',
//                 zIndex: 1000,
//                 background: colorMode === 'dark' 
//                     ? 'rgba(0, 0, 0, 0.7)' 
//                     : 'rgba(255, 255, 255, 0.8)',
//                 color: colorMode === 'dark' ? 'white' : '#333',
//                 padding: '15px',
//                 borderRadius: '10px',
//                 border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'}`,
//                 backdropFilter: 'blur(10px)',
//                 fontSize: '14px',
//                 maxWidth: '250px'
//             }}>
//                 <div style={{ 
//                     color: colorMode === 'dark' ? '#ffd700' : '#ff7b54', 
//                     fontWeight: 'bold', 
//                     marginBottom: '8px' 
//                 }}>
//                     🎮 操作指南
//                 </div>
//                 <div style={{ marginBottom: '4px' }}>• 左键拖拽：旋转视角</div>
//                 <div style={{ marginBottom: '4px' }}>• 滚轮：缩放画面</div>
//                 <div style={{ marginBottom: '4px' }}>• 右键拖拽：平移场景</div>
//                 <div style={{ marginBottom: '4px' }}>• 点击星球：查看详情</div>
//                 <div style={{ marginBottom: '4px' }}>• ESC键：取消选中/连线</div>
//                 <div>• 点击"创建连线"建立关联</div>
//             </div>
            
//             {/* 选中节点信息面板 */}
//             {selectedNode && (
//                 <div style={{
//                     position: 'absolute',
//                     bottom: '20px',
//                     left: '20px',
//                     zIndex: 1000,
//                     background: colorMode === 'dark' 
//                         ? 'rgba(0, 0, 0, 0.85)' 
//                         : 'rgba(255, 255, 255, 0.9)',
//                     color: colorMode === 'dark' ? 'white' : '#333',
//                     padding: '20px',
//                     borderRadius: '12px',
//                     border: `2px solid ${colorMode === 'dark' ? 'rgba(255, 107, 107, 0.5)' : 'rgba(255, 123, 84, 0.5)'}`,
//                     backdropFilter: 'blur(10px)',
//                     maxWidth: '350px',
//                     boxShadow: colorMode === 'dark' 
//                         ? '0 10px 30px rgba(0, 0, 0, 0.5)' 
//                         : '0 10px 30px rgba(0, 0, 0, 0.1)'
//                 }}>
//                     <div style={{ 
//                         display: 'flex', 
//                         alignItems: 'center', 
//                         marginBottom: '15px',
//                         borderBottom: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'}`,
//                         paddingBottom: '10px'
//                     }}>
//                         <span style={{ 
//                             fontSize: '2rem', 
//                             marginRight: '12px',
//                             color: colorMode === 'dark' ? '#ff6b6b' : '#ff7b54'
//                         }}>✨</span>
//                         <div>
//                             <h3 style={{ 
//                                 margin: 0, 
//                                 color: colorMode === 'dark' ? '#ff6b6b' : '#ff7b54',
//                                 fontSize: '1.2rem'
//                             }}>
//                                 {selectedNode.title}
//                             </h3>
//                             <div style={{ 
//                                 fontSize: '0.8rem', 
//                                 color: colorMode === 'dark' ? '#a0a0c0' : '#666',
//                                 marginTop: '4px'
//                             }}>
//                                 ID: {selectedNode.id}
//                             </div>
//                         </div>
//                         <button 
//                             onClick={() => setSelectedNode(null)}
//                             style={{
//                                 marginLeft: 'auto',
//                                 background: colorMode === 'dark' 
//                                     ? 'rgba(255, 107, 107, 0.2)' 
//                                     : 'rgba(255, 123, 84, 0.2)',
//                                 border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 107, 107, 0.5)' : 'rgba(255, 123, 84, 0.5)'}`,
//                                 color: colorMode === 'dark' ? '#ff8e8e' : '#ff7b54',
//                                 borderRadius: '50%',
//                                 width: '30px',
//                                 height: '30px',
//                                 cursor: 'pointer',
//                                 display: 'flex',
//                                 alignItems: 'center',
//                                 justifyContent: 'center',
//                                 fontSize: '1.2rem'
//                             }}
//                         >
//                             ×
//                         </button>
//                     </div>
                    
//                     <div style={{ 
//                         fontSize: '0.95rem', 
//                         lineHeight: '1.6',
//                         maxHeight: '200px',
//                         overflowY: 'auto',
//                         paddingRight: '10px',
//                         color: colorMode === 'dark' ? '#e0e0e0' : '#444'
//                     }}>
//                         {selectedNode.content}
//                     </div>
                    
//                     <div style={{ 
//                         marginTop: '15px', 
//                         paddingTop: '10px',
//                         borderTop: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
//                         fontSize: '0.85rem',
//                         color: colorMode === 'dark' ? '#4ecdc4' : '#4d96ff'
//                     }}>
//                         点击其他星球切换查看，按ESC取消选中
//                     </div>
//                 </div>
//             )}
            
//             {/* 标题 */}
//             <div style={{
//                 position: 'absolute',
//                 top: '20px',
//                 left: '50%',
//                 transform: 'translateX(-50%)',
//                 zIndex: 1000,
//                 color: colorMode === 'dark' ? 'white' : '#333',
//                 textAlign: 'center',
//                 background: colorMode === 'dark' 
//                     ? 'rgba(0, 0, 0, 0.5)' 
//                     : 'rgba(255, 255, 255, 0.8)',
//                 padding: '12px 35px',
//                 borderRadius: '50px',
//                 backdropFilter: 'blur(10px)',
//                 border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`
//             }}>
//                 <h2 style={{ 
//                     margin: 0, 
//                     background: colorMode === 'dark' 
//                         ? 'linear-gradient(45deg, #4ecdc4, #44aadd, #ff6b6b)'
//                         : 'linear-gradient(45deg, #ff6b6b, #ff9a76, #4d96ff)',
//                     WebkitBackgroundClip: 'text',
//                     WebkitTextFillColor: 'transparent',
//                     fontSize: '1.5rem'
//                 }}>
//                     🪐 3D知识宇宙
//                 </h2>
//                 <div style={{ 
//                     fontSize: '0.8rem', 
//                     color: colorMode === 'dark' ? '#a0a0c0' : '#666',
//                     marginTop: '4px'
//                 }}>
//                     探索知识星球间的引力与连接
//                 </div>
//             </div>
            
//             {/* 渲染容器 */}
//             <div 
//                 ref={mountRef} 
//                 style={{ 
//                     width: '100%', 
//                     height: '100%',
//                     cursor: isCreatingLink ? 'crosshair' : 'grab'
//                 }} 
//             />
//         </div>
//     );
// }

// export default KnowledgeUniversePage;