// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
    const mountRef = useRef(null);
    const [knowledgePoints, setKnowledgePoints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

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
                createdAt: new Date().toISOString()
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
        camera.position.z = 20;
        camera.position.y = 10;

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

        // --- 核心：数据驱动创建对象 ---
        const nodes = knowledgePoints.map((kp, index) => {
            const geometry = new THREE.SphereGeometry(0.8, 32, 32);
            
            // 使用漂亮的颜色数组
            const colors = [
                0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7,
                0xdda0dd, 0x98d8c8, 0xf7b7a3, 0xffcc99, 0xb5e6d0
            ];
            const colorIndex = index % colors.length;
            
            const material = new THREE.MeshStandardMaterial({ 
                color: colors[colorIndex],
                metalness: 0.5,
                roughness: 0.3,
                emissive: new THREE.Color(colors[colorIndex]).multiplyScalar(0.1)
            });
            
            const sphere = new THREE.Mesh(geometry, material);
            
            // 将后端数据附加到3D对象上
            sphere.userData = { 
                id: kp._id, 
                title: kp.title, 
                content: kp.content,
                originalPosition: new THREE.Vector3(),
                color: colors[colorIndex]
            };

            // 初始位置分布在一个圆环上
            const radius = 15;
            const angle = (Math.PI * 2 * index) / knowledgePoints.length;
            
            sphere.position.set(
                radius * Math.cos(angle),
                (Math.random() - 0.5) * 10,
                radius * Math.sin(angle)
            );
            
            // 保存原始位置用于动画
            sphere.userData.originalPosition.copy(sphere.position);
            
            scene.add(sphere);
            return sphere;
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

        // 添加星空背景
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
            nodes.forEach((sphere, index) => {
                const originalPos = sphere.userData.originalPosition;
                const floatSpeed = 0.5 + index * 0.02;
                
                sphere.position.x = originalPos.x + Math.sin(elapsedTime * floatSpeed + index) * 0.5;
                sphere.position.y = originalPos.y + Math.cos(elapsedTime * floatSpeed * 0.7 + index) * 0.3;
                sphere.position.z = originalPos.z + Math.sin(elapsedTime * floatSpeed * 0.3 + index) * 0.5;
                
                sphere.rotation.y += deltaTime * 0.5;
                sphere.rotation.x += deltaTime * 0.2;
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

        // 清理函数
        return () => {
            window.removeEventListener('resize', handleResize);
            
            if (currentMount && renderer.domElement) {
                currentMount.removeChild(renderer.domElement);
            }
            
            // 清理资源
            geometry.dispose();
            starGeometry.dispose();
            material.dispose();
            starMaterial.dispose();
            
            nodes.forEach(node => {
                if (node.material) node.material.dispose();
            });
            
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
                    📚 知识点统计
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>知识点数量:</span>
                    <span style={{ color: '#ff6b6b', fontWeight: 'bold' }}>{knowledgePoints.length}</span>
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
                <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', opacity: 0.8 }}>
                    点击任意星球查看知识点详情
                </p>
            </div>
            
            <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
        </div>
    );
}

export default KnowledgeUniversePage;