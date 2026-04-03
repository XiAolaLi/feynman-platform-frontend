// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
    const mountRef = useRef(null);
    const [knowledgePoints, setKnowledgePoints] = useState([]);
    const [selectedNode, setSelectedNode] = useState(null);
    const [loading, setLoading] = useState(true);
    const [colorMode, setColorMode] = useState('dark');
    const [isCreatingLink, setIsCreatingLink] = useState(false);
    const [linkSource, setLinkSource] = useState(null);
    
    // 场景引用
    const sceneRef = useRef(null);
    const rendererRef = useRef(null);
    const controlsRef = useRef(null);
    const nodeObjectsRef = useRef(new Map());
    const lineObjectsRef = useRef([]);
    const animationIdRef = useRef(null);

    // 获取知识点数据
    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await apiClient.get('/knowledge-points');
                const data = Array.isArray(response.data) ? response.data : [];
                setKnowledgePoints(data);
                setLoading(false);
            } catch (error) {
                console.error('获取知识点数据失败:', error);
                // 使用模拟数据
                const mockData = generateMockKnowledgeData();
                setKnowledgePoints(mockData);
                setLoading(false);
            }
        };
        
        fetchData();
    }, []);

    // 生成模拟知识点数据
    const generateMockKnowledgeData = () => {
        const topics = [
            'JavaScript基础', 'React核心概念', 'Three.js入门', 'Node.js应用',
            'Python编程', '机器学习原理', '深度学习框架', '神经网络结构'
        ];
        
        return topics.map((topic, i) => ({
            _id: `kp_${i + 1}`,
            title: topic,
            content: `这是关于${topic}的详细内容，包含核心概念、应用场景和实践案例。`,
            category: i % 5
        }));
    };

    // 颜色配置
    const getColorConfig = () => {
        return colorMode === 'light' ? {
            backgroundColor: 0xfff5e6,
            ambientLightColor: 0xffffff,
            ambientLightIntensity: 0.6,
            nodeColors: [
                0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4,
                0xff9a76, 0xdda0dd, 0x98d8c8, 0xf7b7a3
            ],
            lineColor: 0xff7b54,
            highlightColor: 0xff0000,
            linkPreviewColor: 0xff0000
        } : {
            backgroundColor: 0x0a0a2a,
            ambientLightColor: 0x4444ff,
            ambientLightIntensity: 0.3,
            nodeColors: [
                0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4,
                0xffeaa7, 0xdda0dd, 0x98d8c8, 0xf7b7a3
            ],
            lineColor: 0x4488ff,
            highlightColor: 0xffd700,
            linkPreviewColor: 0x00ff00
        };
    };

    // 初始化3D场景
    useEffect(() => {
        if (knowledgePoints.length === 0 || !mountRef.current) return;
        
        const colorConfig = getColorConfig();
        const isDarkMode = colorMode === 'dark';
        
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
        camera.position.set(0, 20, 40);
        
        // 创建渲染器
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        mountRef.current.appendChild(renderer.domElement);
        rendererRef.current = renderer;
        
        // 创建控制器
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        
        // 双击重置
        controls.addEventListener('dblclick', () => {
            controls.reset();
        });
        
        controlsRef.current = controls;
        
        // 创建光源
        const ambientLight = new THREE.AmbientLight(
            colorConfig.ambientLightColor,
            colorConfig.ambientLightIntensity
        );
        scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(20, 30, 20);
        scene.add(directionalLight);
        
        // 创建节点
        const nodeObjects = new Map();
        const spheres = [];
        
        knowledgePoints.forEach((kp, index) => {
            const colorIndex = index % colorConfig.nodeColors.length;
            const material = new THREE.MeshStandardMaterial({
                color: colorConfig.nodeColors[colorIndex],
                metalness: isDarkMode ? 0.8 : 0.3,
                roughness: isDarkMode ? 0.2 : 0.6,
                emissive: new THREE.Color(colorConfig.nodeColors[colorIndex]).multiplyScalar(isDarkMode ? 0.3 : 0.1),
                emissiveIntensity: isDarkMode ? 0.5 : 0.2
            });
            
            const sphere = new THREE.Mesh(
                new THREE.SphereGeometry(1.5, 32, 32),
                material
            );
            
            // 随机位置
            sphere.position.set(
                (Math.random() - 0.5) * 30,
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 30
            );
            
            sphere.userData = {
                id: kp._id,
                title: kp.title,
                content: kp.content,
                originalColor: colorConfig.nodeColors[colorIndex],
                material: material
            };
            
            sphere.castShadow = true;
            sphere.receiveShadow = true;
            
            scene.add(sphere);
            nodeObjects.set(kp._id, sphere);
            spheres.push(sphere);
            
            // 创建简单标签
            createTextLabel(sphere, kp.title, isDarkMode);
        });
        
        nodeObjectsRef.current = nodeObjects;
        
        // 创建连接线（基于分类和创建时间）
        const lines = [];
        const connections = [];
        
        knowledgePoints.forEach((kp1, i) => {
            knowledgePoints.forEach((kp2, j) => {
                if (i >= j) return;
                
                // 简单连接规则：同类别或相近创建时间
                if (kp1.category === kp2.category || Math.random() > 0.7) {
                    const sourceNode = nodeObjects.get(kp1._id);
                    const targetNode = nodeObjects.get(kp2._id);
                    
                    if (sourceNode && targetNode) {
                        const line = createConnectionLine(
                            sourceNode, 
                            targetNode, 
                            colorConfig.lineColor
                        );
                        scene.add(line);
                        lines.push(line);
                        connections.push({
                            source: kp1._id,
                            target: kp2._id
                        });
                    }
                }
            });
        });
        
        lineObjectsRef.current = lines;
        
        // 鼠标交互
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let currentSelectedSphere = null;
        let tempLinkLine = null;
        
        // 鼠标移动事件
        const onMouseMove = (event) => {
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);
            
            // 重置悬停效果
            spheres.forEach(sphere => {
                if (sphere.userData.isHovered) {
                    sphere.material.emissive.setHex(0x000000);
                    sphere.material.emissiveIntensity = 0;
                    sphere.userData.isHovered = false;
                }
            });
            
            // 设置悬停效果
            if (intersects.length > 0) {
                const hoveredSphere = intersects[0].object;
                hoveredSphere.material.emissive.setHex(isDarkMode ? 0xffffff : 0x000000);
                hoveredSphere.material.emissiveIntensity = 0.3;
                hoveredSphere.userData.isHovered = true;
                renderer.domElement.style.cursor = 'pointer';
                
                // 连线预览
                if (isCreatingLink && linkSource) {
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere && hoveredSphere !== sourceSphere) {
                        if (!tempLinkLine) {
                            tempLinkLine = createConnectionLine(
                                sourceSphere,
                                hoveredSphere,
                                colorConfig.linkPreviewColor,
                                0.4
                            );
                            scene.add(tempLinkLine);
                        } else {
                            updateConnectionLine(
                                tempLinkLine,
                                sourceSphere,
                                hoveredSphere
                            );
                        }
                    }
                }
            } else {
                renderer.domElement.style.cursor = 'grab';
                
                // 移除临时连线
                if (tempLinkLine) {
                    scene.remove(tempLinkLine);
                    tempLinkLine.geometry.dispose();
                    tempLinkLine.material.dispose();
                    tempLinkLine = null;
                }
            }
        };
        
        // 鼠标点击事件
        const onClick = (event) => {
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);
            
            if (intersects.length > 0) {
                const clickedSphere = intersects[0].object;
                
                if (isCreatingLink) {
                    // 创建连线模式
                    if (!linkSource) {
                        // 选择第一个节点
                        setLinkSource(clickedSphere.userData.id);
                        clickedSphere.material.emissive.setHex(colorConfig.linkPreviewColor);
                        clickedSphere.material.emissiveIntensity = 0.8;
                    } else if (linkSource !== clickedSphere.userData.id) {
                        // 创建新连线
                        createNewLink(linkSource, clickedSphere.userData.id, colorConfig);
                        
                        // 重置状态
                        const sourceSphere = nodeObjects.get(linkSource);
                        if (sourceSphere) {
                            sourceSphere.material.emissive.setHex(0x000000);
                            sourceSphere.material.emissiveIntensity = 0;
                        }
                        
                        setIsCreatingLink(false);
                        setLinkSource(null);
                    }
                } else {
                    // 正常选中模式
                    if (currentSelectedSphere && currentSelectedSphere !== clickedSphere) {
                        currentSelectedSphere.material.emissive.setHex(0x000000);
                        currentSelectedSphere.material.emissiveIntensity = 0;
                    }
                    
                    currentSelectedSphere = clickedSphere;
                    currentSelectedSphere.material.emissive.setHex(colorConfig.highlightColor);
                    currentSelectedSphere.material.emissiveIntensity = 0.8;
                    
                    setSelectedNode({
                        id: clickedSphere.userData.id,
                        title: clickedSphere.userData.title,
                        content: clickedSphere.userData.content
                    });
                }
            } else {
                // 点击空白处
                if (isCreatingLink && linkSource) {
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere) {
                        sourceSphere.material.emissive.setHex(0x000000);
                        sourceSphere.material.emissiveIntensity = 0;
                    }
                    setIsCreatingLink(false);
                    setLinkSource(null);
                } else if (currentSelectedSphere) {
                    currentSelectedSphere.material.emissive.setHex(0x000000);
                    currentSelectedSphere.material.emissiveIntensity = 0;
                    currentSelectedSphere = null;
                    setSelectedNode(null);
                }
            }
        };
        
        // 键盘事件
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                if (isCreatingLink && linkSource) {
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere) {
                        sourceSphere.material.emissive.setHex(0x000000);
                        sourceSphere.material.emissiveIntensity = 0;
                    }
                    setIsCreatingLink(false);
                    setLinkSource(null);
                }
                if (currentSelectedSphere) {
                    currentSelectedSphere.material.emissive.setHex(0x000000);
                    currentSelectedSphere.material.emissiveIntensity = 0;
                    currentSelectedSphere = null;
                    setSelectedNode(null);
                }
            }
        };
        
        // 添加事件监听
        renderer.domElement.addEventListener('mousemove', onMouseMove);
        renderer.domElement.addEventListener('click', onClick);
        window.addEventListener('keydown', onKeyDown);
        
        // 动画循环
        const clock = new THREE.Clock();
        
        const animate = () => {
            animationIdRef.current = requestAnimationFrame(animate);
            
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();
            
            // 节点浮动动画
            spheres.forEach((sphere, index) => {
                const floatSpeed = 0.3 + index * 0.015;
                sphere.position.y += Math.sin(elapsedTime * floatSpeed) * 0.01;
                sphere.rotation.y += deltaTime * 0.3;
                sphere.rotation.x += deltaTime * 0.15;
            });
            
            // 更新控制器
            controls.update();
            
            // 渲染
            renderer.render(scene, camera);
        };
        
        animate();
        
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
            
            if (controls) controls.dispose();
            if (renderer) renderer.dispose();
        };
    }, [knowledgePoints, colorMode, isCreatingLink, linkSource]);

    // 创建文本标签
    const createTextLabel = (sphere, title, isDarkMode) => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 200;
        canvas.height = 80;
        
        // 背景
        context.fillStyle = isDarkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.8)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        // 文字
        context.font = 'bold 20px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = isDarkMode ? '#ffffff' : '#333333';
        
        const displayTitle = title.length > 10 ? title.substring(0, 10) + '...' : title;
        context.fillText(displayTitle, canvas.width / 2, canvas.height / 2);
        
        const texture = new THREE.CanvasTexture(canvas);
        const labelMaterial = new THREE.SpriteMaterial({ 
            map: texture,
            transparent: true,
            opacity: 0.9
        });
        
        const label = new THREE.Sprite(labelMaterial);
        label.position.copy(sphere.position);
        label.position.y += 3;
        label.scale.set(8, 3, 1);
        
        sphere.parent.add(label);
    };

    // 创建连接线
    const createConnectionLine = (sourceNode, targetNode, color, opacity = 0.3) => {
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array([
            sourceNode.position.x, sourceNode.position.y, sourceNode.position.z,
            targetNode.position.x, targetNode.position.y, targetNode.position.z
        ]);
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const material = new THREE.LineBasicMaterial({ 
            color: color, 
            transparent: true, 
            opacity: opacity,
            linewidth: 2
        });
        
        const line = new THREE.Line(geometry, material);
        line.userData = {
            sourceId: sourceNode.userData.id,
            targetId: targetNode.userData.id,
            geometry: geometry
        };
        
        return line;
    };

    // 更新连接线
    const updateConnectionLine = (line, sourceNode, targetNode) => {
        const positions = line.geometry.attributes.position.array;
        positions[0] = sourceNode.position.x;
        positions[1] = sourceNode.position.y;
        positions[2] = sourceNode.position.z;
        positions[3] = targetNode.position.x;
        positions[4] = targetNode.position.y;
        positions[5] = targetNode.position.z;
        line.geometry.attributes.position.needsUpdate = true;
    };

    // 创建新连线
    const createNewLink = (sourceId, targetId, colorConfig) => {
        const scene = sceneRef.current;
        if (!scene) return;
        
        const sourceNode = nodeObjectsRef.current.get(sourceId);
        const targetNode = nodeObjectsRef.current.get(targetId);
        
        if (!sourceNode || !targetNode) return;
        
        const line = createConnectionLine(
            sourceNode,
            targetNode,
            colorConfig.highlightColor,
            0.6
        );
        
        scene.add(line);
        lineObjectsRef.current.push(line);
        
        // 这里可以添加API调用保存连线
        console.log('创建新连线:', sourceId, '->', targetId);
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

    // 切换颜色模式
    const toggleColorMode = () => {
        setColorMode(prev => prev === 'dark' ? 'light' : 'dark');
    };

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
                    ? 'linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 100%)' 
                    : 'linear-gradient(135deg, #fff5e6 0%, #ffcc99 100%)',
                color: colorMode === 'dark' ? 'white' : '#333'
            }}>
                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🌌</div>
                <h3 style={{ color: colorMode === 'dark' ? '#4ecdc4' : '#ff6b6b' }}>
                    正在构建知识宇宙...
                </h3>
            </div>
        );
    }

    const isDark = colorMode === 'dark';

    return (
        <div style={{ 
            width: '100%', 
            height: '80vh', 
            position: 'relative',
            background: isDark ? '#0a0a1a' : '#fff5e6'
        }}>
            {/* 控制栏 */}
            <div style={{
                position: 'absolute',
                top: '20px',
                left: '20px',
                zIndex: 1000,
                display: 'flex',
                gap: '10px'
            }}>
                <button
                    onClick={toggleColorMode}
                    style={{
                        padding: '10px 20px',
                        background: isDark 
                            ? 'rgba(74, 107, 255, 0.8)' 
                            : 'rgba(255, 154, 118, 0.8)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontWeight: 'bold',
                        backdropFilter: 'blur(10px)'
                    }}
                >
                    {isDark ? '🌙 深色模式' : '☀️ 浅色模式'}
                </button>

                <button
                    onClick={isCreatingLink ? cancelCreatingLink : startCreatingLink}
                    style={{
                        padding: '10px 20px',
                        background: isCreatingLink 
                            ? 'rgba(255, 0, 0, 0.8)' 
                            : 'rgba(0, 255, 0, 0.8)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontWeight: 'bold',
                        backdropFilter: 'blur(10px)'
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
                    background: isDark 
                        ? 'rgba(0, 255, 0, 0.3)' 
                        : 'rgba(0, 150, 0, 0.3)',
                    color: isDark ? '#00ff00' : '#006600',
                    padding: '12px 20px',
                    borderRadius: '8px',
                    border: `2px solid ${isDark ? '#00ff00' : '#006600'}`,
                    backdropFilter: 'blur(10px)',
                    maxWidth: '300px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.5rem' }}>🎯</span>
                        <div>
                            <strong>创建连接模式</strong>
                            <div style={{ fontSize: '0.9rem', marginTop: '5px' }}>
                                {linkSource ? 
                                    `已选择源节点，请点击目标节点 (ESC取消)` :
                                    `请点击第一个知识点作为源节点 (ESC取消)`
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
                background: isDark 
                    ? 'rgba(0, 0, 0, 0.7)' 
                    : 'rgba(255, 255, 255, 0.8)',
                color: isDark ? 'white' : '#333',
                padding: '15px',
                borderRadius: '10px',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'}`,
                backdropFilter: 'blur(10px)',
                minWidth: '180px'
            }}>
                <div style={{ 
                    marginBottom: '10px', 
                    color: isDark ? '#4ecdc4' : '#ff6b6b', 
                    fontWeight: 'bold' 
                }}>
                    📊 知识宇宙统计
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>知识星球:</span>
                    <span style={{ 
                        color: isDark ? '#ff6b6b' : '#ff7b54', 
                        fontWeight: 'bold' 
                    }}>
                        {knowledgePoints.length}
                    </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>知识连接:</span>
                    <span style={{ 
                        color: isDark ? '#45b7d1' : '#4d96ff', 
                        fontWeight: 'bold' 
                    }}>
                        {lineObjectsRef.current.length}
                    </span>
                </div>
            </div>
            
            {/* 操作指南 */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                right: '20px',
                zIndex: 1000,
                background: isDark 
                    ? 'rgba(0, 0, 0, 0.7)' 
                    : 'rgba(255, 255, 255, 0.8)',
                color: isDark ? 'white' : '#333',
                padding: '15px',
                borderRadius: '10px',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'}`,
                backdropFilter: 'blur(10px)',
                fontSize: '14px',
                maxWidth: '250px'
            }}>
                <div style={{ 
                    color: isDark ? '#ffd700' : '#ff7b54', 
                    fontWeight: 'bold', 
                    marginBottom: '8px' 
                }}>
                    🎮 操作指南
                </div>
                <div style={{ marginBottom: '4px' }}>• 左键拖拽：旋转视角</div>
                <div style={{ marginBottom: '4px' }}>• 滚轮：缩放画面</div>
                <div style={{ marginBottom: '4px' }}>• 右键拖拽：平移场景</div>
                <div style={{ marginBottom: '4px' }}>• 双击：恢复初始状态</div>
                <div style={{ marginBottom: '4px' }}>• 点击星球：查看详情</div>
                <div style={{ marginBottom: '4px' }}>• ESC键：取消选中/连线</div>
                <div>• 悬停：高亮显示</div>
            </div>
            
            {/* 选中节点信息 */}
            {selectedNode && (
                <div style={{
                    position: 'absolute',
                    bottom: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: isDark 
                        ? 'rgba(0, 0, 0, 0.85)' 
                        : 'rgba(255, 255, 255, 0.9)',
                    color: isDark ? 'white' : '#333',
                    padding: '20px',
                    borderRadius: '12px',
                    border: `2px solid ${isDark ? 'rgba(255, 107, 107, 0.5)' : 'rgba(255, 123, 84, 0.5)'}`,
                    backdropFilter: 'blur(10px)',
                    maxWidth: '350px',
                    maxHeight: '300px',
                    overflow: 'hidden'
                }}>
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        marginBottom: '15px',
                        borderBottom: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'}`,
                        paddingBottom: '10px'
                    }}>
                        <span style={{ 
                            fontSize: '2rem', 
                            marginRight: '12px',
                            color: isDark ? '#ff6b6b' : '#ff7b54'
                        }}>✨</span>
                        <div>
                            <h3 style={{ 
                                margin: 0, 
                                color: isDark ? '#ff6b6b' : '#ff7b54',
                                fontSize: '1.2rem'
                            }}>
                                {selectedNode.title}
                            </h3>
                            <div style={{ 
                                fontSize: '0.8rem', 
                                color: isDark ? '#a0a0c0' : '#666',
                                marginTop: '4px'
                            }}>
                                ID: {selectedNode.id}
                            </div>
                        </div>
                        <button 
                            onClick={() => setSelectedNode(null)}
                            style={{
                                marginLeft: 'auto',
                                background: isDark 
                                    ? 'rgba(255, 107, 107, 0.2)' 
                                    : 'rgba(255, 123, 84, 0.2)',
                                border: `1px solid ${isDark ? 'rgba(255, 107, 107, 0.5)' : 'rgba(255, 123, 84, 0.5)'}`,
                                color: isDark ? '#ff8e8e' : '#ff7b54',
                                borderRadius: '50%',
                                width: '30px',
                                height: '30px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.2rem'
                            }}
                        >
                            ×
                        </button>
                    </div>
                    
                    <div style={{ 
                        fontSize: '0.95rem', 
                        lineHeight: '1.6',
                        maxHeight: '200px',
                        overflowY: 'auto',
                        paddingRight: '10px',
                        color: isDark ? '#e0e0e0' : '#444'
                    }}>
                        {selectedNode.content}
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
                color: isDark ? 'white' : '#333',
                textAlign: 'center',
                background: isDark 
                    ? 'rgba(0, 0, 0, 0.5)' 
                    : 'rgba(255, 255, 255, 0.8)',
                padding: '12px 35px',
                borderRadius: '50px',
                backdropFilter: 'blur(10px)',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`
            }}>
                <h2 style={{ 
                    margin: 0, 
                    background: isDark 
                        ? 'linear-gradient(45deg, #4ecdc4, #44aadd, #ff6b6b)'
                        : 'linear-gradient(45deg, #ff6b6b, #ff9a76, #4d96ff)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontSize: '1.5rem'
                }}>
                    🪐 3D知识宇宙
                </h2>
                <div style={{ 
                    fontSize: '0.8rem', 
                    color: isDark ? '#a0a0c0' : '#666',
                    marginTop: '4px'
                }}>
                    探索知识星球间的引力与连接
                </div>
            </div>
            
            {/* 3D渲染容器 */}
            <div 
                ref={mountRef} 
                style={{ 
                    width: '100%', 
                    height: '100%',
                    cursor: isCreatingLink ? 'crosshair' : 'grab'
                }} 
            />
        </div>
    );
}

export default KnowledgeUniversePage;