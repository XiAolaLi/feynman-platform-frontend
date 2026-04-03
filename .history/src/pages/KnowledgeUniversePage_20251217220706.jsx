// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { forceSimulation, forceManyBody, forceCenter, forceLink } from 'd3-force-3d';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
    const mountRef = useRef(null);
    const [knowledgePoints, setKnowledgePoints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedNodeData, setSelectedNodeData] = useState(null); // 用于UI显示选中节点信息

    // 1. 获取知识点数据
    useEffect(() => {
        console.log('开始请求知识点数据...');
        setLoading(true);
        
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

    // 生成模拟知识点数据
    const generateMockKnowledgeData = () => {
        console.log('生成模拟知识点数据...');
        
        const mockPoints = [];
        const topics = [
            'JavaScript', 'React', 'Three.js', 'Node.js', 'Python',
            '机器学习', '深度学习', '神经网络', '数据可视化', 'WebGL',
            'HTML5', 'CSS3', 'TypeScript', 'Vue.js', '后端开发'
        ];
        
        for (let i = 0; i < 15; i++) {
            mockPoints.push({
                _id: `kp${i + 1}`,
                title: topics[i] || `知识点${i + 1}`,
                content: `这是关于${topics[i] || `知识点${i + 1}`}的详细描述内容...`,
                createdAt: new Date().toISOString(),
                // 添加一些模拟的关系数据
                relatedPoints: Array.from({length: Math.floor(Math.random() * 4)}, (_, j) => {
                    const randomIndex = Math.floor(Math.random() * 15);
                    return randomIndex !== i ? `kp${randomIndex + 1}` : `kp${(randomIndex + 1) % 15 + 1}`;
                }).filter(Boolean)
            });
        }
        
        console.log('模拟数据生成完成:', mockPoints.length);
        return mockPoints;
    };

    // 2. 当数据加载后，初始化3D场景
    useEffect(() => {
        if (knowledgePoints.length === 0) return;

        const currentMount = mountRef.current;
        if (!currentMount) return;

        console.log('开始渲染3D场景，知识点数:', knowledgePoints.length);

        // --- Three.js 基础设置 ---
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0a1a);

        const camera = new THREE.PerspectiveCamera(
            75,
            currentMount.clientWidth / currentMount.clientHeight,
            0.1,
            1000
        );
        camera.position.z = 30;
        camera.position.y = 15;

        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        currentMount.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.rotateSpeed = 0.5;
        controls.minDistance = 5;
        controls.maxDistance = 100;

        // --- 核心：数据驱动创建对象 ---
        const nodes = [];
        const nodeMap = new Map(); // 用于快速查找节点
        
        // 使用漂亮的颜色数组
        const colors = [
            0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7,
            0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0
        ];

        // 创建节点
        knowledgePoints.forEach((kp, index) => {
            const geometry = new THREE.SphereGeometry(1.0, 32, 32);
            const colorIndex = index % colors.length;
            
            const material = new THREE.MeshStandardMaterial({ 
                color: colors[colorIndex],
                metalness: 0.5,
                roughness: 0.3,
                emissive: new THREE.Color(colors[colorIndex]).multiplyScalar(0.1)
            });
            
            const sphere = new THREE.Mesh(geometry, material);
            
            // 随机初始位置，而不是圆环分布
            sphere.position.set(
                (Math.random() - 0.5) * 40,
                (Math.random() - 0.5) * 40,
                (Math.random() - 0.5) * 40
            );
            
            // 将后端数据附加到3D对象上
            sphere.userData = { 
                id: kp._id, 
                title: kp.title, 
                content: kp.content,
                originalColor: colors[colorIndex],
                hovered: false,
                relatedPoints: kp.relatedPoints || []
            };
            
            scene.add(sphere);
            nodes.push(sphere);
            nodeMap.set(kp._id, sphere);
        });

        // --- 创建连接线（基于模拟的关系数据） ---
        const lines = [];
        const lineMaterial = new THREE.LineBasicMaterial({ 
            color: 0x4488ff, 
            transparent: true, 
            opacity: 0.3,
            linewidth: 1
        });

        // 生成连接数据
        const links = [];
        knowledgePoints.forEach(kp => {
            if (kp.relatedPoints && kp.relatedPoints.length > 0) {
                kp.relatedPoints.forEach(relatedId => {
                    if (nodeMap.has(relatedId)) {
                        links.push({
                            source: kp._id,
                            target: relatedId
                        });
                    }
                });
            }
        });

        // 创建连接线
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
                    targetId: link.target
                };
                
                scene.add(line);
                lines.push(line);
            }
        });

        // --- 力导向模拟 ---
        // 准备模拟所需的数据格式
        const forceData = knowledgePoints.map(kp => ({ 
            id: kp._id,
            x: nodeMap.get(kp._id).position.x,
            y: nodeMap.get(kp._id).position.y,
            z: nodeMap.get(kp._id).position.z
        }));

        // 创建力模拟器
        const simulation = forceSimulation(forceData)
            .alphaDecay(0.02) // 设置衰减系数，使模拟逐渐停止
            .velocityDecay(0.1) // 速度衰减
            .force('charge', forceManyBody()
                .strength(-80) // 排斥力强度
                .distanceMin(5) // 最小距离
                .distanceMax(100) // 最大距离
            )
            .force('center', forceCenter(0, 0, 0).strength(0.05)) // 向中心的拉力
            .force('link', forceLink(links)
                .id(d => d.id)
                .distance(20) // 连接线理想长度
                .strength(0.3) // 连接强度
            )
            .force('collision', forceManyBody().strength(-100).distanceMin(2)); // 碰撞检测

        // 添加光照
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
        scene.add(ambientLight);
        
        const pointLight1 = new THREE.PointLight(0xffffff, 1, 100);
        pointLight1.position.set(20, 20, 20);
        scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0xffaa00, 0.5, 100);
        pointLight2.position.set(-20, -20, -20);
        scene.add(pointLight2);

        // 添加星空背景
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 1500;
        const starPositions = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount * 3; i += 3) {
            starPositions[i] = (Math.random() - 0.5) * 300;
            starPositions[i + 1] = (Math.random() - 0.5) * 300;
            starPositions[i + 2] = (Math.random() - 0.5) * 300;
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.15,
            transparent: true,
            opacity: 0.8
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
            mouseDownTime = Date.now();
            mouseDownPosition.x = event.clientX;
            mouseDownPosition.y = event.clientY;
            
            if (event.button === 0) {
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
            
            // 如果是左键释放、点击时间短、移动距离小，则认为是点击而非拖拽
            if (event.button === 0 && clickDuration < 300 && moveDistance < 10) {
                // 将鼠标点击位置转换为标准化设备坐标
                mouse.x = (event.clientX / currentMount.clientWidth) * 2 - 1;
                mouse.y = - (event.clientY / currentMount.clientHeight) * 2 + 1;
        
                // 通过相机和鼠标位置更新射线
                raycaster.setFromCamera(mouse, camera);
        
                // 计算射线相交的物体
                const intersects = raycaster.intersectObjects(nodes);
        
                if (intersects.length > 0) {
                    const clickedObject = intersects[0].object;
                    
                    // 如果之前有选中的，恢复原来的颜色
                    if (selectedNode && selectedNode !== clickedObject) {
                        selectedNode.material.color.setHex(selectedNode.userData.originalColor);
                        selectedNode.material.emissive.setHex(0x000000);
                        selectedNode.scale.set(1, 1, 1);
                    }
        
                    // 高亮新选中的节点
                    selectedNode = clickedObject;
                    selectedNode.material.color.setHex(0xff0000);
                    selectedNode.material.emissive.setHex(0xff0000);
                    selectedNode.scale.set(1.3, 1.3, 1.3);
                    
                    // 显示信息
                    console.log('选中知识点:', clickedObject.userData);
                    setSelectedNodeData({
                        title: clickedObject.userData.title,
                        content: clickedObject.userData.content,
                        id: clickedObject.userData.id
                    });
                    
                    // 高亮相关连接线
                    lines.forEach(line => {
                        if (line.userData.sourceId === clickedObject.userData.id || 
                            line.userData.targetId === clickedObject.userData.id) {
                            line.material.opacity = 0.8;
                            line.material.color.setHex(0x00ff00);
                        } else {
                            line.material.opacity = 0.3;
                            line.material.color.setHex(0x4488ff);
                        }
                    });
                } else {
                    // 点击空白区域，取消选中
                    if (selectedNode) {
                        selectedNode.material.color.setHex(selectedNode.userData.originalColor);
                        selectedNode.material.emissive.setHex(0x000000);
                        selectedNode.scale.set(1, 1, 1);
                        selectedNode = null;
                        setSelectedNodeData(null);
                        
                        // 恢复所有连接线
                        lines.forEach(line => {
                            line.material.opacity = 0.3;
                            line.material.color.setHex(0x4488ff);
                        });
                    }
                }
            }
            isDragging = false;
        }

        // 悬停效果
        function onMouseMoveForHover(event) {
            if (isDragging || selectedNode) return;
            
            // 更新鼠标位置用于悬停检测
            mouse.x = (event.clientX / currentMount.clientWidth) * 2 - 1;
            mouse.y = - (event.clientY / currentMount.clientHeight) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(nodes);
            
            // 移除之前的所有悬停效果
            nodes.forEach(node => {
                if (node.userData.hovered && node !== selectedNode) {
                    node.scale.set(1, 1, 1);
                    node.material.emissive.setHex(0x000000);
                    node.userData.hovered = false;
                }
            });
            
            // 添加新的悬停效果
            if (intersects.length > 0) {
                const hoveredObject = intersects[0].object;
                if (hoveredObject !== selectedNode) {
                    hoveredObject.scale.set(1.2, 1.2, 1.2);
                    hoveredObject.material.emissive.setHex(0x444444);
                    hoveredObject.userData.hovered = true;
                }
            }
        }

        // 添加事件监听器
        window.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mousemove', onMouseMoveForHover);
        window.addEventListener('mouseup', onMouseUp);

        // 动画循环
        const clock = new THREE.Clock();
        
        const animate = () => {
            requestAnimationFrame(animate);
            
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();

            // 更新力模拟
            simulation.tick();

            // 将模拟计算出的位置应用到Three.js的球体上
            forceData.forEach((d, i) => {
                const nodeMesh = nodes[i];
                // 平滑过渡到新位置
                nodeMesh.position.lerp(new THREE.Vector3(d.x, d.y, d.z), 0.2);
            });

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

            // 星球浮动动画（小幅随机浮动）
            nodes.forEach((sphere, index) => {
                if (sphere !== selectedNode) {
                    const floatSpeed = 0.5 + index * 0.01;
                    sphere.position.y += Math.sin(elapsedTime * floatSpeed + index) * 0.02;
                    sphere.rotation.y += deltaTime * 0.3;
                    sphere.rotation.x += deltaTime * 0.1;
                } else {
                    // 选中节点有特殊动画
                    sphere.rotation.y += deltaTime * 1.5;
                    sphere.rotation.x += deltaTime * 0.5;
                }
            });
            
            // 星空缓慢旋转
            stars.rotation.y += deltaTime * 0.01;
            stars.rotation.x += deltaTime * 0.005;
            
            controls.update();
            renderer.render(scene, camera);
        };

        animate();
        
        // 窗口大小调整
        const handleResize = () => {
            if (!currentMount) return;
            
            camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        };
        
        window.addEventListener('resize', handleResize);

        // 双击重置视角
        window.addEventListener('dblclick', () => {
            controls.reset();
        });

        // 清理函数
        return () => {
            window.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mousemove', onMouseMoveForHover);
            window.removeEventListener('mouseup', onMouseUp);
            window.removeEventListener('dblclick', () => controls.reset());
            window.removeEventListener('resize', handleResize);
            
            if (currentMount && renderer.domElement) {
                currentMount.removeChild(renderer.domElement);
            }
            
            // 停止力模拟
            simulation.stop();
            
            // 清理资源
            nodes.forEach(node => {
                if (node.geometry) node.geometry.dispose();
                if (node.material) node.material.dispose();
            });
            
            lines.forEach(line => {
                if (line.geometry) line.geometry.dispose();
                if (line.material) line.material.dispose();
            });
            
            starGeometry.dispose();
            starMaterial.dispose();
            lineMaterial.dispose();
            
            renderer.dispose();
            controls.dispose();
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
                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🌌</div>
                <h3 style={{ color: '#4ecdc4' }}>正在加载知识宇宙...</h3>
                <p style={{ color: '#a0a0c0', marginTop: '10px' }}>从服务器获取知识点数据中</p>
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
                        <span style={{ opacity: 0.8 }}>当前显示模拟数据用于演示效果</span>
                    </div>
                </div>
            )}
            
            {/* 选中的节点信息 */}
            {selectedNodeData && (
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: 'rgba(0, 0, 0, 0.8)',
                    color: 'white',
                    padding: '20px',
                    borderRadius: '15px',
                    border: '1px solid rgba(74, 144, 226, 0.5)',
                    backdropFilter: 'blur(10px)',
                    maxWidth: '400px',
                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
                }}>
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        marginBottom: '15px',
                        borderBottom: '2px solid rgba(74, 144, 226, 0.3)',
                        paddingBottom: '10px'
                    }}>
                        <span style={{ 
                            fontSize: '1.5rem', 
                            marginRight: '10px',
                            color: '#4ecdc4'
                        }}>🌟</span>
                        <h3 style={{ 
                            margin: 0, 
                            color: '#4ecdc4',
                            fontSize: '1.3rem'
                        }}>
                            {selectedNodeData.title}
                        </h3>
                        <button 
                            onClick={() => setSelectedNodeData(null)}
                            style={{
                                marginLeft: 'auto',
                                background: 'rgba(255, 107, 107, 0.3)',
                                border: 'none',
                                color: 'white',
                                borderRadius: '50%',
                                width: '30px',
                                height: '30px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            ✕
                        </button>
                    </div>
                    <div style={{ 
                        fontSize: '0.95rem', 
                        lineHeight: '1.5',
                        color: '#e0e0e0',
                        marginBottom: '15px'
                    }}>
                        {selectedNodeData.content.substring(0, 200)}...
                    </div>
                    <div style={{ 
                        fontSize: '0.85rem', 
                        color: '#a0a0c0',
                        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                        paddingTop: '10px'
                    }}>
                        <div>ID: <span style={{ color: '#4ecdc4' }}>{selectedNodeData.id}</span></div>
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
                    📚 知识宇宙统计
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>星球数量:</span>
                    <span style={{ color: '#ff6b6b', fontWeight: 'bold' }}>{knowledgePoints.length}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>关系连接:</span>
                    <span style={{ color: '#45b7d1', fontWeight: 'bold' }}>{Math.floor(knowledgePoints.length * 1.5)}</span>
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
                padding: '15px',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                fontSize: '14px'
            }}>
                <div style={{ color: '#ffd700', fontWeight: 'bold', marginBottom: '8px' }}>
                    🎮 操作指南
                </div>
                <div>• 鼠标左键拖拽: 旋转视角</div>
                <div>• 鼠标滚轮: 缩放画面</div>
                <div>• 鼠标右键拖拽: 平移场景</div>
                <div>• 左键点击: 选中星球</div>
                <div>• 双击: 重置视角</div>
                <div>• 悬停: 查看星球预览</div>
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
                padding: '10px 30px',
                borderRadius: '50px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
                <h2 style={{ 
                    margin: 0, 
                    background: 'linear-gradient(45deg, #4ecdc4, #44aadd, #ff6b6b)',
                    WebkitBackgroundClip: 'text', 
                    WebkitTextFillColor: 'transparent',
                    fontSize: '1.8rem'
                }}>
                    3D知识宇宙（力导向布局）
                </h2>
                <p style={{ 
                    margin: '5px 0 0 0', 
                    fontSize: '0.9rem', 
                    opacity: 0.8,
                    color: '#a0a0c0'
                }}>
                    点击任意星球查看知识点详情
                </p>
            </div>
            
            {/* 力导向图说明 */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                left: '20px',
                zIndex: 1000,
                background: 'rgba(0, 0, 0, 0.6)',
                color: 'white',
                padding: '15px',
                borderRadius: '10px',
                border: '1px solid rgba(68, 136, 255, 0.3)',
                backdropFilter: 'blur(10px)',
                maxWidth: '300px'
            }}>
                <div style={{ color: '#4ecdc4', fontWeight: 'bold', marginBottom: '8px' }}>
                    ⚛️ 力导向图说明
                </div>
                <div style={{ fontSize: '0.85rem', lineHeight: '1.4' }}>
                    节点间存在排斥力，连接线提供拉力。<br/>
                    系统自动寻找平衡布局。<br/>
                    绿色线条表示选中节点的连接。
                </div>
            </div>
            
            <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
        </div>
    );
}

export default KnowledgeUniversePage;