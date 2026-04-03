// // src/pages/ThreeJSPage.jsx
// import { useEffect, useRef, useState } from 'react';
// import * as THREE from 'three';
// import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
// import apiClient from '../api/axios';

// function ThreeJSPage() {
//     const mountRef = useRef(null);
//     const [graphData, setGraphData] = useState({ nodes: [], links: [] });
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [colorMode, setColorMode] = useState('dark');
//     const [isCreatingLink, setIsCreatingLink] = useState(false);
//     const [linkSource, setLinkSource] = useState(null);
    
//     // 添加状态跟踪
//     const isRendering = useRef(false);
//     const cleanupRef = useRef(false);

//     // 获取图谱数据
//     useEffect(() => {
//         console.log('开始请求知识图谱数据...');
//         setLoading(true);
        
//         const controller = new AbortController();
        
//         apiClient.get('/graph/knowledge-map', { signal: controller.signal })
//             .then(response => {
//                 console.log('知识图谱数据获取成功:', response.data);
                
//                 const data = response.data;
//                 console.log('原始数据格式:', {
//                     nodes: data.nodes ? `有${data.nodes.length}个节点` : '无节点',
//                     links: data.links ? `有${data.links.length}个连接` : '无连接',
//                     edges: data.edges ? `有${data.edges.length}个边` : '无边'
//                 });
                
//                 const formattedData = {
//                     nodes: data.nodes || [],
//                     links: data.links || data.edges || []
//                 };
                
//                 console.log('处理后数据:', {
//                     nodes: formattedData.nodes.length,
//                     links: formattedData.links.length
//                 });
                
//                 setGraphData(formattedData);
//                 setLoading(false);
//                 setError(null);
//             })
//             .catch(error => {
//                 if (error.name === 'AbortError') {
//                     console.log('请求被取消');
//                     return;
//                 }
                
//                 console.error('获取知识图谱数据失败:', error);
//                 setLoading(false);
                
//                 if (error.response?.status === 404) {
//                     setError('API /graph/knowledge-map 未找到');
//                 } else if (error.response?.status === 401) {
//                     setError('未授权，请先登录');
//                 } else {
//                     setError('网络连接错误，请检查服务器状态');
//                 }
                
//                 console.log('使用模拟数据进行演示...');
//                 const mockData = generateMockGraphData();
//                 setGraphData(mockData);
//             });
            
//         return () => {
//             controller.abort();
//         };
//     }, []);

//     // 生成模拟数据
//     const generateMockGraphData = () => {
//         console.log('生成模拟数据...');
        
//         const mockNodes = [];
//         const mockLinks = [];
        
//         const topics = [
//             '计算机网络', '软件体系结构', '数据挖掘理论', '最优化理论', 'test1',
//             '软件项目管理', 'test2', '用户智能评价', 'test3', '操作系统',
//             'JavaScript', 'React', 'Three.js', 'Node.js', 'Python',
//             '机器学习', '深度学习', '神经网络', '数据可视化', 'WebGL'
//         ];
        
//         for (let i = 0; i < 15; i++) {
//             mockNodes.push({
//                 id: `node${i + 1}`,
//                 name: topics[i] || `知识点${i + 1}`,
//                 label: topics[i] || `概念${i + 1}`,
//                 symbolSize: 25 + Math.random() * 25,
//                 value: `这是关于${topics[i] || `知识点${i + 1}`}的详细描述内容...`
//             });
//         }
        
//         for (let i = 0; i < mockNodes.length; i++) {
//             const connectionCount = 2 + Math.floor(Math.random() * 3);
//             const connectedIndices = new Set();
            
//             while (connectedIndices.size < connectionCount) {
//                 const randomIndex = Math.floor(Math.random() * mockNodes.length);
//                 if (randomIndex !== i) {
//                     connectedIndices.add(randomIndex);
//                 }
//             }
            
//             connectedIndices.forEach(j => {
//                 mockLinks.push({
//                     source: mockNodes[i].id,
//                     target: mockNodes[j].id,
//                     value: 0.5 + Math.random() * 1.5
//                 });
//             });
//         }
        
//         console.log('模拟数据生成完成:', {
//             nodes: mockNodes.length,
//             links: mockLinks.length
//         });
        
//         return { nodes: mockNodes, links: mockLinks };
//     };

