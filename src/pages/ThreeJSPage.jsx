// src/pages/ThreeJSPage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';

function ThreeJSPage() {
    const mountRef = useRef(null);
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // 获取图谱数据 - 使用与 GraphPage.jsx 完全相同的 API
    useEffect(() => {
        console.log('开始请求知识图谱数据...');
        setLoading(true);
        
        apiClient.get('/graph/knowledge-map')
            .then(response => {
                console.log('知识图谱数据获取成功:', response.data);
                
                // 关键：确保数据格式正确
                const data = response.data;
                console.log('原始数据格式:', {
                    nodes: data.nodes ? `有${data.nodes.length}个节点` : '无节点',
                    links: data.links ? `有${data.links.length}个连接` : '无连接',
                    edges: data.edges ? `有${data.edges.length}个边` : '无边'
                });
                
                // 处理数据格式 - 确保使用 links 而不是 edges
                const formattedData = {
                    nodes: data.nodes || [],
                    links: data.links || data.edges || []  // 兼容 links 和 edges
                };
                
                console.log('处理后数据:', {
                    nodes: formattedData.nodes.length,
                    links: formattedData.links.length
                });
                
                setGraphData(formattedData);
                setLoading(false);
                setError(null);
            })
            .catch(error => {
                console.error('获取知识图谱数据失败:', error);
                setLoading(false);
                
                if (error.response?.status === 404) {
                    setError('API /graph/knowledge-map 未找到');
                } else if (error.response?.status === 401) {
                    setError('未授权，请先登录');
                } else {
                    setError('网络连接错误，请检查服务器状态');
                }
                
                // 使用模拟数据演示
                console.log('使用模拟数据进行演示...');
                const mockData = generateMockGraphData();
                setGraphData(mockData);
            });
    }, []);

    // 生成模拟数据 - 与 GraphPage.jsx 保持一致
    const generateMockGraphData = () => {
        console.log('生成模拟数据...');
        
        const mockNodes = [];
        const mockLinks = [];
        
        // 创建15个模拟节点
        const topics = [
            'JavaScript', 'React', 'Three.js', 'Node.js', 'Python',
            '机器学习', '深度学习', '神经网络', '数据可视化', 'WebGL',
            'HTML5', 'CSS3', 'TypeScript', 'Vue.js', '后端开发'
        ];
        
        for (let i = 0; i < 15; i++) {
            mockNodes.push({
                id: `node${i + 1}`,
                name: topics[i] || `知识点${i + 1}`,
                label: topics[i] || `概念${i + 1}`,
                symbolSize: 25 + Math.random() * 25,
                value: `这是关于${topics[i] || `知识点${i + 1}`}的详细描述内容...`
            });
        }
        
        // 创建模拟连接
        for (let i = 0; i < mockNodes.length; i++) {
            // 每个节点连接2-4个其他节点
            const connectionCount = 2 + Math.floor(Math.random() * 3);
            const connectedIndices = new Set();
            
            while (connectedIndices.size < connectionCount) {
                const randomIndex = Math.floor(Math.random() * mockNodes.length);
                if (randomIndex !== i) {
                    connectedIndices.add(randomIndex);
                }
            }
            
            connectedIndices.forEach(j => {
                mockLinks.push({
                    source: mockNodes[i].id,
                    target: mockNodes[j].id,
                    value: 0.5 + Math.random() * 1.5
                });
            });
        }
        
        console.log('模拟数据生成完成:', {
            nodes: mockNodes.length,
            links: mockLinks.length
        });
        
        return { nodes: mockNodes, links: mockLinks };
    };

    // Three.js 渲染
    useEffect(() => {
        if (graphData.nodes.length === 0) return;

        const currentMount = mountRef.current;
        if (!currentMount) return;

        console.log('开始渲染3D场景，节点数:', graphData.nodes.length, '连接数:', graphData.links.length);

        // 1. 创建场景
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0a1a); // 深蓝色背景，更像宇宙

        // 2. 创建相机
        const camera = new THREE.PerspectiveCamera(
            75,
            currentMount.clientWidth / currentMount.clientHeight,
            0.1,
            1000
        );
        camera.position.z = 20;
        camera.position.y = 10;

        // 3. 创建渲染器
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        currentMount.appendChild(renderer.domElement);

        // 4. 添加轨道控制器
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.rotateSpeed = 0.5;

        // 存储对象
        const nodeObjects = new Map();
        const spheres = [];
        const lines = [];

        // 创建节点（知识星球）
        console.log('创建3D节点...');
        const sphereGeometry = new THREE.SphereGeometry(0.3, 32, 32);
        
        // 创建更漂亮的颜色
        const colors = [
            0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7,
            0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0
        ];
        
        graphData.nodes.forEach((node, index) => {
            const colorIndex = index % colors.length;
            const nodeMaterial = new THREE.MeshStandardMaterial({ 
                color: colors[colorIndex],
                metalness: 0.5,
                roughness: 0.3,
                emissive: new THREE.Color(colors[colorIndex]).multiplyScalar(0.1)
            });
            
            const sphere = new THREE.Mesh(sphereGeometry, nodeMaterial);
            
            // 更好的位置分布
            const radius = 12;
            const angle = (Math.PI * 2 * index) / graphData.nodes.length;
            const heightVariation = (Math.random() - 0.5) * 8;
            
            sphere.position.set(
                radius * Math.cos(angle),
                heightVariation,
                radius * Math.sin(angle)
            );
            
            sphere.userData = { 
                id: node.id, 
                name: node.name || node.label || '未知节点',
                originalPosition: sphere.position.clone(),
                color: colors[colorIndex]
            };
            
            scene.add(sphere);
            nodeObjects.set(node.id, sphere);
            spheres.push(sphere);
        });

        // 创建连接（星际航线）
        console.log('创建3D连接线...');
        const lineMaterial = new THREE.LineBasicMaterial({ 
            color: 0x4488ff, 
            transparent: true, 
            opacity: 0.4,
            linewidth: 2
        });
        
        graphData.links.forEach(link => {
            const sourceNode = nodeObjects.get(link.source);
            const targetNode = nodeObjects.get(link.target);
            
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

        // 添加光照
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
        scene.add(ambientLight);
        
        const pointLight1 = new THREE.PointLight(0xffffff, 1, 100);
        pointLight1.position.set(15, 15, 15);
        scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0xffaa00, 0.5, 100);
        pointLight2.position.set(-15, -15, -15);
        scene.add(pointLight2);

        // 添加星空背景效果
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 1000;
        const starPositions = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount * 3; i += 3) {
            starPositions[i] = (Math.random() - 0.5) * 200;
            starPositions[i + 1] = (Math.random() - 0.5) * 200;
            starPositions[i + 2] = (Math.random() - 0.5) * 200;
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.1,
            transparent: true
        });
        
        const stars = new THREE.Points(starGeometry, starMaterial);
        scene.add(stars);

        // 动画循环
        const clock = new THREE.Clock();
        
        const animate = () => {
            requestAnimationFrame(animate);
            
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();
            
            // 星球浮动动画
            spheres.forEach((sphere, index) => {
                const originalPos = sphere.userData.originalPosition;
                const floatSpeed = 0.5 + index * 0.02;
                
                sphere.position.x = originalPos.x + Math.sin(elapsedTime * floatSpeed + index) * 0.3;
                sphere.position.y = originalPos.y + Math.cos(elapsedTime * floatSpeed * 0.7 + index) * 0.2;
                sphere.position.z = originalPos.z + Math.sin(elapsedTime * floatSpeed * 0.3 + index) * 0.4;
                
                sphere.rotation.y += deltaTime * 0.5;
                sphere.rotation.x += deltaTime * 0.2;
            });
            
            // 更新连接线位置
            lines.forEach(line => {
                const sourceNode = nodeObjects.get(line.userData.sourceId);
                const targetNode = nodeObjects.get(line.userData.targetId);
                
                if (sourceNode && targetNode) {
                    const points = [
                        sourceNode.position.clone(),
                        targetNode.position.clone()
                    ];
                    line.geometry.setFromPoints(points);
                    line.geometry.attributes.position.needsUpdate = true;
                }
            });
            
            // 星空缓慢旋转
            stars.rotation.y += deltaTime * 0.02;
            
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

        // 清理
        return () => {
            window.removeEventListener('resize', handleResize);
            
            if (currentMount && renderer.domElement) {
                currentMount.removeChild(renderer.domElement);
            }
            
            // 清理资源
            sphereGeometry.dispose();
            starGeometry.dispose();
            
            spheres.forEach(sphere => {
                if (sphere.material) sphere.material.dispose();
            });
            
            lines.forEach(line => {
                if (line.geometry) line.geometry.dispose();
                if (line.material) line.material.dispose();
            });
            
            renderer.dispose();
            controls.dispose();
        };
    }, [graphData]);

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
                <h3 style={{ color: '#4ecdc4' }}>正在生成3D知识宇宙...</h3>
                <p style={{ color: '#a0a0c0', marginTop: '10px' }}>初始化三维场景中，请稍候</p>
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
                        <strong style={{ fontSize: '1.1rem' }}>API连接失败</strong>
                    </div>
                    <div style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>
                        {error}<br/>
                        <span style={{ opacity: 0.8 }}>当前显示模拟数据用于演示效果</span>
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
                    🌟 知识宇宙统计
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>星球数量:</span>
                    <span style={{ color: '#ff6b6b', fontWeight: 'bold' }}>{graphData.nodes.length}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>星际航线:</span>
                    <span style={{ color: '#45b7d1', fontWeight: 'bold' }}>{graphData.links.length}</span>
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
                <div>• 双击: 重置视角</div>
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
                backdropFilter: 'blur(10px)'
            }}>
                <h2 style={{ margin: 0, background: 'linear-gradient(45deg, #4ecdc4, #44aadd)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    3D知识宇宙
                </h2>
            </div>
            
            <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
        </div>
    );
}

export default ThreeJSPage;