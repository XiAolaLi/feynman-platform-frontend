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
    const [selectedNode, setSelectedNode] = useState(null);
    
    // 场景引用
    const sceneRef = useRef(null);
    const rendererRef = useRef(null);
    const controlsRef = useRef(null);
    const nodeObjectsRef = useRef(new Map());
    const lineObjectsRef = useRef([]);
    const animationIdRef = useRef(null);

    // 获取图谱数据
    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await apiClient.get('/graph/knowledge-map');
                const data = response.data;
                
                // 格式化数据
                const formattedData = {
                    nodes: data.nodes || [],
                    links: data.links || data.edges || []
                };
                
                setGraphData(formattedData);
                setLoading(false);
            } catch (error) {
                console.error('获取知识图谱数据失败:', error);
                
                // 生成模拟数据
                const mockData = generateMockData();
                setGraphData(mockData);
                setLoading(false);
            }
        };
        
        fetchData();
    }, []);

    // 生成模拟数据
    const generateMockData = () => {
        const nodes = [];
        const links = [];
        const topics = [
            '计算机网络', '软件体系结构', '数据挖掘', '机器学习',
            '深度学习', '神经网络', '数据可视化', 'Web开发',
            '数据库系统', '操作系统', '算法设计', '编程语言'
        ];
        
        // 创建节点
        for (let i = 0; i < 12; i++) {
            nodes.push({
                id: `node_${i + 1}`,
                name: topics[i] || `知识点${i + 1}`,
                value: `这是关于${topics[i] || `知识点${i + 1}`}的详细描述...`,
                category: Math.floor(Math.random() * 5)
            });
        }
        
        // 创建连接
        for (let i = 0; i < nodes.length; i++) {
            const connectionCount = Math.floor(Math.random() * 3) + 2;
            const connectedIndices = new Set();
            
            while (connectedIndices.size < connectionCount) {
                const randomIndex = Math.floor(Math.random() * nodes.length);
                if (randomIndex !== i) {
                    connectedIndices.add(randomIndex);
                }
            }
            
            connectedIndices.forEach(j => {
                links.push({
                    source: nodes[i].id,
                    target: nodes[j].id,
                    value: 0.5 + Math.random() * 1.5
                });
            });
        }
        
        return { nodes, links };
    };

    // 颜色配置
    const getColorConfig = () => {
        const baseConfig = {
            light: {
                backgroundColor: 0xf5f7fa,
                nodeColors: [
                    0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4,
                    0xff9a76, 0xdda0dd, 0x98d8c8, 0xffcc99,
                    0xff9a3c, 0x4d96ff, 0x6bcf7f, 0x118ab2
                ],
                lineColor: 0x666666,
                highlightColor: 0xff0000,
                textColor: '#333333'
            },
            dark: {
                backgroundColor: 0x121212,
                nodeColors: [
                    0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4,
                    0xffeaa7, 0xdda0dd, 0x98d8c8, 0xffcc99,
                    0x9d4edd, 0x4cc9f0, 0x4361ee, 0x7209b7
                ],
                lineColor: 0x4488ff,
                highlightColor: 0xffd700,
                textColor: '#ffffff'
            }
        };
        
        return baseConfig[colorMode];
    };

    // 初始化3D场景
    const initScene = () => {
        if (!mountRef.current) return;
        
        const colorConfig = getColorConfig();
        
        // 创建场景
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(colorConfig.backgroundColor);
        sceneRef.current = scene;
        
        // 创建相机
        const camera = new THREE.PerspectiveCamera(
            75,
            mountRef.current.clientWidth / mountRef.current.clientHeight,
            0.1,
            1000
        );
        camera.position.z = 25;
        camera.position.y = 15;
        
        // 创建渲染器
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        mountRef.current.appendChild(renderer.domElement);
        rendererRef.current = renderer;
        
        // 添加光源
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(20, 20, 20);
        scene.add(directionalLight);
        
        // 添加轨道控制器
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        
        // 双击恢复初始状态
        controls.addEventListener('dblclick', () => {
            controls.reset();
        });
        
        controlsRef.current = controls;
        
        return { scene, camera, renderer, controls };
    };

    // 创建节点
    const createNodes = (scene, nodes) => {
        const colorConfig = getColorConfig();
        const nodeObjects = new Map();
        const geometries = [];
        
        nodes.forEach((node, index) => {
            // 创建球体
            const geometry = new THREE.SphereGeometry(1.2, 32, 32);
            geometries.push(geometry);
            
            const colorIndex = index % colorConfig.nodeColors.length;
            const material = new THREE.MeshStandardMaterial({
                color: colorConfig.nodeColors[colorIndex],
                metalness: 0.3,
                roughness: 0.7
            });
            
            const sphere = new THREE.Mesh(geometry, material);
            
            // 随机位置
            const radius = 15;
            const angle = (Math.PI * 2 * index) / nodes.length;
            sphere.position.set(
                radius * Math.cos(angle),
                (Math.random() - 0.5) * 8,
                radius * Math.sin(angle)
            );
            
            sphere.userData = {
                id: node.id,
                name: node.name,
                value: node.value,
                originalColor: colorConfig.nodeColors[colorIndex],
                material: material
            };
            
            scene.add(sphere);
            nodeObjects.set(node.id, sphere);
        });
        
        nodeObjectsRef.current = nodeObjects;
        
        // 返回需要清理的几何体
        return geometries;
    };

    // 创建连接线
    const createLinks = (scene, links) => {
        const colorConfig = getColorConfig();
        const lineObjects = [];
        const geometries = [];
        
        links.forEach(link => {
            const sourceNode = nodeObjectsRef.current.get(link.source);
            const targetNode = nodeObjectsRef.current.get(link.target);
            
            if (sourceNode && targetNode) {
                const geometry = new THREE.BufferGeometry();
                const positions = new Float32Array(6);
                geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                geometries.push(geometry);
                
                const material = new THREE.LineBasicMaterial({ 
                    color: colorConfig.lineColor, 
                    transparent: true, 
                    opacity: 0.3
                });
                
                const line = new THREE.Line(geometry, material);
                line.userData = {
                    sourceId: link.source,
                    targetId: link.target,
                    geometry: geometry
                };
                
                scene.add(line);
                lineObjects.push(line);
            }
        });
        
        lineObjectsRef.current = lineObjects;
        
        return geometries;
    };

    // 更新连接线位置
    const updateLinkPositions = () => {
        lineObjectsRef.current.forEach(line => {
            const sourceNode = nodeObjectsRef.current.get(line.userData.sourceId);
            const targetNode = nodeObjectsRef.current.get(line.userData.targetId);
            
            if (sourceNode && targetNode) {
                const positions = line.userData.geometry.attributes.position.array;
                positions[0] = sourceNode.position.x;
                positions[1] = sourceNode.position.y;
                positions[2] = sourceNode.position.z;
                positions[3] = targetNode.position.x;
                positions[4] = targetNode.position.y;
                positions[5] = targetNode.position.z;
                line.userData.geometry.attributes.position.needsUpdate = true;
            }
        });
    };

    // 动画循环
    const animate = (scene, camera, renderer, controls) => {
        const clock = new THREE.Clock();
        
        const animationLoop = () => {
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();
            
            // 节点浮动动画
            Array.from(nodeObjectsRef.current.values()).forEach((node, index) => {
                const floatSpeed = 0.5 + index * 0.02;
                node.position.y += Math.sin(elapsedTime * floatSpeed) * 0.01;
                node.rotation.y += deltaTime * 0.5;
            });
            
            // 更新连接线
            updateLinkPositions();
            
            // 更新控制器
            controls.update();
            
            // 渲染
            renderer.render(scene, camera);
            
            animationIdRef.current = requestAnimationFrame(animationLoop);
        };
        
        animationLoop();
    };

    // 鼠标交互
    const setupInteractions = (scene, camera, renderer) => {
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        
        // 鼠标移动事件
        const onMouseMove = (event) => {
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const nodes = Array.from(nodeObjectsRef.current.values());
            const intersects = raycaster.intersectObjects(nodes);
            
            // 重置所有节点高亮
            nodes.forEach(node => {
                if (node.userData.isHovered) {
                    node.material.emissive.setHex(0x000000);
                    node.material.emissiveIntensity = 0;
                    node.userData.isHovered = false;
                }
            });
            
            // 高亮悬停节点
            if (intersects.length > 0) {
                const hoveredNode = intersects[0].object;
                hoveredNode.material.emissive.setHex(0xffffff);
                hoveredNode.material.emissiveIntensity = 0.2;
                hoveredNode.userData.isHovered = true;
                renderer.domElement.style.cursor = 'pointer';
            } else {
                renderer.domElement.style.cursor = 'grab';
            }
        };
        
        // 鼠标点击事件
        const onClick = (event) => {
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const nodes = Array.from(nodeObjectsRef.current.values());
            const intersects = raycaster.intersectObjects(nodes);
            
            if (intersects.length > 0) {
                const clickedNode = intersects[0].object;
                
                if (isCreatingLink) {
                    // 创建连线模式
                    if (!linkSource) {
                        // 选择第一个节点
                        setLinkSource(clickedNode.userData.id);
                        const colorConfig = getColorConfig();
                        clickedNode.material.emissive.setHex(colorConfig.highlightColor);
                        clickedNode.material.emissiveIntensity = 0.8;
                    } else if (linkSource !== clickedNode.userData.id) {
                        // 创建新连线
                        createNewLink(linkSource, clickedNode.userData.id);
                        
                        // 重置状态
                        const sourceNode = nodeObjectsRef.current.get(linkSource);
                        if (sourceNode) {
                            sourceNode.material.emissive.setHex(0x000000);
                            sourceNode.material.emissiveIntensity = 0;
                        }
                        
                        setIsCreatingLink(false);
                        setLinkSource(null);
                    }
                } else {
                    // 正常选中模式
                    setSelectedNode({
                        id: clickedNode.userData.id,
                        name: clickedNode.userData.name,
                        value: clickedNode.userData.value
                    });
                }
            } else if (isCreatingLink && linkSource) {
                // 点击空白处取消连线
                const sourceNode = nodeObjectsRef.current.get(linkSource);
                if (sourceNode) {
                    sourceNode.material.emissive.setHex(0x000000);
                    sourceNode.material.emissiveIntensity = 0;
                }
                setIsCreatingLink(false);
                setLinkSource(null);
            } else {
                // 点击空白处取消选中
                setSelectedNode(null);
            }
        };
        
        // 键盘事件
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                if (isCreatingLink && linkSource) {
                    const sourceNode = nodeObjectsRef.current.get(linkSource);
                    if (sourceNode) {
                        sourceNode.material.emissive.setHex(0x000000);
                        sourceNode.material.emissiveIntensity = 0;
                    }
                    setIsCreatingLink(false);
                    setLinkSource(null);
                }
                setSelectedNode(null);
            }
        };
        
        renderer.domElement.addEventListener('mousemove', onMouseMove);
        renderer.domElement.addEventListener('click', onClick);
        window.addEventListener('keydown', onKeyDown);
        
        return { onMouseMove, onClick, onKeyDown };
    };

    // 创建新连线
    const createNewLink = (sourceId, targetId) => {
        const scene = sceneRef.current;
        const colorConfig = getColorConfig();
        
        const sourceNode = nodeObjectsRef.current.get(sourceId);
        const targetNode = nodeObjectsRef.current.get(targetId);
        
        if (!sourceNode || !targetNode) return;
        
        // 创建几何体
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(6);
        positions[0] = sourceNode.position.x;
        positions[1] = sourceNode.position.y;
        positions[2] = sourceNode.position.z;
        positions[3] = targetNode.position.x;
        positions[4] = targetNode.position.y;
        positions[5] = targetNode.position.z;
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        // 创建材质
        const material = new THREE.LineBasicMaterial({ 
            color: colorConfig.highlightColor, 
            transparent: true, 
            opacity: 0.6
        });
        
        // 创建连线
        const line = new THREE.Line(geometry, material);
        line.userData = {
            sourceId: sourceId,
            targetId: targetId,
            geometry: geometry,
            isNew: true
        };
        
        scene.add(line);
        lineObjectsRef.current.push(line);
        
        // 更新数据
        const newLink = { source: sourceId, target: targetId, value: 1.0 };
        setGraphData(prev => ({
            ...prev,
            links: [...prev.links, newLink]
        }));
    };

    // 主渲染效果
    useEffect(() => {
        if (loading || !mountRef.current || graphData.nodes.length === 0) return;
        
        // 初始化场景
        const { scene, camera, renderer, controls } = initScene();
        
        // 创建节点和连接
        createNodes(scene, graphData.nodes);
        createLinks(scene, graphData.links);
        
        // 设置交互
        const { onMouseMove, onClick, onKeyDown } = setupInteractions(scene, camera, renderer);
        
        // 开始动画
        animate(scene, camera, renderer, controls);
        
        // 窗口大小调整
        const handleResize = () => {
            if (!mountRef.current) return;
            
            camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
        };
        
        window.addEventListener('resize', handleResize);
        
        // 清理函数
        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('keydown', onKeyDown);
            
            if (animationIdRef.current) {
                cancelAnimationFrame(animationIdRef.current);
            }
            
            if (renderer && renderer.domElement) {
                renderer.domElement.removeEventListener('mousemove', onMouseMove);
                renderer.domElement.removeEventListener('click', onClick);
            }
            
            if (mountRef.current && renderer && renderer.domElement) {
                mountRef.current.removeChild(renderer.domElement);
            }
            
            if (controls) {
                controls.dispose();
            }
            
            if (renderer) {
                renderer.dispose();
            }
        };
    }, [loading, graphData, colorMode]);

    // 切换颜色模式
    const toggleColorMode = () => {
        setColorMode(prev => prev === 'dark' ? 'light' : 'dark');
    };

    // 开始创建连线
    const startCreatingLink = () => {
        setIsCreatingLink(true);
        setLinkSource(null);
    };

    // 取消创建连线
    const cancelCreatingLink = () => {
        setIsCreatingLink(false);
        setLinkSource(null);
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-icon">🌌</div>
                <h3>正在构建知识宇宙...</h3>
                <p>加载知识点数据并初始化三维场景</p>
            </div>
        );
    }

    const colorConfig = getColorConfig();
    const isDark = colorMode === 'dark';

    return (
        <div className="knowledge-universe-container" style={{ 
            background: isDark ? '#0a0a1a' : '#f5f7fa',
            color: colorConfig.textColor
        }}>
            {/* 控制栏 */}
            <div className="control-bar">
                <button onClick={toggleColorMode} className="mode-toggle">
                    {isDark ? '🌙 深色模式' : '☀️ 浅色模式'}
                </button>
                
                <button 
                    onClick={isCreatingLink ? cancelCreatingLink : startCreatingLink}
                    className={`link-button ${isCreatingLink ? 'creating' : ''}`}
                >
                    {isCreatingLink ? '❌ 取消连线' : '🔗 创建连线'}
                </button>
            </div>

            {/* 创建连线提示 */}
            {isCreatingLink && (
                <div className="link-hint">
                    <div className="hint-content">
                        <span>🎯</span>
                        <div>
                            <strong>创建连接模式</strong>
                            <div>
                                {linkSource 
                                    ? '已选择源节点，请点击目标节点 (ESC取消)'
                                    : '请点击第一个知识点作为源节点 (ESC取消)'
                                }
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* 数据统计 */}
            <div className="stats-panel">
                <div className="stats-title">🌟 知识宇宙统计</div>
                <div className="stat-item">
                    <span>知识星球:</span>
                    <span className="stat-value">{graphData.nodes.length}</span>
                </div>
                <div className="stat-item">
                    <span>知识连接:</span>
                    <span className="stat-value">{graphData.links.length}</span>
                </div>
            </div>

            {/* 操作指南 */}
            <div className="instructions">
                <div className="instructions-title">🎮 操作指南</div>
                <div>• 左键拖拽：旋转视角</div>
                <div>• 滚轮：缩放画面</div>
                <div>• 右键拖拽：平移场景</div>
                <div>• 双击：恢复初始状态</div>
                <div>• ESC键：取消选中/连线</div>
            </div>

            {/* 选中节点信息 */}
            {selectedNode && (
                <div className="node-info-panel">
                    <div className="node-info-header">
                        <span className="node-icon">✨</span>
                        <div>
                            <h3>{selectedNode.name}</h3>
                            <div className="node-id">ID: {selectedNode.id}</div>
                        </div>
                        <button onClick={() => setSelectedNode(null)} className="close-button">
                            ×
                        </button>
                    </div>
                    <div className="node-content">
                        {selectedNode.value}
                    </div>
                </div>
            )}

            {/* 标题 */}
            <div className="title-panel">
                <h2>🪐 3D知识宇宙</h2>
                <div className="subtitle">探索知识星球间的引力与连接</div>
            </div>

            {/* 3D渲染容器 */}
            <div 
                ref={mountRef} 
                className="threejs-container"
                style={{ cursor: isCreatingLink ? 'crosshair' : 'grab' }}
            />
        </div>
    );
}