//     // 根据颜色模式获取颜色配置
//     const getColorConfig = () => {
//         if (colorMode === 'light') {
//             return {
//                 backgroundColor: 0xfff5e6,
//                 ambientLightColor: 0xffffff,
//                 ambientLightIntensity: 0.6,
//                 nodeColors: [
//                     0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xff9a76,
//                     0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0,
//                     0xff9a3c, 0x4d96ff, 0x6bcf7f, 0xffd166, 0x118ab2
//                 ],
//                 lineColor: 0xff7b54,
//                 starColor: 0x888888,
//                 highlightColor: 0xff0000,
//                 linkPreviewColor: 0xff0000
//             };
//         } else {
//             return {
//                 backgroundColor: 0x0a0a2a,
//                 ambientLightColor: 0x4444ff,
//                 ambientLightIntensity: 0.3,
//                 nodeColors: [
//                     0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7,
//                     0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0,
//                     0x9d4edd, 0x4cc9f0, 0x4361ee, 0x3a0ca3, 0x7209b7
//                 ],
//                 lineColor: 0x4488ff,
//                 starColor: 0xffffff,
//                 highlightColor: 0xffd700,
//                 linkPreviewColor: 0x00ff00
//             };
//         }
//     };

//     // 创建球形材质
//     const createSphereMaterial = (color, isDarkMode) => {
//         if (isDarkMode) {
//             return new THREE.MeshStandardMaterial({
//                 color: color,
//                 metalness: 0.8,
//                 roughness: 0.2,
//                 emissive: new THREE.Color(color).multiplyScalar(0.3),
//                 emissiveIntensity: 0.5
//             });
//         } else {
//             return new THREE.MeshStandardMaterial({
//                 color: color,
//                 metalness: 0.3,
//                 roughness: 0.6,
//                 emissive: new THREE.Color(color).multiplyScalar(0.1),
//                 emissiveIntensity: 0.2
//             });
//         }
//     };

//     // 创建中文标签纹理（无黑色边框，优化显示）
//     const createChineseLabelTexture = (title, isDarkMode) => {
//         const canvas = document.createElement('canvas');
//         const context = canvas.getContext('2d');
        
//         // 根据标题长度动态设置画布大小
//         const fontSize = 26;
//         const padding = 12;
//         const lineHeight = fontSize * 1.3;
        
//         // 计算标题宽度（中文字符）
//         const charWidth = fontSize * 1.1; // 中文字符宽度
//         const titleWidth = title.length * charWidth;
        
//         // 确定画布大小
//         let canvasWidth = Math.min(titleWidth + padding * 2, 350);
//         let canvasHeight = fontSize + padding * 2;
        
//         // 检查是否需要换行
//         const maxWidth = 280;
//         if (titleWidth > maxWidth) {
//             // 需要换行
//             const lines = Math.ceil(titleWidth / maxWidth);
//             canvasHeight = lines * lineHeight + padding * 2;
//             canvasWidth = Math.min(maxWidth + padding * 2, 350);
//         }
        
//         canvas.width = canvasWidth;
//         canvas.height = canvasHeight;
        
//         // 清除画布
//         context.clearRect(0, 0, canvas.width, canvas.height);
        
//         // 设置文字样式 - 使用中文字体
//         context.font = `bold ${fontSize}px "Microsoft YaHei", "PingFang SC", "SimHei", "Segoe UI", sans-serif`;
//         context.textAlign = 'center';
//         context.textBaseline = 'middle';
        
//         // 设置文字颜色和阴影
//         if (isDarkMode) {
//             context.fillStyle = '#ffffff';
//             // 深色模式下添加文字阴影增强可读性
//             context.shadowColor = 'rgba(0, 0, 0, 0.7)';
//             context.shadowBlur = 5;
//             context.shadowOffsetX = 1;
//             context.shadowOffsetY = 1;
//         } else {
//             context.fillStyle = '#333333';
//             // 浅色模式下添加轻微阴影
//             context.shadowColor = 'rgba(0, 0, 0, 0.2)';
//             context.shadowBlur = 3;
//             context.shadowOffsetX = 1;
//             context.shadowOffsetY = 1;
//         }
        
//         // 绘制多行文本（如果需要）
//         if (titleWidth > maxWidth) {
//             const charsPerLine = Math.floor(maxWidth / charWidth);
//             const lines = [];
            
//             for (let i = 0; i < title.length; i += charsPerLine) {
//                 const line = title.substring(i, i + charsPerLine);
//                 lines.push(line);
//             }
            
