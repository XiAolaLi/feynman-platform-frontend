// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import * as d3 from 'd3-force-3d';
import TWEEN from '@tweenjs/tween.js';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
    const mountRef = useRef(null);
    const [knowledgePoints, setKnowledgePoints] = useState([]);
    const [selectedNode, setSelectedNode] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [stats, setStats] = useState({ nodes: 0, links: 0 });
    
    // 添加状态跟踪
    const isRendering = useRef(false);
    const cleanupRef = useRef(false);

    // 1. 获取知识点数据
    useEffect(() => {
        console.log('开始请求知识点数据...');
        setLoading(true);
        
        const controller = new AbortController();
        
        apiClient.get('/knowledge-points', { signal: controller.signal })
            .then(response => {
                console.log('知识点数据获取成功:', response.data);
                const data = Array.isArray(response.data) ? response.data : [];
                console.log(`获取到 ${data.length} 个知识点`);
                setKnowledgePoints(data);
                setLoading(false);
                setError(null);
            })
            .catch(error => {
                if (error.name === 'AbortError') {
                    console.log('请求被取消');
                    return;
                }
                
                console.error('获取知识点数据失败:', error);
                setLoading(false);
                
                if (error.response?.status === 404) {
                    setError('API /knowledge-points 未找到');
                } else if (error.response?.status === 401) {
                    setError('未授权，请先登录');
                } else {
                    setError('网络连接错误，请检查服务器状态');
                }
                
                // 使用模拟数据演示
                console.log('使用模拟数据进行演示...');
                const mockData = generateMockKnowledgeData();
                setKnowledgePoints(mockData);
            });
            
        return () => {
            controller.abort();
        };
    }, []);

    // 生成模拟知识点数据
    const generateMockKnowledgeData = () => {
        const mockNodes = [];
        const topics = [
            'JavaScript基础', 'React核心概念', 'Three.js入门', 'Node.js应用',
            'Python编程', '机器学习原理', '深度学习框架', '神经网络结构',
            '数据可视化技术', 'WebGL原理', 'HTML5特性', 'CSS3动画',
            'TypeScript类型', 'Vue.js响应式', '后端开发实践'
        ];
        
        for (let i = 0; i < 20; i++) {
            mockNodes.push({
                _id: `kp_${i + 1}`,
                title: topics[i] || `知识点${i + 1}`,
                content: `这是关于${topics[i] || `知识点${i + 1}`}的详细内容，包含核心概念、应用场景和实践案例。`,
                category: Math.floor(Math.random() * 5),
                createdAt: new Date(Date.now() - Math.random() * 1000000000).toISOString(),
                updatedAt: new Date().toISOString()
            });
        }
        
        console.log('模拟数据生成完成:', mockNodes.length);
        return mockNodes;
    };

    // 2. Three.js 主渲染逻辑 - 修复版本
    useEffect(() => {
        if (knowledgePoints.length === 0) return;
        if (isRendering.current) return;
        
        const currentMount = mountRef.current;
        if (!currentMount) return;
        
        // 检查是否已经渲染
        if (currentMount.children.length > 0) {
            console.log('已经渲染过了，跳过重复渲染');
            return;
        }

        console.log('开始渲染3D知识宇宙，知识点数:', knowledgePoints.length);
        isRendering.current = true;
        cleanupRef.current = false;

        // === 初始化Three.js场景 ===
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0a1a);

        const camera = new THREE.PerspectiveCamera(
            75,
            currentMount.clientWidth / currentMount.clientHeight,
            0.1,
            1000
        );
        camera.position.set(0, 20, 40);

        // 修复：改进渲染器配置
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: false,
            stencil: false,
            depth: true,
            logarithmicDepthBuffer: true // 避免深度冲突
        });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 限制像素比
        renderer.outputEncoding = THREE.sRGBEncoding;
        currentMount.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;

        // === 存储对象 ===
        const nodeObjects = new Map();
        const spheres = [];
        const lines = [];
        const materials = []; // 专门存储材质
        const geometries = []; // 专门存储几何体
        let simulation = null;

        // === 创建知识点节点（星球）===
        const sphereGeometry = new THREE.SphereGeometry(1.5, 32, 32);
        geometries.push(sphereGeometry);
        
        const colors = [
            0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7,
            0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0
        ];
        
        knowledgePoints.forEach((kp, index) => {
            const colorIndex = index % colors.length;
            const nodeMaterial = new THREE.MeshStandardMaterial({ 
                color: colors[colorIndex],
                metalness: 0.6,
                roughness: 0.4,
                emissive: new THREE.Color(colors[colorIndex]).multiplyScalar(0.2)
            });
            materials.push(nodeMaterial);
            
            const sphere = new THREE.Mesh(sphereGeometry, nodeMaterial);
            
            sphere.position.set(
                (Math.random() - 0.5) * 50,
                (Math.random() - 0.5) * 50,
                (Math.random() - 0.5) * 50
            );
            
            sphere.userData = { 
                id: kp._id,
                title: kp.title,
                content: kp.content,
                originalColor: colors[colorIndex],
                category: kp.category || 0
            };
            
            scene.add(sphere);
            nodeObjects.set(kp._id, sphere);
            spheres.push(sphere);
        });

        // === 应用力导向布局 ===
        const simulationData = knowledgePoints.map(kp => ({
            id: kp._id,
            x: nodeObjects.get(kp._id).position.x,
            y: nodeObjects.get(kp._id).position.y,
            z: nodeObjects.get(kp._id).position.z
        }));

        // 生成连接关系
        const links = [];
        for (let i = 0; i < knowledgePoints.length; i++) {
            for (let j = i + 1; j < knowledgePoints.length; j++) {
                const kp1 = knowledgePoints[i];
                const kp2 = knowledgePoints[j];
                const timeDiff = Math.abs(
                    new Date(kp1.createdAt).getTime() - 
                    new Date(kp2.createdAt).getTime()
                );
                
                if (kp1.category === kp2.category || 
                    timeDiff < 24 * 60 * 60 * 1000) {
                    links.push({
                        source: kp1._id,
                        target: kp2._id,
                        strength: 0.3 + Math.random() * 0.7
                    });
                }
            }
        }

        const maxLinks = Math.min(links.length, knowledgePoints.length * 3);
        const selectedLinks = links.slice(0, maxLinks);
        
        setStats({
            nodes: knowledgePoints.length,
            links: selectedLinks.length
        });

        simulation = d3.forceSimulation(simulationData)
            .force('charge', d3.forceManyBody().strength(-50))
            .force('center', d3.forceCenter(0, 0, 0).strength(0.1))
            .force('link', d3.forceLink(selectedLinks)
                .id(d => d.id)
                .distance(20)
                .strength(d => d.strength || 0.5))
            .force('collision', d3.forceCollide().radius(3))
            .alphaDecay(0.02)
            .velocityDecay(0.4);

        // === 创建连接线 ===
        const lineMaterial = new THREE.LineBasicMaterial({ 
            color: 0x4488ff, 
            transparent: true, 
            opacity: 0.3
        });
        materials.push(lineMaterial);
        
        selectedLinks.forEach(link => {
            const sourceNode = nodeObjects.get(link.source);
            const targetNode = nodeObjects.get(link.target);
            
            if (sourceNode && targetNode) {
                const lineGeometry = new THREE.BufferGeometry();
                const positions = new Float32Array(6);
                lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                geometries.push(lineGeometry);
                
                const line = new THREE.Line(lineGeometry, lineMaterial);
                
                line.userData = {
                    sourceId: link.source,
                    targetId: link.target,
                    geometry: lineGeometry
                };
                
                scene.add(line);
                lines.push(line);
            }
        });

        // === 添加光照 ===
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(20, 30, 20);
        scene.add(directionalLight);

        // === 添加星空背景 ===
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 1500;
        const starPositions = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount * 3; i += 3) {
            starPositions[i] = (Math.random() - 0.5) * 300;
            starPositions[i + 1] = (Math.random() - 0.5) * 300;
            starPositions[i + 2] = (Math.random() - 0.5) * 300;
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        geometries.push(starGeometry);
        
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.15,
            transparent: true,
            opacity: 0.7
        });
        materials.push(starMaterial);
        
        const stars = new THREE.Points(starGeometry, starMaterial);
        scene.add(stars);

        // === 鼠标交互：点击选中节点 ===
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let currentSelectedSphere = null;

        const handleCanvasClick = (event) => {
            if (cleanupRef.current) return;
            
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);

            if (intersects.length > 0) {
                const clickedSphere = intersects[0].object;
                
                // 恢复之前选中的节点颜色
                if (currentSelectedSphere && currentSelectedSphere !== clickedSphere) {
                    currentSelectedSphere.material.color.setHex(
                        currentSelectedSphere.userData.originalColor
                    );
                }

                // 高亮选中的节点
                currentSelectedSphere = clickedSphere;
                currentSelectedSphere.material.color.setHex(0xff0000);
                
                // 更新React状态
                setSelectedNode({
                    id: clickedSphere.userData.id,
                    title: clickedSphere.userData.title,
                    content: clickedSphere.userData.content
                });

                // 平滑移动到选中节点
                new TWEEN.Tween(camera.position)
                    .to({
                        x: clickedSphere.position.x * 0.7,
                        y: clickedSphere.position.y + 10,
                        z: clickedSphere.position.z + 15
                    }, 1000)
                    .easing(TWEEN.Easing.Quadratic.Out)
                    .start();

            } else {
                // 点击空白区域，取消选中
                if (currentSelectedSphere) {
                    currentSelectedSphere.material.color.setHex(
                        currentSelectedSphere.userData.originalColor
                    );
                    currentSelectedSphere = null;
                    setSelectedNode(null);
                }
            }
        };

        // 添加鼠标悬停效果
        const handleMouseMove = (event) => {
            if (cleanupRef.current || !currentMount || currentSelectedSphere) return;
            
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);
            
            // 重置所有悬停效果
            spheres.forEach(sphere => {
                if (sphere.userData.isHovered) {
                    sphere.material.color.setHex(sphere.userData.originalColor);
                    sphere.userData.isHovered = false;
                }
            });
            
            // 设置新的悬停效果
            if (intersects.length > 0) {
                const hoveredSphere = intersects[0].object;
                const originalColor = new THREE.Color(hoveredSphere.userData.originalColor);
                const hoverColor = originalColor.clone().multiplyScalar(1.3);
                hoveredSphere.material.color.set(hoverColor);
                hoveredSphere.userData.isHovered = true;
                renderer.domElement.style.cursor = 'pointer';
            } else {
                renderer.domElement.style.cursor = 'grab';
            }
        };

        // 添加键盘交互（ESC取消选中）
        const handleKeyDown = (event) => {
            if (cleanupRef.current) return;
            
            if (event.key === 'Escape') {
                if (currentSelectedSphere) {
                    currentSelectedSphere.material.color.setHex(
                        currentSelectedSphere.userData.originalColor
                    );
                    currentSelectedSphere = null;
                    setSelectedNode(null);
                }
            }
        };

        // 添加事件监听器
        renderer.domElement.addEventListener('click', handleCanvasClick);
        renderer.domElement.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('keydown', handleKeyDown);

        // === 动画循环 ===
        const clock = new THREE.Clock();
        let animationFrameId = null;
        
        const animate = () => {
            if (cleanupRef.current) return;
            
            animationFrameId = requestAnimationFrame(animate);
            
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();
            
            // 更新力导向模拟
            if (simulation && !cleanupRef.current) {
                simulation.tick();
                
                simulationData.forEach((nodeData, index) => {
                    const sphere = spheres[index];
                    if (sphere && !cleanupRef.current) {
                        const targetPos = new THREE.Vector3(
                            nodeData.x || 0,
                            nodeData.y || 0,
                            nodeData.z || 0
                        );
                        sphere.position.lerp(targetPos, 0.1);
                    }
                });
            }
            
            // 更新连接线位置
            if (!cleanupRef.current) {
                lines.forEach(line => {
                    const sourceNode = nodeObjects.get(line.userData.sourceId);
                    const targetNode = nodeObjects.get(line.userData.targetId);
                    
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
            }
            
            // 星球浮动动画
            if (!cleanupRef.current) {
                spheres.forEach((sphere, index) => {
                    const floatSpeed = 0.3 + index * 0.015;
                    sphere.position.y += Math.sin(elapsedTime * floatSpeed) * 0.01;
                    sphere.rotation.y += deltaTime * 0.3;
                });
            }
            
            // 星空旋转
            if (!cleanupRef.current) {
                stars.rotation.y += deltaTime * 0.01;
                
                // 更新TWEEN动画
                TWEEN.update();
                
                controls.update();
                renderer.render(scene, camera);
            }
        };

        animate();
        
        // === 窗口大小调整 ===
        const handleResize = () => {
            if (cleanupRef.current || !currentMount) return;
            
            camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        };
        
        window.addEventListener('resize', handleResize);

        // === 清理函数 ===
        return () => {
            console.log('清理3D场景资源...');
            cleanupRef.current = true;
            isRendering.current = false;
            
            // 停止动画
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }
            
            // 移除事件监听
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('keydown', handleKeyDown);
            
            if (renderer && renderer.domElement) {
                renderer.domElement.removeEventListener('click', handleCanvasClick);
                renderer.domElement.removeEventListener('mousemove', handleMouseMove);
            }
            
            // 移除渲染器
            if (currentMount && renderer && renderer.domElement) {
                try {
                    currentMount.removeChild(renderer.domElement);
                } catch (e) {
                    console.warn('移除渲染器DOM元素失败:', e);
                }
            }
            
            // 停止力模拟
            if (simulation) {
                try {
                    simulation.stop();
                    simulation.on('tick', null);
                } catch (e) {
                    console.warn('停止力模拟失败:', e);
                }
            }
            
            // 清理Three.js资源
            try {
                // 清理材质
                materials.forEach(material => {
                    if (material && material.dispose) {
                        material.dispose();
                        if (material.map) material.map.dispose();
                        if (material.lightMap) material.lightMap.dispose();
                        if (material.bumpMap) material.bumpMap.dispose();
                        if (material.normalMap) material.normalMap.dispose();
                        if (material.specularMap) material.specularMap.dispose();
                        if (material.envMap) material.envMap.dispose();
                    }
                });
                
                // 清理几何体
                geometries.forEach(geometry => {
                    if (geometry && geometry.dispose) {
                        geometry.dispose();
                    }
                });
                
                // 从场景中移除所有对象
                scene.traverse((object) => {
                    if (object.geometry) {
                        if (!geometries.includes(object.geometry)) {
                            object.geometry.dispose();
                        }
                    }
                    if (object.material) {
                        if (Array.isArray(object.material)) {
                            object.material.forEach(material => {
                                if (!materials.includes(material)) {
                                    material.dispose();
                                }
                            });
                        } else if (!materials.includes(object.material)) {
                            object.material.dispose();
                        }
                    }
                });
                
                // 清空场景
                scene.clear();
                
            } catch (error) {
                console.error('资源清理时出错:', error);
            }
            
            // 最后清理渲染器和控制器
            if (renderer) {
                try {
                    renderer.dispose();
                    renderer.forceContextLoss();
                    renderer.domElement = null;
                } catch (e) {
                    console.warn('清理渲染器失败:', e);
                }
            }
            
            if (controls) {
                try {
                    controls.dispose();
                } catch (e) {
                    console.warn('清理控制器失败:', e);
                }
            }
            
            // 清理引用
            nodeObjects.clear();
            spheres.length = 0;
            lines.length = 0;
            materials.length = 0;
            geometries.length = 0;
            
            console.log('3D场景资源清理完成');
        };
    }, [knowledgePoints]);

    // === 渲染UI ===
    if (loading) {
        return (
            <div style={{ 
                width: '100%', 
                height: '80vh', 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center', 
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 100%)',
                color: 'white'
            }}>
                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🌌</div>
                <h3 style={{ color: '#4ecdc4' }}>正在构建知识宇宙...</h3>
                <p style={{ color: '#a0a0c0', marginTop: '10px' }}>加载知识点数据并初始化三维场景</p>
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height: '80vh', position: 'relative' }}>
            {/* 错误提示 */}
            {error && (
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: 'rgba(255, 107, 107, 0.9)',
                    color: 'white',
                    padding: '15px',
                    borderRadius: '10px',
                    border: '2px solid #ff8e8e',
                    maxWidth: '400px',
                    backdropFilter: 'blur(10px)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                        <span style={{ fontSize: '1.5rem', marginRight: '10px' }}>⚠️</span>
                        <strong style={{ fontSize: '1.1rem' }}>数据加载失败</strong>
                    </div>
                    <div style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>
                        {error}<br/>
                        <span style={{ opacity: 0.8 }}>当前显示模拟数据进行演示</span>
                    </div>
                </div>
            )}
            
            {/* 数据统计 */}
            <div style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                zIndex: 1000,
                background: 'rgba(0, 0, 0, 0.7)',
                color: 'white',
                padding: '15px',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                minWidth: '180px'
            }}>
                <div style={{ marginBottom: '10px', color: '#4ecdc4', fontWeight: 'bold' }}>
                    📊 知识宇宙统计
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>知识星球:</span>
                    <span style={{ color: '#ff6b6b', fontWeight: 'bold' }}>{stats.nodes}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>知识连接:</span>
                    <span style={{ color: '#45b7d1', fontWeight: 'bold' }}>{stats.links}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>选中节点:</span>
                    <span style={{ color: '#ffd700', fontWeight: 'bold' }}>
                        {selectedNode ? '●' : '无'}
                    </span>
                </div>
            </div>
            
            {/* 操作指南 */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                right: '20px',
                zIndex: 1000,
                background: 'rgba(0, 0, 0, 0.7)',
                color: 'white',
                padding: '15px',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                fontSize: '14px',
                maxWidth: '250px'
            }}>
                <div style={{ color: '#ffd700', fontWeight: 'bold', marginBottom: '8px' }}>
                    🎮 操作指南
                </div>
                <div style={{ marginBottom: '4px' }}>• 左键拖拽：旋转视角</div>
                <div style={{ marginBottom: '4px' }}>• 滚轮：缩放画面</div>
                <div style={{ marginBottom: '4px' }}>• 右键拖拽：平移场景</div>
                <div style={{ marginBottom: '4px' }}>• 点击星球：查看详情</div>
                <div>• ESC键：取消选中</div>
            </div>
            
            {/* 选中节点信息面板 */}
            {selectedNode && (
                <div style={{
                    position: 'absolute',
                    bottom: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: 'rgba(0, 0, 0, 0.85)',
                    color: 'white',
                    padding: '20px',
                    borderRadius: '12px',
                    border: '2px solid rgba(255, 107, 107, 0.5)',
                    backdropFilter: 'blur(10px)',
                    maxWidth: '350px',
                    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)'
                }}>
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        marginBottom: '15px',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
                        paddingBottom: '10px'
                    }}>
                        <span style={{ 
                            fontSize: '2rem', 
                            marginRight: '12px',
                            color: '#ff6b6b'
                        }}>✨</span>
                        <div>
                            <h3 style={{ 
                                margin: 0, 
                                color: '#ff6b6b',
                                fontSize: '1.2rem'
                            }}>
                                {selectedNode.title}
                            </h3>
                            <div style={{ 
                                fontSize: '0.8rem', 
                                color: '#a0a0c0',
                                marginTop: '4px'
                            }}>
                                ID: {selectedNode.id}
                            </div>
                        </div>
                        <button 
                            onClick={() => setSelectedNode(null)}
                            style={{
                                marginLeft: 'auto',
                                background: 'rgba(255, 107, 107, 0.2)',
                                border: '1px solid rgba(255, 107, 107, 0.5)',
                                color: '#ff8e8e',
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
                        paddingRight: '10px'
                    }}>
                        {selectedNode.content}
                    </div>
                    
                    <div style={{ 
                        marginTop: '15px', 
                        paddingTop: '10px',
                        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                        fontSize: '0.85rem',
                        color: '#4ecdc4'
                    }}>
                        点击其他星球切换查看，按ESC取消选中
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
                color: 'white',
                textAlign: 'center',
                background: 'rgba(0, 0, 0, 0.5)',
                padding: '12px 35px',
                borderRadius: '50px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
                <h2 style={{ 
                    margin: 0, 
                    background: 'linear-gradient(45deg, #4ecdc4, #44aadd, #ff6b6b)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontSize: '1.5rem'
                }}>
                    🪐 3D知识宇宙
                </h2>
                <div style={{ 
                    fontSize: '0.8rem', 
                    color: '#a0a0c0',
                    marginTop: '4px'
                }}>
                    探索知识星球间的引力与连接
                </div>
            </div>
            
            {/* 渲染容器 */}
            <div 
                ref={mountRef} 
                style={{ 
                    width: '100%', 
                    height: '100%',
                    cursor: 'grab'
                }} 
            />
        </div>
    );
}

export default KnowledgeUniversePage;