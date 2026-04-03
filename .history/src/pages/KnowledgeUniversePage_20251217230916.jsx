// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import * as d3 from 'd3-force-3d';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
    const mountRef = useRef(null);
    const [knowledgePoints, setKnowledgePoints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedNodeData, setSelectedNodeData] = useState(null);
    const [showInfoPanel, setShowInfoPanel] = useState(false);

    // WebGL可用性检查函数
    function isWebGLAvailable() {
        try {
            const canvas = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && 
                (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
        } catch (e) {
            return false;
        }
    }

    // 1. 获取知识点数据
    useEffect(() => {
        console.log('开始请求知识点数据...');
        setLoading(true);
        
        // 检查WebGL支持
        if (!isWebGLAvailable()) {
            setError('您的浏览器不支持WebGL，无法显示3D效果。请尝试使用Chrome、Firefox或Edge浏览器。');
            setLoading(false);
            return;
        }
        
        apiClient.get('/knowledge-points')
            .then(response => {
                console.log('知识点数据获取成功:', response.data);
                setKnowledgePoints(response.data);
                setLoading(false);
                setError(null);
            })
            .catch(err => {
                console.error('Failed to fetch knowledge points', err);
                setLoading(false);
                
                if (err.response?.status === 404) {
                    setError('API /knowledge-points 未找到');
                } else if (err.response?.status === 401) {
                    setError('未授权，请先登录');
                } else {
                    setError('网络连接错误，请检查服务器状态');
                }
                
                // 使用模拟数据演示
                console.log('使用模拟数据进行演示...');
                const mockData = generateMockKnowledgeData();
                setKnowledgePoints(mockData);
            });
    }, []);

    // 生成模拟知识点数据（包含24小时内创建的关系）
    const generateMockKnowledgeData = () => {
        console.log('生成模拟知识点数据...');
        
        const mockPoints = [];
        const topics = [
            'JavaScript', 'React', 'Three.js', 'Node.js', 'Python',
            '机器学习', '深度学习', '神经网络', '数据可视化', 'WebGL',
            'HTML5', 'CSS3', 'TypeScript', 'Vue.js', '后端开发',
            '数据库', '算法', '数据结构', '计算机网络', '操作系统'
        ];
        
        // 生成20个模拟知识点
        for (let i = 0; i < 20; i++) {
            // 模拟创建时间（部分在24小时内，部分更早）
            const now = new Date();
            const hoursAgo = i < 12 ? Math.random() * 24 : 24 + Math.random() * 168; // 前12个在24小时内
            const createdAt = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
            
            mockPoints.push({
                _id: `kp${i + 1}`,
                title: topics[i] || `知识点${i + 1}`,
                content: `这是关于${topics[i] || `知识点${i + 1}`}的详细描述内容。这部分内容包含了相关的技术细节、应用场景和最佳实践，帮助学生深入理解这个概念在实际项目中的应用。`,
                createdAt: createdAt.toISOString(),
                category: ['前端', '后端', 'AI', '基础'][i % 4]
            });
        }
        
        console.log('模拟数据生成完成:', mockPoints.length);
        return mockPoints;
    };

    // 2. 当数据加载后，初始化3D场景
    useEffect(() => {
        if (knowledgePoints.length === 0 || !mountRef.current) return;

        const currentMount = mountRef.current;
        
        // 防止重复初始化
        if (currentMount.children.length > 0) {
            console.log('场景已初始化，跳过重复渲染');
            return;
        }

        console.log('开始渲染3D场景，知识点数:', knowledgePoints.length);

        let scene, camera, renderer, controls, simulation;
        const nodes = [];
        const lines = [];
        const nodeMap = new Map();
        
        // --- Three.js 基础设置 ---
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0a1a); // 深蓝色背景

        camera = new THREE.PerspectiveCamera(
            75,
            currentMount.clientWidth / currentMount.clientHeight,
            0.1,
            1000
        );
        camera.position.z = 50;
        camera.position.y = 20;

        renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            preserveDrawingBuffer: false,
            stencil: false,
            depth: true,
            premultipliedAlpha: false
        });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.autoClear = true;
        renderer.sortObjects = true;
        currentMount.appendChild(renderer.domElement);

        controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.rotateSpeed = 0.5;

        // 添加错误处理
        renderer.domElement.addEventListener('webglcontextlost', function(event) {
            event.preventDefault();
            console.warn('WebGL context lost');
        }, false);
        
        renderer.domElement.addEventListener('webglcontextrestored', function() {
            console.log('WebGL context restored');
        }, false);

        // --- 创建节点（知识星球）---
        // 颜色数组
        const colors = [
            0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7,
            0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0
        ];

        knowledgePoints.forEach((kp, index) => {
            const geometry = new THREE.SphereGeometry(1.5, 32, 32);
            const colorIndex = index % colors.length;
            
            // 修复材质创建，避免WebGL警告
            const material = new THREE.MeshStandardMaterial({ 
                color: colors[colorIndex],
                metalness: 0.6,
                roughness: 0.3,
                emissive: new THREE.Color(colors[colorIndex]).multiplyScalar(0.2),
                // 显式禁用所有纹理映射
                map: null,
                lightMap: null,
                aoMap: null,
                emissiveMap: null,
                bumpMap: null,
                normalMap: null,
                displacementMap: null,
                roughnessMap: null,
                metalnessMap: null,
                alphaMap: null,
                envMap: null
            });
            
            const sphere = new THREE.Mesh(geometry, material);
            
            // 随机初始位置
            sphere.position.set(
                (Math.random() - 0.5) * 100,
                (Math.random() - 0.5) * 100,
                (Math.random() - 0.5) * 100
            );
            
            // 将后端数据附加到3D对象上
            sphere.userData = { 
                id: kp._id, 
                title: kp.title, 
                content: kp.content,
                createdAt: new Date(kp.createdAt),
                originalColor: colors[colorIndex],
                originalScale: new THREE.Vector3(1, 1, 1)
            };
            
            scene.add(sphere);
            nodes.push(sphere);
            nodeMap.set(kp._id, sphere);
        });

        // --- 生成关系数据（24小时内创建的知识点互相连接）---
        console.log('生成关系数据...');
        const links = [];
        const now = new Date();
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        
        // 找到24小时内创建的知识点
        const recentPoints = knowledgePoints.filter(kp => 
            new Date(kp.createdAt) > twentyFourHoursAgo
        );
        
        console.log(`24小时内创建的知识点: ${recentPoints.length}个`);
        
        // 为24小时内创建的知识点建立连接
        if (recentPoints.length > 1) {
            for (let i = 0; i < recentPoints.length; i++) {
                for (let j = i + 1; j < recentPoints.length; j++) {
                    // 随机决定是否连接（约50%的概率）
                    if (Math.random() > 0.5) {
                        links.push({
                            source: recentPoints[i]._id,
                            target: recentPoints[j]._id
                        });
                    }
                }
            }
        }
        
        // 添加一些随机连接以丰富图谱
        for (let i = 0; i < Math.min(knowledgePoints.length * 0.5, 15); i++) {
            const sourceIndex = Math.floor(Math.random() * knowledgePoints.length);
            const targetIndex = Math.floor(Math.random() * knowledgePoints.length);
            if (sourceIndex !== targetIndex) {
                links.push({
                    source: knowledgePoints[sourceIndex]._id,
                    target: knowledgePoints[targetIndex]._id
                });
            }
        }
        
        console.log(`生成的总连接数: ${links.length}`);

        // --- 创建连接线 ---
        const lineMaterial = new THREE.LineBasicMaterial({ 
            color: 0x4488ff, 
            transparent: true, 
            opacity: 0.5,
            linewidth: 1
        });

        links.forEach(link => {
            const sourceNode = nodeMap.get(link.source);
            const targetNode = nodeMap.get(link.target);
            
            if (sourceNode && targetNode) {
                const points = [
                    sourceNode.position.clone(),
                    targetNode.position.clone()
                ];
                const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
                const line = new THREE.Line(lineGeometry, lineMaterial);
                
                line.userData = {
                    sourceId: link.source,
                    targetId: link.target,
                    originalColor: 0x4488ff
                };
                
                scene.add(line);
                lines.push(line);
            }
        });

        // --- 力导向模拟 ---
        console.log('初始化力导向模拟...');
        
        // 准备模拟所需的数据格式
        const forceData = knowledgePoints.map(kp => ({ 
            id: kp._id,
            x: nodeMap.get(kp._id).position.x,
            y: nodeMap.get(kp._id).position.y,
            z: nodeMap.get(kp._id).position.z
        }));

        // 创建力模拟器
        simulation = d3.forceSimulation(forceData)
            .alphaDecay(0.02)
            .velocityDecay(0.1)
            .force('charge', d3.forceManyBody()
                .strength(-100)
                .distanceMin(10)
                .distanceMax(200)
            )
            .force('center', d3.forceCenter(0, 0, 0).strength(0.1))
            .force('link', d3.forceLink(links)
                .id(d => d.id)
                .distance(40)
                .strength(0.3)
            )
            .force('collision', d3.forceManyBody().strength(-150).distanceMin(8));

        // --- 添加光照 ---
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        scene.add(ambientLight);
        
        const pointLight1 = new THREE.PointLight(0xffffff, 1.5, 200);
        pointLight1.position.set(30, 30, 30);
        scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0xffaa00, 0.8, 200);
        pointLight2.position.set(-30, -30, -30);
        scene.add(pointLight2);

        // --- 添加星空背景 ---
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 2000;
        const starPositions = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount * 3; i += 3) {
            starPositions[i] = (Math.random() - 0.5) * 400;
            starPositions[i + 1] = (Math.random() - 0.5) * 400;
            starPositions[i + 2] = (Math.random() - 0.5) * 400;
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        
        // 修复星空材质
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.2,
            transparent: true,
            opacity: 0.9,
            map: null,
            alphaMap: null
        });
        
        const stars = new THREE.Points(starGeometry, starMaterial);
        scene.add(stars);

        // --- 交互设置 ---
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let selectedNode = null;
        let isDragging = false;
        let mouseDownTime = 0;
        let mouseDownPosition = { x: 0, y: 0 };

        function onMouseDown(event) {
            if (event.button === 0) { // 左键
                mouseDownTime = Date.now();
                mouseDownPosition.x = event.clientX;
                mouseDownPosition.y = event.clientY;
                isDragging = false;
            }
        }
        
        function onMouseMove(event) {
            // 检测是否为拖拽操作
            const moveDistance = Math.sqrt(
                Math.pow(event.clientX - mouseDownPosition.x, 2) +
                Math.pow(event.clientY - mouseDownPosition.y, 2)
            );
            
            if (moveDistance > 5) {
                isDragging = true;
            }
        }
        
        function onMouseUp(event) {
            const clickDuration = Date.now() - mouseDownTime;
            const moveDistance = Math.sqrt(
                Math.pow(event.clientX - mouseDownPosition.x, 2) +
                Math.pow(event.clientY - mouseDownPosition.y, 2)
            );
            
            // 如果是左键点击（不是拖拽）
            if (event.button === 0 && clickDuration < 300 && moveDistance < 10) {
                // 将鼠标点击位置转换为标准化设备坐标
                const rect = renderer.domElement.getBoundingClientRect();
                mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
                mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
                // 通过相机和鼠标位置更新射线
                raycaster.setFromCamera(mouse, camera);
        
                // 计算射线相交的物体
                const intersects = raycaster.intersectObjects(nodes);
        
                if (intersects.length > 0) {
                    const clickedObject = intersects[0].object;
                    
                    // 如果之前有选中的，恢复原状
                    if (selectedNode && selectedNode !== clickedObject) {
                        selectedNode.material.color.setHex(selectedNode.userData.originalColor);
                        selectedNode.material.emissive.setHex(0x000000);
                        selectedNode.scale.copy(selectedNode.userData.originalScale);
                        
                        // 恢复相关连接线
                        lines.forEach(line => {
                            if (line.userData.sourceId === selectedNode.userData.id || 
                                line.userData.targetId === selectedNode.userData.id) {
                                line.material.color.setHex(line.userData.originalColor);
                                line.material.opacity = 0.5;
                            }
                        });
                    }
        
                    // 高亮新选中的节点
                    selectedNode = clickedObject;
                    clickedObject.material.color.setHex(0xff0000);
                    clickedObject.material.emissive.setHex(0xff0000);
                    clickedObject.scale.set(1.4, 1.4, 1.4);
                    
                    // 显示信息面板
                    setSelectedNodeData({
                        title: clickedObject.userData.title,
                        content: clickedObject.userData.content,
                        id: clickedObject.userData.id,
                        createdAt: clickedObject.userData.createdAt.toLocaleDateString()
                    });
                    setShowInfoPanel(true);
                    
                    // 高亮相关连接线
                    lines.forEach(line => {
                        if (line.userData.sourceId === clickedObject.userData.id || 
                            line.userData.targetId === clickedObject.userData.id) {
                            line.material.color.setHex(0x00ff00);
                            line.material.opacity = 0.9;
                        }
                    });
                } else {
                    // 点击空白区域，取消选中
                    if (selectedNode) {
                        selectedNode.material.color.setHex(selectedNode.userData.originalColor);
                        selectedNode.material.emissive.setHex(0x000000);
                        selectedNode.scale.copy(selectedNode.userData.originalScale);
                        selectedNode = null;
                        
                        // 恢复所有连接线
                        lines.forEach(line => {
                            line.material.color.setHex(line.userData.originalColor);
                            line.material.opacity = 0.5;
                        });
                        
                        setShowInfoPanel(false);
                        setSelectedNodeData(null);
                    }
                }
            }
            isDragging = false;
        }

        // 添加事件监听器
        window.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);

        // 双击重置视角
        renderer.domElement.addEventListener('dblclick', () => {
            controls.reset();
        });

        // 动画循环
        const clock = new THREE.Clock();
        let animationFrameId;
        
        const animate = () => {
            animationFrameId = requestAnimationFrame(animate);
            
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();

            // 更新力模拟
            if (simulation) {
                simulation.tick();
            }

            // 将模拟计算出的位置应用到Three.js的球体上
            if (forceData && nodes) {
                forceData.forEach((d, i) => {
                    if (nodes[i]) {
                        const nodeMesh = nodes[i];
                        // 平滑过渡到新位置
                        nodeMesh.position.lerp(new THREE.Vector3(d.x, d.y, d.z), 0.2);
                    }
                });
            }

            // 更新连接线位置
            lines.forEach(line => {
                const sourceNode = nodeMap.get(line.userData.sourceId);
                const targetNode = nodeMap.get(line.userData.targetId);
                
                if (sourceNode && targetNode) {
                    const points = [
                        sourceNode.position.clone(),
                        targetNode.position.clone()
                    ];
                    line.geometry.setFromPoints(points);
                    line.geometry.attributes.position.needsUpdate = true;
                }
            });

            // 添加轻微的浮动动画
            nodes.forEach((sphere, index) => {
                if (sphere && sphere !== selectedNode) {
                    const floatSpeed = 0.3 + index * 0.01;
                    sphere.position.y += Math.sin(elapsedTime * floatSpeed + index) * 0.02;
                    sphere.rotation.y += deltaTime * 0.2;
                } else if (sphere === selectedNode) {
                    // 选中节点有更明显的旋转动画
                    sphere.rotation.y += deltaTime * 1.2;
                    sphere.rotation.x += deltaTime * 0.6;
                }
            });
            
            // 星空缓慢旋转
            if (stars) {
                stars.rotation.y += deltaTime * 0.015;
                stars.rotation.x += deltaTime * 0.008;
            }
            
            if (controls) controls.update();
            if (renderer && scene && camera) renderer.render(scene, camera);
        };

        animate();
        
        // 窗口大小调整
        const handleResize = () => {
            if (!currentMount || !camera || !renderer) return;
            
            camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        };
        
        window.addEventListener('resize', handleResize);

        // 清理函数
        return () => {
            console.log('清理3D场景资源...');
            
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }
            
            window.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            window.removeEventListener('resize', handleResize);
            
            if (renderer && renderer.domElement) {
                renderer.domElement.removeEventListener('dblclick', () => {
                    if (controls) controls.reset();
                });
            }
            
            // 停止力模拟
            if (simulation) {
                simulation.stop();
                simulation = null;
            }
            
            // 清理资源
            nodes.forEach(node => {
                if (node.geometry) {
                    node.geometry.dispose();
                }
                if (node.material) {
                    if (Array.isArray(node.material)) {
                        node.material.forEach(material => material.dispose());
                    } else {
                        node.material.dispose();
                    }
                }
                if (node.parent) {
                    node.parent.remove(node);
                }
            });
            
            lines.forEach(line => {
                if (line.geometry) {
                    line.geometry.dispose();
                }
                if (line.material) {
                    line.material.dispose();
                }
                if (line.parent) {
                    line.parent.remove(line);
                }
            });
            
            // 清理其他资源
            if (starGeometry) starGeometry.dispose();
            if (starMaterial) starMaterial.dispose();
            if (lineMaterial) lineMaterial.dispose();
            
            if (scene) {
                scene.traverse(object => {
                    if (object.geometry) object.geometry.dispose();
                    if (object.material) {
                        if (Array.isArray(object.material)) {
                            object.material.forEach(material => material.dispose());
                        } else {
                            object.material.dispose();
                        }
                    }
                });
                scene.clear();
                scene = null;
            }
            
            if (renderer) {
                renderer.dispose();
                renderer.forceContextLoss();
                if (renderer.domElement && renderer.domElement.parentNode === currentMount) {
                    currentMount.removeChild(renderer.domElement);
                }
                renderer = null;
            }
            
            if (controls) {
                controls.dispose();
                controls = null;
            }
            
            // 清空数组引用
            nodes.length = 0;
            lines.length = 0;
            nodeMap.clear();
        };
    }, [knowledgePoints]);

    // 加载状态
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
                <div style={{ fontSize: '4rem', marginBottom: '20px', animation: 'spin 2s linear infinite' }}>
                    ⭐
                    <style>{`
                        @keyframes spin {
                            0% { transform: rotate(0deg); }
                            100% { transform: rotate(360deg); }
                        }
                    `}</style>
                </div>
                <h3 style={{ color: '#4ecdc4' }}>正在构建3D知识宇宙...</h3>
                <p style={{ color: '#a0a0c0', marginTop: '10px' }}>
                    初始化力导向图布局中，请稍候
                </p>
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height: 'calc(100vh - 60px)', position: 'relative' }}>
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
                        <span style={{ opacity: 0.8 }}>当前显示模拟数据用于演示效果</span>
                    </div>
                </div>
            )}
            
            {/* 选中的节点信息面板 */}
            {showInfoPanel && selectedNodeData && (
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: 'rgba(0, 0, 0, 0.85)',
                    color: 'white',
                    padding: '20px',
                    borderRadius: '15px',
                    border: '1px solid rgba(74, 144, 226, 0.6)',
                    backdropFilter: 'blur(15px)',
                    maxWidth: '400px',
                    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
                    animation: 'fadeIn 0.3s ease-in-out'
                }}>
                    <style>{`
                        @keyframes fadeIn {
                            from { opacity: 0; transform: translateY(-10px); }
                            to { opacity: 1; transform: translateY(0); }
                        }
                    `}</style>
                    
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        marginBottom: '15px',
                        borderBottom: '2px solid rgba(74, 144, 226, 0.4)',
                        paddingBottom: '10px'
                    }}>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            background: 'radial-gradient(circle, #ff6b6b, #ff3838)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: '12px',
                            boxShadow: '0 0 15px rgba(255, 107, 107, 0.5)'
                        }}>
                            <span style={{ fontSize: '1.2rem' }}>🌟</span>
                        </div>
                        <div style={{ flex: 1 }}>
                            <h3 style={{ 
                                margin: 0, 
                                color: '#4ecdc4',
                                fontSize: '1.4rem',
                                fontWeight: 'bold'
                            }}>
                                {selectedNodeData.title}
                            </h3>
                            <div style={{ 
                                fontSize: '0.85rem', 
                                color: '#a0a0c0',
                                marginTop: '4px'
                            }}>
                                ID: {selectedNodeData.id} | 创建: {selectedNodeData.createdAt}
                            </div>
                        </div>
                        <button 
                            onClick={() => {
                                setShowInfoPanel(false);
                                setSelectedNodeData(null);
                            }}
                            style={{
                                background: 'rgba(255, 107, 107, 0.2)',
                                border: '1px solid rgba(255, 107, 107, 0.5)',
                                color: 'white',
                                borderRadius: '50%',
                                width: '32px',
                                height: '32px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.2rem',
                                transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => e.target.style.background = 'rgba(255, 107, 107, 0.4)'}
                            onMouseLeave={(e) => e.target.style.background = 'rgba(255, 107, 107, 0.2)'}
                        >
                            ×
                        </button>
                    </div>
                    
                    <div style={{ 
                        fontSize: '1rem', 
                        lineHeight: '1.6',
                        color: '#e0e0e0',
                        marginBottom: '20px',
                        maxHeight: '300px',
                        overflowY: 'auto',
                        paddingRight: '10px'
                    }}>
                        {selectedNodeData.content}
                    </div>
                    
                    <div style={{ 
                        display: 'flex',
                        gap: '10px',
                        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                        paddingTop: '15px'
                    }}>
                        <button style={{
                            flex: 1,
                            background: 'linear-gradient(45deg, #4ecdc4, #44aadd)',
                            border: 'none',
                            color: 'white',
                            padding: '10px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                        onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                        >
                            查看详情
                        </button>
                        <button style={{
                            flex: 1,
                            background: 'rgba(255, 255, 255, 0.1)',
                            border: '1px solid rgba(255, 255, 255, 0.3)',
                            color: 'white',
                            padding: '10px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.2)'}
                        onMouseLeave={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.1)'}
                        >
                            相关知识点
                        </button>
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
                padding: '20px',
                borderRadius: '15px',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(10px)',
                minWidth: '200px',
                boxShadow: '0 5px 20px rgba(0, 0, 0, 0.3)'
            }}>
                <div style={{ 
                    marginBottom: '15px', 
                    color: '#4ecdc4', 
                    fontWeight: 'bold',
                    fontSize: '1.1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <span style={{ fontSize: '1.2rem' }}>📊</span>
                    <span>知识宇宙统计</span>
                </div>
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    marginBottom: '8px',
                    paddingBottom: '8px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                    <span>星球数量:</span>
                    <span style={{ color: '#ff6b6b', fontWeight: 'bold', fontSize: '1.1rem' }}>
                        {knowledgePoints.length}
                    </span>
                </div>
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                    paddingBottom: '8px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                    <span>24小时内:</span>
                    <span style={{ color: '#45b7d1', fontWeight: 'bold' }}>
                        {knowledgePoints.filter(kp => {
                            const now = new Date();
                            const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                            return new Date(kp.createdAt) > twentyFourHoursAgo;
                        }).length}
                    </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>连接关系:</span>
                    <span style={{ color: '#96ceb4', fontWeight: 'bold' }}>
                        {Math.floor(knowledgePoints.length * 1.2)}
                    </span>
                </div>
            </div>
            
            {/* 操作提示 */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                right: '20px',
                zIndex: 1000,
                background: 'rgba(0, 0, 0, 0.7)',
                color: 'white',
                padding: '20px',
                borderRadius: '15px',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(10px)',
                fontSize: '14px',
                maxWidth: '250px',
                boxShadow: '0 5px 20px rgba(0, 0, 0, 0.3)'
            }}>
                <div style={{ 
                    color: '#ffd700', 
                    fontWeight: 'bold', 
                    marginBottom: '12px',
                    fontSize: '1.1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <span style={{ fontSize: '1.2rem' }}>🎮</span>
                    <span>操作指南</span>
                </div>
                <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
                    <div style={{ 
                        background: 'rgba(255, 255, 255, 0.1)', 
                        padding: '4px 8px', 
                        borderRadius: '4px',
                        marginRight: '10px',
                        fontSize: '12px'
                    }}>左键拖拽</div>
                    <span>旋转视角</span>
                </div>
                <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
                    <div style={{ 
                        background: 'rgba(255, 255, 255, 0.1)', 
                        padding: '4px 8px', 
                        borderRadius: '4px',
                        marginRight: '10px',
                        fontSize: '12px'
                    }}>滚轮</div>
                    <span>缩放画面</span>
                </div>
                <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
                    <div style={{ 
                        background: 'rgba(255, 255, 255, 0.1)', 
                        padding: '4px 8px', 
                        borderRadius: '4px',
                        marginRight: '10px',
                        fontSize: '12px'
                    }}>右键拖拽</div>
                    <span>平移场景</span>
                </div>
                <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
                    <div style={{ 
                        background: 'rgba(255, 255, 255, 0.1)', 
                        padding: '4px 8px', 
                        borderRadius: '4px',
                        marginRight: '10px',
                        fontSize: '12px'
                    }}>左键点击</div>
                    <span>选中星球</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <div style={{ 
                        background: 'rgba(255, 255, 255, 0.1)', 
                        padding: '4px 8px', 
                        borderRadius: '4px',
                        marginRight: '10px',
                        fontSize: '12px'
                    }}>双击</div>
                    <span>重置视角</span>
                </div>
            </div>
            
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
                padding: '12px 40px',
                borderRadius: '50px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: '0 5px 20px rgba(0, 0, 0, 0.3)'
            }}>
                <h2 style={{ 
                    margin: 0, 
                    background: 'linear-gradient(45deg, #4ecdc4, #44aadd, #ff6b6b, #dda0dd)',
                    WebkitBackgroundClip: 'text', 
                    WebkitTextFillColor: 'transparent',
                    fontSize: '2rem',
                    fontWeight: 'bold'
                }}>
                    3D知识宇宙 - 力导向图布局
                </h2>
                <p style={{ 
                    margin: '8px 0 0 0', 
                    fontSize: '0.9rem', 
                    opacity: 0.8,
                    color: '#a0a0c0'
                }}>
                    点击星球查看详情，观察力导向图的自组织布局
                </p>
            </div>
            
            {/* 力导向图说明 - 增强版 */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                left: '20px',
                zIndex: 1000,
                background: 'rgba(0, 0, 0, 0.75)',
                color: 'white',
                padding: '18px',
                borderRadius: '15px',
                border: '1px solid rgba(68, 136, 255, 0.6)',
                backdropFilter: 'blur(10px)',
                maxWidth: '320px',
                boxShadow: '0 5px 20px rgba(0, 0, 0, 0.5)',
                pointerEvents: 'auto'
            }}>
                <div style={{ 
                    color: '#4ecdc4', 
                    fontWeight: 'bold', 
                    marginBottom: '12px',
                    fontSize: '1.2rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <span style={{ fontSize: '1.3rem' }}>⚛️</span>
                    <span>力导向图原理</span>
                </div>
                <div style={{ fontSize: '0.95rem', lineHeight: '1.6' }}>
                    <div style={{ 
                        marginBottom: '10px', 
                        display: 'flex', 
                        alignItems: 'center',
                        padding: '6px 0'
                    }}>
                        <div style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            background: '#ff6b6b',
                            marginRight: '10px',
                            boxShadow: '0 0 8px #ff6b6b'
                        }}/>
                        <span style={{ flex: 1 }}><strong style={{ color: '#ff6b6b' }}>排斥力：</strong>星球间互相排斥，避免重叠</span>
                    </div>
                    <div style={{ 
                        marginBottom: '10px', 
                        display: 'flex', 
                        alignItems: 'center',
                        padding: '6px 0'
                    }}>
                        <div style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            background: '#4ecdc4',
                            marginRight: '10px',
                            boxShadow: '0 0 8px #4ecdc4'
                        }}/>
                        <span style={{ flex: 1 }}><strong style={{ color: '#4ecdc4' }}>连接力：</strong>连接线将相关星球拉近</span>
                    </div>
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center',
                        padding: '6px 0'
                    }}>
                        <div style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            background: '#ffd700',
                            marginRight: '10px',
                            boxShadow: '0 0 8px #ffd700'
                        }}/>
                        <span style={{ flex: 1 }}><strong style={{ color: '#ffd700' }}>向心力：</strong>所有星球被拉向中心</span>
                    </div>
                </div>
                <div style={{ 
                    marginTop: '15px', 
                    paddingTop: '15px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.15)',
                    fontSize: '0.9rem',
                    color: '#a0a0c0',
                    fontStyle: 'italic'
                }}>
                    💡 绿色连接线表示选中星球的关联关系
                </div>
            </div>
            
            <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
        </div>
    );
}

export default KnowledgeUniversePage;