//             // 最多显示2行
//             const displayLines = lines.slice(0, 2);
//             if (lines.length > 2) {
//                 displayLines[1] = displayLines[1].substring(0, displayLines[1].length - 1) + '...';
//             }
            
//             // 绘制每行文本
//             const startY = canvas.height / 2 - ((displayLines.length - 1) * lineHeight) / 2;
//             displayLines.forEach((line, lineIndex) => {
//                 const y = startY + lineIndex * lineHeight;
//                 context.fillText(line, canvas.width / 2, y);
//             });
//         } else {
//             // 单行文本
//             context.fillText(title, canvas.width / 2, canvas.height / 2);
//         }
        
//         return { 
//             canvas, 
//             width: canvas.width, 
//             height: canvas.height,
//             scaleX: canvas.width / 50,
//             scaleY: canvas.height / 50
//         };
//     };

//     // Three.js 渲染 - 增强版本
//     useEffect(() => {
//         if (graphData.nodes.length === 0) return;
//         if (isRendering.current) return;
        
//         const currentMount = mountRef.current;
//         if (!currentMount) return;
        
//         if (currentMount.children.length > 0) {
//             console.log('已经渲染过了，跳过重复渲染');
//             return;
//         }

//         console.log('开始渲染3D场景，节点数:', graphData.nodes.length, '连接数:', graphData.links.length);
//         isRendering.current = true;
//         cleanupRef.current = false;

//         const colorConfig = getColorConfig();
//         const isDarkMode = colorMode === 'dark';

//         // 创建场景
//         const scene = new THREE.Scene();
//         scene.background = new THREE.Color(colorConfig.backgroundColor);

//         // 创建相机
//         const camera = new THREE.PerspectiveCamera(
//             75,
//             currentMount.clientWidth / currentMount.clientHeight,
//             0.1,
//             1000
//         );
//         camera.position.z = 20;
//         camera.position.y = 10;

//         // 创建渲染器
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

//         // 添加轨道控制器
//         const controls = new OrbitControls(camera, renderer.domElement);
//         controls.enableDamping = true;
//         controls.dampingFactor = 0.05;
//         controls.rotateSpeed = 0.5;

//         // 存储对象
//         const nodeObjects = new Map();
//         const spheres = [];
//         const lines = [];
//         const materials = [];
//         const geometries = [];
//         const labels = [];

//         // 创建节点（真实球形）
//         console.log('创建3D节点...');
//         const sphereGeometry = new THREE.SphereGeometry(0.8, 64, 64);
//         geometries.push(sphereGeometry);
        
//         graphData.nodes.forEach((node, index) => {
//             const colorIndex = index % colorConfig.nodeColors.length;
//             const nodeMaterial = createSphereMaterial(colorConfig.nodeColors[colorIndex], isDarkMode);
//             materials.push(nodeMaterial);
            
//             const sphere = new THREE.Mesh(sphereGeometry, nodeMaterial);
//             sphere.castShadow = true;
//             sphere.receiveShadow = true;
            
//             const radius = 12;
//             const angle = (Math.PI * 2 * index) / graphData.nodes.length;
//             const heightVariation = (Math.random() - 0.5) * 8;
            
//             sphere.position.set(
//                 radius * Math.cos(angle),
//                 heightVariation,
//                 radius * Math.sin(angle)
//             );
            
//             sphere.userData = { 
//                 id: node.id, 
//                 name: node.name || node.label || '未知节点',
//                 title: node.name || node.label || '未命名',
//                 originalPosition: sphere.position.clone(),
//                 color: colorConfig.nodeColors[colorIndex],
//                 material: nodeMaterial
//             };
            
//             scene.add(sphere);
//             nodeObjects.set(node.id, sphere);
//             spheres.push(sphere);

//             // 创建文字标签 - 优化版本
//             const labelInfo = createChineseLabelTexture(sphere.userData.title, isDarkMode);
//             const texture = new THREE.CanvasTexture(labelInfo.canvas);
//             texture.needsUpdate = true;
            
//             const labelMaterial = new THREE.SpriteMaterial({ 
//                 map: texture,
//                 transparent: true,
//                 opacity: 0.9,
//                 depthTest: false
//             });
//             materials.push(labelMaterial);
            
//             const label = new THREE.Sprite(labelMaterial);
//             label.position.copy(sphere.position);
//             label.position.y += 3; // 标签在球体上方
            