// 添加一些基本样式
const styles = `
    .knowledge-universe-container {
        width: 100%;
        height: 80vh;
        position: relative;
        transition: all 0.3s ease;
    }
    
    .loading-container {
        width: 100%;
        height: 80vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 100%);
        color: white;
    }
    
    .loading-icon {
        font-size: 4rem;
        margin-bottom: 20px;
    }
    
    .control-bar {
        position: absolute;
        top: 20px;
        left: 20px;
        z-index: 1000;
        display: flex;
        gap: 10px;
    }
    
    .mode-toggle, .link-button {
        padding: 10px 20px;
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: bold;
        backdrop-filter: blur(10px);
        transition: all 0.3s ease;
    }
    
    .mode-toggle {
        background: rgba(74, 107, 255, 0.8);
    }
    
    .mode-toggle:hover {
        background: rgba(74, 107, 255, 1);
    }
    
    .link-button {
        background: rgba(0, 255, 0, 0.8);
    }
    
    .link-button.creating {
        background: rgba(255, 0, 0, 0.8);
    }
    
    .link-button:hover {
        opacity: 0.9;
    }
    
    .link-hint {
        position: absolute;
        top: 70px;
        left: 20px;
        z-index: 1000;
        background: rgba(0, 255, 0, 0.2);
        color: #00ff00;
        padding: 12px 20px;
        border-radius: 8px;
        border: 2px solid #00ff00;
        backdrop-filter: blur(10px);
        max-width: 300px;
    }
    
    .hint-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .stats-panel {
        position: absolute;
        top: 20px;
        right: 20px;
        z-index: 1000;
        background: rgba(0, 0, 0, 0.7);
        color: white;
        padding: 15px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(10px);
        min-width: 180px;
    }
    
    .stats-title {
        margin-bottom: 10px;
        color: #4ecdc4;
        font-weight: bold;
    }
    
    .stat-item {
        display: flex;
        justify-content: space-between;
        margin-bottom: 5px;
    }
    
    .stat-value {
        font-weight: bold;
        color: #ff6b6b;
    }
    
    .instructions {
        position: absolute;
        bottom: 20px;
        right: 20px;
        z-index: 1000;
        background: rgba(0, 0, 0, 0.7);
        color: white;
        padding: 15px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(10px);
        font-size: 14px;
        max-width: 250px;
    }
    
    .instructions-title {
        color: #ffd700;
        font-weight: bold;
        margin-bottom: 8px;
    }
    
    .node-info-panel {
        position: absolute;
        bottom: 20px;
        left: 20px;
        z-index: 1000;
        background: rgba(0, 0, 0, 0.85);
        color: white;
        padding: 20px;
        border-radius: 12px;
        border: 2px solid rgba(255, 107, 107, 0.5);
        backdrop-filter: blur(10px);
        max-width: 350px;
        max-height: 300px;
        overflow: hidden;
    }
    
    .node-info-header {
        display: flex;
        align-items: center;
        margin-bottom: 15px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.2);
        padding-bottom: 10px;
    }
    
    .node-icon {
        font-size: 2rem;
        margin-right: 12px;
        color: #ff6b6b;
    }
    
    .node-id {
        font-size: 0.8rem;
        color: #a0a0c0;
        margin-top: 4px;
    }
    
    .close-button {
        margin-left: auto;
        background: rgba(255, 107, 107, 0.2);
        border: 1px solid rgba(255, 107, 107, 0.5);
        color: #ff8e8e;
        border-radius: 50%;
        width: 30px;
        height: 30px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.2rem;
    }
    
    .node-content {
        font-size: 0.95rem;
        line-height: 1.6;
        max-height: 200px;
        overflow-y: auto;
        padding-right: 10px;
        color: #e0e0e0;
    }
    
    .title-panel {
        position: absolute;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 1000;
        color: white;
        text-align: center;
        background: rgba(0, 0, 0, 0.5);
        padding: 12px 35px;
        border-radius: 50px;
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .title-panel h2 {
        margin: 0;
        background: linear-gradient(45deg, #4ecdc4, #44aadd, #ff6b6b);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        font-size: 1.5rem;
    }
    
    .subtitle {
        font-size: 0.8rem;
        color: #a0a0c0;
        margin-top: 4px;
    }
    
    .threejs-container {
        width: 100%;
        height: 100%;
    }
`;

// 将样式添加到文档中
const styleSheet = document.createElement("style");
styleSheet.textContent = styles;
document.head.appendChild(styleSheet);

export default KnowledgeUniversePage;