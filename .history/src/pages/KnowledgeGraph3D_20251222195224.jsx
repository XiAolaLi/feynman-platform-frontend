// src/pages/KnowledgeGraph3D.jsx
import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';

function KnowledgeGraph3D() {
    const mountRef = useRef(null);
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [colorMode, setColorMode] = useState('dark');
    const [selectedNode, setSelectedNode] = useState(null);
    const [isCreatingLink, setIsCreatingLink] = useState(false);
    const [linkSource, setLinkSource] = useState(null);
    const [stats, setStats] = useState({ nodes: 0, links: 0 });
    
    const sceneRef = useRef(null);
    const rendererRef = useRef(null);
    const controlsRef = useRef(null);
    const nodeObjectsRef = useRef(new Map());
    const lineObjectsRef = useRef([]);
    const animationIdRef = useRef(null);

    // 1. 获取图谱数据
    useEffect(() => {
        const fetchGraphData = async () => {
            console.log('开始请求知识图谱数据...');
            setLoading(true);
            
            try {
                const response = await apiClient.get('/graph/knowledge-map');
                const data = response.data;
                
                const formattedData = {
                    nodes: data.nodes || [],
                    links: data.links || data.edges || []
                };
                
                setGraphData(formattedData);
                setStats({
                    nodes: formattedData.nodes.length,
                    links: formattedData.links.length
                });
                setLoading(false);
                setError(null);
            } catch (error) {
                console.error('获取知识图谱数据失败:', error);
                setLoading(false);
                
                if (error.response?.status === 404) {
                    setError('API 未找到');
                } else if (error.response?.status === 401) {
                    setError('未授权，请先登录');
                } else {
                    setError('网络连接错误，请检查服务器状态');
                }
                
                // 使用模拟数据
                const mockData = generateMockData();
                setGraphData(mockData);
                setStats({
                    nodes: mockData.nodes.length,
                    links: mockData.links.length
                });
            }
        };
        
        fetchGraphData();
    }, []);

    // 生成模拟数据
    const generateMockData = () => {
        const mockNodes = [];
        const mockLinks = [];
        
        // 优化的颜色主题
        const topics = [
            '机器学习', '深度学习', '神经网络', '数据科学', '人工智能',
            '计算机视觉', '自然语言处理', '强化学习', '统计学', 'Python编程',
            '算法设计', '数据结构', '数据库系统', 'Web开发', '云计算',
            '网络安全', '移动开发', '前端框架', '后端架构', 'DevOps'
        ];
        
        for (let i = 0; i < 15; i++) {
            mockNodes.push({
                id: `node${i}`,
                name: topics[i] || `知识点${i}`,
                label: topics[i] || `概念${i}`,
                symbolSize: 15 + Math.random() * 20,
                value: `这是关于${topics[i] || `知识点${i}`}的详细描述...`,
                category: Math.floor(Math.random() * 5)
            });
        }
        
        // 创建关联关系
        for (let i = 0; i < mockNodes.length; i++) {
            const connectedCount = Math.floor(Math.random() * 3) + 1;
            const connected = new Set();
            
            while (connected.size < connectedCount) {
                const target = Math.floor(Math.random() * mockNodes.length);
                if (target !== i && !connected.has(target)) {
                    connected.add(target);
                    mockLinks.push({
                        source: mockNodes[i].id,
                        target: mockNodes[target].id,
                        value: 0.3 + Math.random() * 0.7
                    });
                }
            }
        }
        
        return { nodes: mockNodes, links: mockLinks };
    };

    // 2. 优化的颜色配置
    const getColorConfig = () => {
        if (colorMode === 'light') {
            return {
                // 浅色主题 - 温暖现代
                backgroundColor: 0xf8f9fa,
                nodeColors: [
                    0x4285F4, // Google Blue
                    0x34A853, // Google Green
                    0xFBBC05, // Google Yellow
                    0xEA4335, // Google Red
                    0x673AB7, // Deep Purple
                    0x009688, // Teal
                    0xFF9800, // Orange
                    0x795548, // Brown
                    0x607D8B, // Blue Grey
                    0x9C27B0, // Purple
                    0x3F51B5, // Indigo
                    0x00BCD4, // Cyan
                    0x8BC34A, // Light Green
                    0xFF5722, // Deep Orange
                    0x795548  // Brown
                ],
                lineColor: 0x90A4AE,
                highlightColor: 0xFF4081,
                ambientLightColor: 0xffffff,
                ambientLightIntensity: 0.6,
                directionalLightColor: 0xffffff,
                textColor: 0x333333,
                gridColor: 0xcccccc,
                starColor: 0xaaaaaa
            };
        } else {
            return {
                // 深色主题 - 专业现代
                backgroundColor: 0x121212,
                nodeColors: [
                    0x64B5F6, // Light Blue
                    0x81C784, // Light Green
                    0xFFD54F, // Light Yellow
                    0xFF8A65, // Light Orange
                    0xBA68C8, // Light Purple
                    0x4DB6AC, // Light Teal
                    0xFFB74D, // Light Orange
                    0xA1887F, // Light Brown
                    0x90A4AE, // Light Blue Grey
                    0xCE93D8, // Light Purple
                    0x7986CB, // Light Indigo
                    0x4FC3F7, // Light Cyan
                    0xAED581, // Light Light Green
                    0xFF8A80, // Light Deep Orange
                    0xBCAAA4  // Light Brown
                ],
                lineColor: 0x546E7A,
                highlightColor: 0xFF80AB,
                ambientLightColor: 0x333366,
                ambientLightIntensity: 0.3,
                directionalLightColor: 0xffffff,
                textColor: 0xffffff,
                gridColor: 0x333333,
                starColor: 0xffffff
            };
        }
    };

    // 3. 创建节点材质
    const createNodeMaterial = (color, isDarkMode) => {
        return new THREE.MeshPhongMaterial({
            color: color,
            shininess: 100,
            specular: isDarkMode ? 0x222222 : 0x111111,
            emissive: new THREE.Color(color).multiplyScalar(isDarkMode ? 0.2 : 0.1),
            emissiveIntensity: 0.3
        });
    };

    // 4. Three.js 初始化
    const initThreeJS = useCallback(() => {
        if (!mountRef.current || graphData.nodes.length === 0) return;
        
        const mount = mountRef.current;
        const colorConfig = getColorConfig();
        const isDarkMode = colorMode === 'dark';

        // 清理之前的场景
        if (rendererRef.current) {
            mount.removeChild(rendererRef.current.domElement);
        }

        // 创建场景
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(colorConfig.backgroundColor);
        sceneRef.current = scene;

        // 创建相机
        const camera = new THREE.PerspectiveCamera(
            60,
            mount.clientWidth / mount.clientHeight,
            0.1,
            2000
        );
        camera.position.set(0, 30, 60);

        // 创建渲染器
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        renderer.setSize(mount.clientWidth, mount.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        mount.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        // 创建控制器
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.rotateSpeed = 0.5;
        controls.enablePan = true;
        controls.panSpeed = 0.5;
        controls.minDistance = 10;
        controls.maxDistance = 200;
        controlsRef.current = controls;

        // 双击恢复初始状态
        renderer.domElement.addEventListener('dblclick', () => {
            controls.reset();
        });

        // 添加灯光
        const ambientLight = new THREE.AmbientLight(
            colorConfig.ambientLightColor,
            colorConfig.ambientLightIntensity
        );
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(
            colorConfig.directionalLightColor,
            0.8
        );
        directionalLight.position.set(30, 50, 30);
        directionalLight.castShadow = true;
        scene.add(directionalLight);

        // 添加辅助网格
        const gridHelper = new THREE.GridHelper(100, 20, colorConfig.gridColor, colorConfig.gridColor);
        gridHelper.position.y = -10;
        scene.add(gridHelper);

        // 创建节点
        const nodeObjects = new Map();
        const spheres = [];
        nodeObjectsRef.current = nodeObjects;
        lineObjectsRef.current = [];

        const sphereGeometry = new THREE.SphereGeometry(1, 32, 32);
        
        graphData.nodes.forEach((node, index) => {
            const colorIndex = index % colorConfig.nodeColors.length;
            const material = createNodeMaterial(colorConfig.nodeColors[colorIndex], isDarkMode);
            
            const sphere = new THREE.Mesh(sphereGeometry, material);
            
            // 分布位置
            const radius = 25;
            const angle = (Math.PI * 2 * index) / graphData.nodes.length;
            const heightVariation = Math.sin(angle * 2) * 5;
            
            sphere.position.set(
                radius * Math.cos(angle),
                heightVariation,
                radius * Math.sin(angle)
            );
            
            sphere.castShadow = true;
            sphere.receiveShadow = true;
            
            sphere.userData = {
                id: node.id,
                name: node.name || node.label,
                originalPosition: sphere.position.clone(),
                material: material,
                color: colorConfig.nodeColors[colorIndex]
            };
            
            scene.add(sphere);
            nodeObjects.set(node.id, sphere);
            spheres.push(sphere);

            // 创建标签
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = 256;
            canvas.height = 64;
            
            context.clearRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = isDarkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.9)';
            context.fillRect(0, 0, canvas.width, canvas.height);
            
            context.font = 'bold 20px Arial, "Microsoft YaHei", sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillStyle = colorConfig.textColor;
            
            const displayName = node.name?.length > 12 ? node.name.substring(0, 12) + '...' : node.name;
            context.fillText(displayName || `节点${index}`, canvas.width / 2, canvas.height / 2);
            
            const texture = new THREE.CanvasTexture(canvas);
            const labelMaterial = new THREE.SpriteMaterial({ 
                map: texture,
                transparent: true,
                opacity: 0.9
            });
            
            const label = new THREE.Sprite(labelMaterial);
            label.position.copy(sphere.position);
            label.position.y += 2.5;
            label.scale.set(10, 2.5, 1);
            label.userData = { id: node.id };
            
            scene.add(label);
        });

        // 创建连接线
        graphData.links.forEach(link => {
            const sourceNode = nodeObjects.get(link.source);
            const targetNode = nodeObjects.get(link.target);
            
            if (sourceNode && targetNode) {
                const lineGeometry = new THREE.BufferGeometry().setFromPoints([
                    sourceNode.position,
                    targetNode.position
                ]);
                
                const lineMaterial = new THREE.LineBasicMaterial({
                    color: colorConfig.lineColor,
                    transparent: true,
                    opacity: 0.6,
                    linewidth: 2
                });
                
                const line = new THREE.Line(lineGeometry, lineMaterial);
                line.userData = {
                    source: link.source,
                    target: link.target,
                    geometry: lineGeometry
                };
                
                scene.add(line);
                lineObjectsRef.current.push(line);
            }
        });

        // 交互系统
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let hoveredObject = null;

        const onMouseMove = (event) => {
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);
            
            // 清除之前的悬停效果
            if (hoveredObject) {
                hoveredObject.material.emissive.setHex(0x000000);
                hoveredObject.material.emissiveIntensity = 0;
                hoveredObject = null;
                renderer.domElement.style.cursor = 'grab';
            }
            
            // 设置新的悬停效果
            if (intersects.length > 0) {
                hoveredObject = intersects[0].object;
                hoveredObject.material.emissive.setHex(colorConfig.highlightColor);
                hoveredObject.material.emissiveIntensity = 0.5;
                renderer.domElement.style.cursor = 'pointer';
                
                // 高亮相关连线
                lineObjectsRef.current.forEach(line => {
                    if (line.userData.source === hoveredObject.userData.id || 
                        line.userData.target === hoveredObject.userData.id) {
                        line.material.color.setHex(colorConfig.highlightColor);
                        line.material.opacity = 0.9;
                    }
                });
            } else {
                // 恢复连线颜色
                lineObjectsRef.current.forEach(line => {
                    line.material.color.setHex(colorConfig.lineColor);
                    line.material.opacity = 0.6;
                });
            }
        };

        const onMouseClick = (event) => {
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);
            
            if (intersects.length > 0) {
                const clickedNode = intersects[0].object;
                
                if (isCreatingLink) {
                    // 创建连线模式
                    if (!linkSource) {
                        setLinkSource(clickedNode.userData.id);
                        clickedNode.material.emissive.setHex(colorConfig.highlightColor);
                        clickedNode.material.emissiveIntensity = 0.8;
                    } else if (linkSource !== clickedNode.userData.id) {
                        // 创建新连线
                        createNewLink(linkSource, clickedNode.userData.id, scene);
                        setIsCreatingLink(false);
                        setLinkSource(null);
                    }
                } else {
                    // 正常选中模式
                    setSelectedNode({
                        id: clickedNode.userData.id,
                        name: clickedNode.userData.name,
                        position: clickedNode.position
                    });
                }
            } else {
                if (isCreatingLink && linkSource) {
                    const sourceNode = nodeObjects.get(linkSource);
                    if (sourceNode) {
                        sourceNode.material.emissive.setHex(0x000000);
                    }
                    setIsCreatingLink(false);
                    setLinkSource(null);
                }
                setSelectedNode(null);
            }
        };

        renderer.domElement.addEventListener('mousemove', onMouseMove);
        renderer.domElement.addEventListener('click', onMouseClick);

        // 动画循环
        const animate = () => {
            animationIdRef.current = requestAnimationFrame(animate);
            
            // 节点浮动动画
            spheres.forEach((sphere, index) => {
                const time = Date.now() * 0.001;
                const originalPos = sphere.userData.originalPosition;
                
                sphere.position.x = originalPos.x + Math.sin(time * 0.5 + index) * 0.5;
                sphere.position.y = originalPos.y + Math.cos(time * 0.3 + index) * 0.3;
                sphere.position.z = originalPos.z + Math.sin(time * 0.2 + index) * 0.4;
                
                sphere.rotation.y += 0.01;
            });
            
            controls.update();
            renderer.render(scene, camera);
        };
        
        animate();

        // 窗口大小调整
        const onWindowResize = () => {
            camera.aspect = mount.clientWidth / mount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(mount.clientWidth, mount.clientHeight);
        };
        
        window.addEventListener('resize', onWindowResize);

        // 清理函数
        return () => {
            if (animationIdRef.current) {
                cancelAnimationFrame(animationIdRef.current);
            }
            
            window.removeEventListener('resize', onWindowResize);
            
            if (renderer && renderer.domElement) {
                renderer.domElement.removeEventListener('mousemove', onMouseMove);
                renderer.domElement.removeEventListener('click', onMouseClick);
                renderer.domElement.removeEventListener('dblclick', () => {});
                
                if (mount.contains(renderer.domElement)) {
                    mount.removeChild(renderer.domElement);
                }
            }
            
            if (controls) {
                controls.dispose();
            }
            
            if (renderer) {
                renderer.dispose();
            }
        };
    }, [graphData, colorMode, isCreatingLink, linkSource]);

    // 5. 创建新连线
    const createNewLink = (sourceId, targetId, scene) => {
        const sourceNode = nodeObjectsRef.current.get(sourceId);
        const targetNode = nodeObjectsRef.current.get(targetId);
        
        if (!sourceNode || !targetNode) return;
        
        const colorConfig = getColorConfig();
        
        // 创建新的连线
        const lineGeometry = new THREE.BufferGeometry().setFromPoints([
            sourceNode.position,
            targetNode.position
        ]);
        
        const lineMaterial = new THREE.LineBasicMaterial({
            color: colorConfig.highlightColor,
            transparent: true,
            opacity: 0.8,
            linewidth: 3
        });
        
        const line = new THREE.Line(lineGeometry, lineMaterial);
        line.userData = {
            source: sourceId,
            target: targetId,
            geometry: lineGeometry,
            isNew: true
        };
        
        scene.add(line);
        lineObjectsRef.current.push(line);
        
        // 更新数据状态
        const newLink = {
            source: sourceId,
            target: targetId,
            value: 1.0
        };
        
        setGraphData(prev => ({
            ...prev,
            links: [...prev.links, newLink]
        }));
        
        setStats(prev => ({
            ...prev,
            links: prev.links + 1
        }));
        
        console.log('创建新连线:', sourceId, '->', targetId);
    };

    // 6. 初始化Three.js
    useEffect(() => {
        if (graphData.nodes.length > 0 && !loading) {
            const cleanup = initThreeJS();
            return cleanup;
        }
    }, [graphData, colorMode, loading, initThreeJS]);

    // 7. UI渲染
    if (loading) {
        return (
            <div style={{ 
                width: '100%', 
                height: '80vh', 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center', 
                justifyContent: 'center',
                background: colorMode === 'dark' 
                    ? 'linear-gradient(135deg, #121212 0%, #1a1a1a 100%)' 
                    : 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
                color: colorMode === 'dark' ? 'white' : '#333'
            }}>
                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🌐</div>
                <h3 style={{ color: colorMode === 'dark' ? '#64B5F6' : '#4285F4' }}>
                    正在构建3D知识图谱...
                </h3>
                <p style={{ 
                    color: colorMode === 'dark' ? '#90A4AE' : '#666',
                    marginTop: '10px' 
                }}>
                    加载数据并初始化三维场景
                </p>
            </div>
        );
    }

    return (
        <div style={{ 
            width: '100%', 
            height: '80vh', 
            position: 'relative',
            background: colorMode === 'dark' ? '#121212' : '#f8f9fa'
        }}>
            {/* 错误提示 */}
            {error && (
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: colorMode === 'dark' 
                        ? 'rgba(234, 67, 53, 0.9)' 
                        : 'rgba(234, 67, 53, 0.8)',
                    color: 'white',
                    padding: '15px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.2)',
                    maxWidth: '400px',
                    backdropFilter: 'blur(10px)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.5rem' }}>⚠️</span>
                        <div>
                            <strong>数据加载失败</strong>
                            <div style={{ fontSize: '0.9rem', marginTop: '5px' }}>
                                {error}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {/* 控制栏 */}
            <div style={{
                position: 'absolute',
                top: '20px',
                left: '20px',
                zIndex: 1000,
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap'
            }}>
                <button
                    onClick={() => setColorMode(prev => prev === 'dark' ? 'light' : 'dark')}
                    style={{
                        padding: '10px 20px',
                        background: colorMode === 'dark' 
                            ? 'rgba(100, 181, 246, 0.8)' 
                            : 'rgba(66, 133, 244, 0.8)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontWeight: 'bold',
                        backdropFilter: 'blur(10px)',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                    }}
                >
                    {colorMode === 'dark' ? '🌙 深色模式' : '☀️ 浅色模式'}
                </button>

                <button
                    onClick={() => {
                        if (isCreatingLink) {
                            setIsCreatingLink(false);
                            setLinkSource(null);
                        } else {
                            setIsCreatingLink(true);
                        }
                    }}
                    style={{
                        padding: '10px 20px',
                        background: isCreatingLink 
                            ? 'rgba(234, 67, 53, 0.8)' 
                            : 'rgba(52, 168, 83, 0.8)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontWeight: 'bold',
                        backdropFilter: 'blur(10px)',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                    }}
                >
                    {isCreatingLink ? '❌ 取消连线' : '🔗 创建连线'}
                </button>
            </div>

            {/* 创建连线提示 */}
            {isCreatingLink && (
                <div style={{
                    position: 'absolute',
                    top: '70px',
                    left: '20px',
                    zIndex: 1000,
                    background: colorMode === 'dark' 
                        ? 'rgba(52, 168, 83, 0.2)' 
                        : 'rgba(52, 168, 83, 0.15)',
                    color: colorMode === 'dark' ? '#81C784' : '#34A853',
                    padding: '12px 20px',
                    borderRadius: '8px',
                    border: `1px solid ${colorMode === 'dark' ? '#81C784' : '#34A853'}`,
                    backdropFilter: 'blur(10px)',
                    maxWidth: '300px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.2rem' }}>🎯</span>
                        <div>
                            <strong>创建连接模式</strong>
                            <div style={{ fontSize: '0.9rem', marginTop: '5px' }}>
                                {linkSource ? 
                                    `已选择源节点，请点击目标节点` :
                                    `请点击第一个节点作为源节点`
                                }
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {/* 数据统计 */}
            <div style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                zIndex: 1000,
                background: colorMode === 'dark' 
                    ? 'rgba(18, 18, 18, 0.8)' 
                    : 'rgba(255, 255, 255, 0.9)',
                color: colorMode === 'dark' ? 'white' : '#333',
                padding: '15px',
                borderRadius: '10px',
                border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                backdropFilter: 'blur(10px)',
                minWidth: '180px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
                <div style={{ 
                    marginBottom: '10px', 
                    color: colorMode === 'dark' ? '#64B5F6' : '#4285F4', 
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <span>📊</span>
                    <span>知识图谱统计</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span>节点数量:</span>
                    <span style={{ 
                        color: colorMode === 'dark' ? '#81C784' : '#34A853', 
                        fontWeight: 'bold' 
                    }}>
                        {stats.nodes}
                    </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span>连接数量:</span>
                    <span style={{ 
                        color: colorMode === 'dark' ? '#FFD54F' : '#FBBC05', 
                        fontWeight: 'bold' 
                    }}>
                        {stats.links}
                    </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>密度:</span>
                    <span style={{ 
                        color: colorMode === 'dark' ? '#CE93D8' : '#673AB7', 
                        fontWeight: 'bold' 
                    }}>
                        {(stats.links / Math.max(stats.nodes * (stats.nodes - 1) / 2, 1)).toFixed(3)}
                    </span>
                </div>
            </div>
            
            {/* 操作指南 */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                right: '20px',
                zIndex: 1000,
                background: colorMode === 'dark' 
                    ? 'rgba(18, 18, 18, 0.8)' 
                    : 'rgba(255, 255, 255, 0.9)',
                color: colorMode === 'dark' ? 'white' : '#333',
                padding: '15px',
                borderRadius: '10px',
                border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                backdropFilter: 'blur(10px)',
                fontSize: '14px',
                maxWidth: '250px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
                <div style={{ 
                    color: colorMode === 'dark' ? '#FFD54F' : '#FBBC05', 
                    fontWeight: 'bold', 
                    marginBottom: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <span>🎮</span>
                    <span>操作指南</span>
                </div>
                <div style={{ marginBottom: '6px' }}>• 左键拖拽: 旋转视角</div>
                <div style={{ marginBottom: '6px' }}>• 滚轮: 缩放视图</div>
                <div style={{ marginBottom: '6px' }}>• 右键拖拽: 平移场景</div>
                <div style={{ marginBottom: '6px' }}>• 双击: 恢复初始状态</div>
                <div style={{ marginBottom: '6px' }}>• 悬停: 高亮节点和连接</div>
                <div>• ESC: 取消选中/连线</div>
            </div>
            
            {/* 选中节点信息 */}
            {selectedNode && (
                <div style={{
                    position: 'absolute',
                    bottom: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: colorMode === 'dark' 
                        ? 'rgba(18, 18, 18, 0.9)' 
                        : 'rgba(255, 255, 255, 0.95)',
                    color: colorMode === 'dark' ? 'white' : '#333',
                    padding: '20px',
                    borderRadius: '12px',
                    border: `1px solid ${colorMode === 'dark' ? 'rgba(100, 181, 246, 0.3)' : 'rgba(66, 133, 244, 0.3)'}`,
                    backdropFilter: 'blur(10px)',
                    maxWidth: '350px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
                }}>
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        marginBottom: '15px',
                        paddingBottom: '10px',
                        borderBottom: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`
                    }}>
                        <div style={{ 
                            width: '40px', 
                            height: '40px', 
                            background: colorMode === 'dark' ? '#64B5F6' : '#4285F4',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: '12px',
                            color: 'white',
                            fontWeight: 'bold'
                        }}>
                            {selectedNode.name?.charAt(0) || 'N'}
                        </div>
                        <div style={{ flex: 1 }}>
                            <h3 style={{ 
                                margin: 0, 
                                color: colorMode === 'dark' ? '#64B5F6' : '#4285F4',
                                fontSize: '1.2rem'
                            }}>
                                {selectedNode.name}
                            </h3>
                            <div style={{ 
                                fontSize: '0.8rem', 
                                color: colorMode === 'dark' ? '#90A4AE' : '#666',
                                marginTop: '4px'
                            }}>
                                ID: {selectedNode.id.substring(0, 8)}...
                            </div>
                        </div>
                        <button 
                            onClick={() => setSelectedNode(null)}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: colorMode === 'dark' ? '#90A4AE' : '#999',
                                cursor: 'pointer',
                                fontSize: '1.5rem',
                                padding: '5px'
                            }}
                        >
                            ×
                        </button>
                    </div>
                    
                    <div style={{ 
                        fontSize: '0.9rem', 
                        lineHeight: '1.6',
                        color: colorMode === 'dark' ? '#E0E0E0' : '#555'
                    }}>
                        这是一个知识节点。点击其他节点查看详细信息，或点击空白区域取消选择。
                    </div>
                </div>
            )}
            
            {/* 标题 */}
            <div style={{
                position: 'absolute',
                top: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 1000,
                textAlign: 'center',
                background: colorMode === 'dark' 
                    ? 'rgba(18, 18, 18, 0.7)' 
                    : 'rgba(255, 255, 255, 0.85)',
                padding: '12px 40px',
                borderRadius: '50px',
                backdropFilter: 'blur(10px)',
                border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
            }}>
                <h2 style={{ 
                    margin: 0, 
                    background: colorMode === 'dark' 
                        ? 'linear-gradient(45deg, #64B5F6, #CE93D8, #FFD54F)'
                        : 'linear-gradient(45deg, #4285F4, #673AB7, #FBBC05)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontSize: '1.5rem',
                    fontWeight: 'bold'
                }}>
                    🌐 3D知识图谱
                </h2>
                <div style={{ 
                    fontSize: '0.8rem', 
                    color: colorMode === 'dark' ? '#90A4AE' : '#666',
                    marginTop: '4px'
                }}>
                    可视化知识网络与关联关系
                </div>
            </div>
            
            {/* Three.js容器 */}
            <div ref={mountRef} style={{ 
                width: '100%', 
                height: '100%',
                cursor: isCreatingLink ? 'crosshair' : 'grab'
            }} />
        </div>
    );
}

export default KnowledgeGraph3D;