//             // 使用动态计算的缩放比例
//             label.scale.set(labelInfo.scaleX, labelInfo.scaleY, 1);
            
//             label.userData = { 
//                 id: node.id,
//                 canvas: labelInfo.canvas
//             };
            
//             scene.add(label);
//             labels.push(label);
//         });

//         // 创建连接线
//         console.log('创建3D连接线...');
//         const lineMaterial = new THREE.LineBasicMaterial({ 
//             color: colorConfig.lineColor, 
//             transparent: true, 
//             opacity: 0.4,
//             linewidth: 2
//         });
//         materials.push(lineMaterial);
        
//         graphData.links.forEach(link => {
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

//         // 临时连线预览
//         let tempLinkLine = null;

//         // 添加光照
//         const ambientLight = new THREE.AmbientLight(
//             colorConfig.ambientLightColor,
//             colorConfig.ambientLightIntensity
//         );
//         scene.add(ambientLight);
        
//         const pointLight1 = new THREE.PointLight(0xffffff, 1, 100);
//         pointLight1.position.set(15, 15, 15);
//         pointLight1.castShadow = true;
//         scene.add(pointLight1);
        
//         const pointLight2 = new THREE.PointLight(isDarkMode ? 0xffaa00 : 0xff7b54, 0.5, 100);
//         pointLight2.position.set(-15, -15, -15);
//         scene.add(pointLight2);

//         // 添加星空背景
//         const starGeometry = new THREE.BufferGeometry();
//         const starCount = isDarkMode ? 2000 : 800;
//         const starPositions = new Float32Array(starCount * 3);
        
//         for (let i = 0; i < starCount * 3; i += 3) {
//             starPositions[i] = (Math.random() - 0.5) * 200;
//             starPositions[i + 1] = (Math.random() - 0.5) * 200;
//             starPositions[i + 2] = (Math.random() - 0.5) * 200;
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

//         // 鼠标交互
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
//                     // 创建连线模式
//                     if (!linkSource) {
//                         setLinkSource(clickedSphere.userData.id);
//                         clickedSphere.material.emissive.setHex(colorConfig.linkPreviewColor);
//                         clickedSphere.material.emissiveIntensity = 0.8;
//                     } else if (linkSource !== clickedSphere.userData.id) {
//                         // 创建新连线
//                         console.log('创建连线:', linkSource, '->', clickedSphere.userData.id);
                        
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
//                         }
                        
//                         // 重置状态
//                         const sourceSphere = nodeObjects.get(linkSource);
//                         if (sourceSphere) {
//                             sourceSphere.material.emissive.setHex(0x000000);
//                             sourceSphere.material.emissiveIntensity = 0;
//                         }
                        
//                         setIsCreatingLink(false);
//                         setLinkSource(null);
//                     }
//                 } else {
//                     // 正常选中模式
//                     if (currentSelectedSphere && currentSelectedSphere !== clickedSphere) {
//                         currentSelectedSphere.material.emissive.setHex(0x000000);
//                         currentSelectedSphere.material.emissiveIntensity = 0;
//                     }

//                     currentSelectedSphere = clickedSphere;
//                     currentSelectedSphere.material.emissive.setHex(colorConfig.highlightColor);
//                     currentSelectedSphere.material.emissiveIntensity = 0.8;
//                 }

//             } else {
//                 if (isCreatingLink && linkSource) {
//                     const sourceSphere = nodeObjects.get(linkSource);
//                     if (sourceSphere) {
//                         sourceSphere.material.emissive.setHex(0x000000);
//                         sourceSphere.material.emissiveIntensity = 0;
//                     }
//                     setIsCreatingLink(false);
//                     setLinkSource(null);
//                 } else if (currentSelectedSphere && !isCreatingLink) {
//                     currentSelectedSphere.material.emissive.setHex(0x000000);
//                     currentSelectedSphere.material.emissiveIntensity = 0;
//                     currentSelectedSphere = null;
//                 }
//             }
//         };

//         // 鼠标移动事件
//         const handleMouseMove = (event) => {
//             if (cleanupRef.current || !currentMount || currentSelectedSphere) return;
            
//             const rect = renderer.domElement.getBoundingClientRect();
//             mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
//             mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
//             raycaster.setFromCamera(mouse, camera);
//             const intersects = raycaster.intersectObjects(spheres);
            
//             spheres.forEach(sphere => {
//                 if (sphere.userData.isHovered) {
//                     sphere.material.emissive.setHex(0x000000);
//                     sphere.material.emissiveIntensity = 0;
//                     sphere.userData.isHovered = false;
//                 }
//             });
            
//             if (intersects.length > 0) {
//                 const hoveredSphere = intersects[0].object;
//                 hoveredSphere.material.emissive.setHex(isDarkMode ? 0xffffff : 0x000000);
//                 hoveredSphere.material.emissiveIntensity = 0.3;
//                 hoveredSphere.userData.isHovered = true;
//                 renderer.domElement.style.cursor = 'pointer';
                
//                 // 连线预览
//                 if (isCreatingLink && linkSource) {
//                     const sourceSphere = nodeObjects.get(linkSource);
//                     if (sourceSphere && hoveredSphere !== sourceSphere) {
//                         if (!tempLinkLine) {
//                             const lineGeometry = new THREE.BufferGeometry();
//                             const positions = new Float32Array(6);
//                             lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                            
//                             const tempLineMaterial = new THREE.LineBasicMaterial({ 
//                                 color: colorConfig.linkPreviewColor,
//                                 transparent: true,
//                                 opacity: 0.4,
//                                 linewidth: 2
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
                
//                 if (tempLinkLine) {
//                     scene.remove(tempLinkLine);
//                     tempLinkLine.geometry.dispose();
//                     tempLinkLine.material.dispose();
//                     tempLinkLine = null;
//                 }
//             }
//         };

//         // 键盘交互
//         const handleKeyDown = (event) => {
//             if (cleanupRef.current) return;
            
//             if (event.key === 'Escape') {
//                 if (currentSelectedSphere) {
//                     currentSelectedSphere.material.emissive.setHex(0x000000);
//                     currentSelectedSphere.material.emissiveIntensity = 0;
//                     currentSelectedSphere = null;
//                 }
//                 if (isCreatingLink && linkSource) {
//                     const sourceSphere = nodeObjects.get(linkSource);
//                     if (sourceSphere) {
//                         sourceSphere.material.emissive.setHex(0x000000);
//                         sourceSphere.material.emissiveIntensity = 0;
//                     }
//                     setIsCreatingLink(false);
//                     setLinkSource(null);
//                 }
//             }
//         };

//         // 添加事件监听器
//         renderer.domElement.addEventListener('click', handleCanvasClick);
//         renderer.domElement.addEventListener('mousemove', handleMouseMove);
//         window.addEventListener('keydown', handleKeyDown);

//         // 动画循环
//         const clock = new THREE.Clock();
//         let animationFrameId = null;
        
//         const animate = () => {
//             if (cleanupRef.current) return;
            
//             animationFrameId = requestAnimationFrame(animate);
            
//             const deltaTime = clock.getDelta();
//             const elapsedTime = clock.getElapsedTime();
            
//             // 星球浮动动画
//             if (!cleanupRef.current) {
//                 spheres.forEach((sphere, index) => {
//                     const originalPos = sphere.userData.originalPosition;
//                     const floatSpeed = 0.5 + index * 0.02;
                    
//                     sphere.position.x = originalPos.x + Math.sin(elapsedTime * floatSpeed + index) * 0.3;
//                     sphere.position.y = originalPos.y + Math.cos(elapsedTime * floatSpeed * 0.7 + index) * 0.2;
//                     sphere.position.z = originalPos.z + Math.sin(elapsedTime * floatSpeed * 0.3 + index) * 0.4;
                    
//                     sphere.rotation.y += deltaTime * 0.5;
//                     sphere.rotation.x += deltaTime * 0.2;
                    
//                     // 更新标签位置 - 添加浮动效果并面向相机
//                     const label = labels[index];
//                     if (label) {
//                         const labelOffset = 3 + Math.sin(elapsedTime * 0.3 + index) * 0.2;
//                         label.position.copy(sphere.position);
//                         label.position.y += labelOffset;
                        
//                         // 广告牌效果：标签始终面向相机
//                         label.lookAt(camera.position);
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
            
//             // 星空旋转
//             if (!cleanupRef.current) {
//                 stars.rotation.y += deltaTime * 0.02;
                
//                 controls.update();
//                 renderer.render(scene, camera);
//             }
//         };

//         animate();
        
//         // 窗口大小调整
//         const handleResize = () => {
//             if (cleanupRef.current || !currentMount) return;
            
//             camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
//             camera.updateProjectionMatrix();
//             renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
//         };
        
//         window.addEventListener('resize', handleResize);

//         // 清理函数
//         return () => {
//             console.log('清理ThreeJSPage 3D场景资源...');
//             cleanupRef.current = true;
//             isRendering.current = false;
            
//             if (animationFrameId) {
//                 cancelAnimationFrame(animationFrameId);
//             }
            
//             window.removeEventListener('resize', handleResize);
//             window.removeEventListener('keydown', handleKeyDown);
            
//             if (renderer && renderer.domElement) {
//                 renderer.domElement.removeEventListener('click', handleCanvasClick);
//                 renderer.domElement.removeEventListener('mousemove', handleMouseMove);
//             }
            
//             if (currentMount && renderer && renderer.domElement) {
//                 try {
//                     currentMount.removeChild(renderer.domElement);
//                 } catch (e) {
//                     console.warn('移除渲染器DOM元素失败:', e);
//                 }
//             }
            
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
            
//             console.log('ThreeJSPage 3D场景资源清理完成');
//         };
//     }, [graphData, colorMode, isCreatingLink, linkSource]);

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

//     // 加载状态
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
//                     正在生成3D知识宇宙...
//                 </h3>
//                 <p style={{ 
//                     color: colorMode === 'dark' ? '#a0a0c0' : '#666',
//                     marginTop: '10px' 
//                 }}>
//                     初始化三维场景中，请稍候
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
//                         <strong style={{ fontSize: '1.1rem' }}>API连接失败</strong>
//                     </div>
//                     <div style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>
//                         {error}<br/>
//                         <span style={{ opacity: 0.8 }}>当前显示模拟数据用于演示效果</span>
//                     </div>
//                 </div>
//             )}
            
//             {/* 控制栏 */}
//             <div style={{
//                 position: 'absolute',
//                 top: '20px',
//                 left: '20px',
//                 zIndex: 1000,
//                 display: 'flex',
//                 gap: '10px',
//                 flexWrap: 'wrap'
//             }}>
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
//                     🌟 知识宇宙统计
//                 </div>
//                 <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
//                     <span>星球数量:</span>
//                     <span style={{ 
//                         color: colorMode === 'dark' ? '#ff6b6b' : '#ff7b54', 
//                         fontWeight: 'bold' 
//                     }}>
//                         {graphData.nodes.length}
//                     </span>
//                 </div>
//                 <div style={{ display: 'flex', justifyContent: 'space-between' }}>
//                     <span>星际航线:</span>
//                     <span style={{ 
//                         color: colorMode === 'dark' ? '#45b7d1' : '#4d96ff', 
//                         fontWeight: 'bold' 
//                     }}>
//                         {graphData.links.length}
//                     </span>
//                 </div>
//             </div>
            
//             {/* 操作提示 */}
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
//                 <div style={{ marginBottom: '4px' }}>• 鼠标左键拖拽: 旋转视角</div>
//                 <div style={{ marginBottom: '4px' }}>• 鼠标滚轮: 缩放画面</div>
//                 <div style={{ marginBottom: '4px' }}>• 鼠标右键拖拽: 平移场景</div>
//                 <div style={{ marginBottom: '4px' }}>• ESC键: 取消选中/连线</div>
//                 <div>• 点击"创建连线"建立关联</div>
//             </div>
            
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
//                 padding: '10px 30px',
//                 borderRadius: '50px',
//                 backdropFilter: 'blur(10px)',
//                 border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`
//             }}>
//                 <h2 style={{ 
//                     margin: 0, 
//                     background: colorMode === 'dark' 
//                         ? 'linear-gradient(45deg, #4ecdc4, #44aadd)'
//                         : 'linear-gradient(45deg, #ff6b6b, #ff9a76)',
//                     WebkitBackgroundClip: 'text',
//                     WebkitTextFillColor: 'transparent',
//                     fontSize: '1.4rem'
//                 }}>
//                     3D知识宇宙
//                 </h2>
//                 <div style={{ 
//                     fontSize: '0.8rem', 
//                     color: colorMode === 'dark' ? '#a0a0c0' : '#666',
//                     marginTop: '4px'
//                 }}>
//                     可视化知识网络与关联
//                 </div>
//             </div>
            
//             <div ref={mountRef} style={{ 
//                 width: '100%', 
//                 height: '100%',
//                 cursor: isCreatingLink ? 'crosshair' : 'grab'
//             }} />
//         </div>
//     );
// }

// export default ThreeJSPage;