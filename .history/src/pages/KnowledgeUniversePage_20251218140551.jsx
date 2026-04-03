// src/pages/KnowledgeUniversePage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import * as d3 from 'd3-force-3d';
import TWEEN from '@tweenjs/tween.js';
import apiClient from '../api/axios';

function KnowledgeUniversePage() {
    // 引用容器
    const mountRef = useRef(null);
    
    // 状态管理
    const [knowledgePoints, setKnowledgePoints] = useState([]);
    const [selectedNode, setSelectedNode] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [stats, setStats] = useState({ nodes: 0, links: 0 });

    // 1. 获取知识点数据
    useEffect(() => {
        console.log('开始请求知识点数据...');
        setLoading(true);
        
        apiClient.get('/knowledge-points')
            .then(response => {
                console.log('知识点数据获取成功:', response.data);
                
                const data = Array.isArray(response.data) ? response.data : [];
                console.log(`获取到 ${data.length} 个知识点`);
                
                setKnowledgePoints(data);
                setLoading(false);
                setError(null);
            })
            .catch(error => {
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
            // ... 在 KnowledgeUniversePage.jsx 的 useEffect 中，创建完场景和节点后 ...

// === 添加鼠标交互功能 ===
console.log('初始化鼠标交互...');

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let selectedSphere = null;

// 修复版的鼠标点击处理函数
const handleCanvasClick = (event) => {
    if (!currentMount) return;

    console.log('鼠标点击事件触发');
    
    // 获取渲染器DOM元素的位置和大小
    const rect = renderer.domElement.getBoundingClientRect();
    
    // 关键修复：正确计算鼠标在Canvas中的归一化坐标
    // 公式: (鼠标位置 - Canvas左边界) / Canvas宽度 * 2 - 1
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    console.log('鼠标坐标:', { x: mouse.x, y: mouse.y });
    
    // 设置射线检测器
    raycaster.setFromCamera(mouse, camera);
    
    // 检测与球体的交点
    const intersects = raycaster.intersectObjects(spheres);
    console.log('检测到的交点数量:', intersects.length);
    
    if (intersects.length > 0) {
        const clickedSphere = intersects[0].object;
        console.log('点击到的知识星球:', clickedSphere.userData.title);
        
        // 恢复之前选中节点的颜色
        if (selectedSphere && selectedSphere !== clickedSphere) {
            selectedSphere.material.color.setHex(
                selectedSphere.userData.originalColor
            );
            console.log('恢复之前选中节点的颜色');
        }
        
        // 高亮当前选中的节点
        selectedSphere = clickedSphere;
        
        // 保存原始颜色以便恢复
        if (!clickedSphere.userData.originalColor) {
            clickedSphere.userData.originalColor = clickedSphere.material.color.getHex();
        }
        
        // 设置为高亮颜色（红色）
        clickedSphere.material.color.setHex(0xff0000);
        clickedSphere.material.emissive.setHex(0x220000);
        
        // 添加选中动画效果
        new TWEEN.Tween(clickedSphere.scale)
            .to({ x: 1.3, y: 1.3, z: 1.3 }, 200)
            .easing(TWEEN.Easing.Back.Out)
            .onComplete(() => {
                new TWEEN.Tween(clickedSphere.scale)
                    .to({ x: 1.0, y: 1.0, z: 1.0 }, 300)
                    .start();
            })
            .start();
        
        // 更新React状态，显示信息面板
        setSelectedNode({
            id: clickedSphere.userData.id,
            title: clickedSphere.userData.title,
            content: clickedSphere.userData.content
        });
        
        // 平滑移动相机到选中节点
        const targetPosition = {
            x: clickedSphere.position.x * 0.5,
            y: clickedSphere.position.y + 8,
            z: clickedSphere.position.z + 12
        };
        
        new TWEEN.Tween(camera.position)
            .to(targetPosition, 800)
            .easing(TWEEN.Easing.Cubic.Out)
            .onUpdate(() => {
                camera.lookAt(clickedSphere.position);
            })
            .start();
        
    } else {
        console.log('点击到空白区域');
        
        // 点击空白区域，取消选中
        if (selectedSphere) {
            selectedSphere.material.color.setHex(
                selectedSphere.userData.originalColor
            );
            selectedSphere.material.emissive.setHex(0x000000);
            selectedSphere = null;
            
            // 隐藏信息面板
            setSelectedNode(null);
        }
    }
};

// 添加鼠标移入效果（可选，增强交互体验）
const handleMouseMove = (event) => {
    if (!currentMount || selectedSphere) return;
    
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(spheres);
    
    // 移除之前的高亮效果
    spheres.forEach(sphere => {
        if (sphere.userData.isHovered && sphere !== selectedSphere) {
            sphere.material.color.setHex(sphere.userData.originalColor);
            sphere.userData.isHovered = false;
        }
    });
    
    // 添加悬停效果
    if (intersects.length > 0) {
        const hoveredSphere = intersects[0].object;
        if (!hoveredSphere.userData.originalColor) {
            hoveredSphere.userData.originalColor = hoveredSphere.material.color.getHex();
        }
        
        // 悬停时稍微变亮
        const originalColor = new THREE.Color(hoveredSphere.userData.originalColor);
        const hoverColor = originalColor.clone().multiplyScalar(1.3);
        hoveredSphere.material.color.set(hoverColor);
        hoveredSphere.userData.isHovered = true;
        
        // 修改鼠标样式
        renderer.domElement.style.cursor = 'pointer';
    } else {
        renderer.domElement.style.cursor = 'grab';
    }
};

// 添加键盘交互（按ESC取消选中）
const handleKeyDown = (event) => {
    if (event.key === 'Escape' || event.key === 'Esc') {
        console.log('ESC键按下，取消选中');
        
        if (selectedSphere) {
            selectedSphere.material.color.setHex(selectedSphere.userData.originalColor);
            selectedSphere.material.emissive.setHex(0x000000);
            selectedSphere = null;
            setSelectedNode(null);
        }
    }
};

// 添加事件监听器
console.log('添加事件监听器...');
renderer.domElement.addEventListener('click', handleCanvasClick);
renderer.domElement.addEventListener('mousemove', handleMouseMove);
window.addEventListener('keydown', handleKeyDown);

// 调试函数：打印所有节点的位置信息
const debugNodePositions = () => {
    console.log('=== 节点位置调试信息 ===');
    spheres.forEach((sphere, index) => {
        console.log(`节点 ${index}:`, {
            id: sphere.userData.id,
            title: sphere.userData.title,
            position: sphere.position,
            screenPosition: {
                x: ((sphere.position.x / 50) + 1) / 2 * window.innerWidth,
                y: ((-sphere.position.y / 50) + 1) / 2 * window.innerHeight
            }
        });
    });
};

// 在开发环境下启用调试
if (process.env.NODE_ENV === 'development') {
    window.debugKnowledgeUniverse = debugNodePositions;
    console.log('调试函数已启用，在控制台输入 debugKnowledgeUniverse() 查看节点位置');
}

// ... 在清理函数中，移除事件监听器 ...

return () => {
    console.log('清理3D场景和事件监听器...');
    
    // 移除事件监听
    if (renderer.domElement) {
        renderer.domElement.removeEventListener('click', handleCanvasClick);
        renderer.domElement.removeEventListener('mousemove', handleMouseMove);
    }
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('resize', handleResize);
    
    // ... 其他清理代码 ...
};
// 添加事件监听器
console.log('添加事件监听器...');
renderer.domElement.addEventListener('click', handleCanvasClick);
renderer.domElement.addEventListener('mousemove', handleMouseMove);
window.addEventListener('keydown', handleKeyDown);

// 调试函数：打印所有节点的位置信息
const debugNodePositions = () => {
    console.log('=== 节点位置调试信息 ===');
    spheres.forEach((sphere, index) => {
        console.log(`节点 ${index}:`, {
            id: sphere.userData.id,
            title: sphere.userData.title,
            position: sphere.position,
            screenPosition: {
                x: ((sphere.position.x / 50) + 1) / 2 * window.innerWidth,
                y: ((-sphere.position.y / 50) + 1) / 2 * window.innerHeight
            }
        });
    });
};

// 在开发环境下启用调试
if (process.env.NODE_ENV === 'development') {
    window.debugKnowledgeUniverse = debugNodePositions;
    console.log('调试函数已启用，在控制台输入 debugKnowledgeUniverse() 查看节点位置');
}

// ... 在清理函数中，移除事件监听器 ...

return () => {
    console.log('清理3D场景和事件监听器...');
    
    // 移除事件监听
    if (renderer.domElement) {
        renderer.domElement.removeEventListener('click', handleCanvasClick);
        renderer.domElement.removeEventListener('mousemove', handleMouseMove);
    }
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('resize', handleResize);

    }, 
    
    []);

    // 生成模拟知识点数据
    const generateMockKnowledgeData = () => {
        console.log('生成模拟知识点数据...');
        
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

    // 2. Three.js 主渲染逻辑
    useEffect(() => {
        if (knowledgePoints.length === 0) return;

        const currentMount = mountRef.current;
        if (!currentMount) return;

        console.log('开始渲染3D知识宇宙，知识点数:', knowledgePoints.length);

        // === 初始化Three.js场景 ===
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0a1a); // 深色宇宙背景

        // 相机设置
        const camera = new THREE.PerspectiveCamera(
            75,
            currentMount.clientWidth / currentMount.clientHeight,
            0.1,
            1000
        );
        camera.position.set(0, 20, 40);

        // 渲染器设置
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        currentMount.appendChild(renderer.domElement);

        // 轨道控制器
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.rotateSpeed = 0.5;

        // === 存储对象 ===
        const nodeObjects = new Map(); // 节点ID -> Three.js对象
        const spheres = []; // 所有球体节点
        const lines = []; // 所有连接线
        let simulation = null; // d3-force-3d 模拟器

        // === 创建知识点节点（星球）===
        console.log('创建3D知识节点...');
        const sphereGeometry = new THREE.SphereGeometry(1.5, 32, 32);
        
        // 颜色方案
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
            
            const sphere = new THREE.Mesh(sphereGeometry, nodeMaterial);
            
            // 随机初始位置
            sphere.position.set(
                (Math.random() - 0.5) * 50,
                (Math.random() - 0.5) * 50,
                (Math.random() - 0.5) * 50
            );
            
            // 存储原始数据用于交互
            sphere.userData = { 
                id: kp._id,
                title: kp.title,
                content: kp.content,
                originalColor: colors[colorIndex],
                originalPosition: sphere.position.clone(),
                category: kp.category || 0
            };
            
            scene.add(sphere);
            nodeObjects.set(kp._id, sphere);
            spheres.push(sphere);
        });

        // === 应用力导向布局 ===
        console.log('应用力导向布局...');
        
        // 准备力模拟数据
        const simulationData = knowledgePoints.map(kp => ({
            id: kp._id,
            x: nodeObjects.get(kp._id).position.x,
            y: nodeObjects.get(kp._id).position.y,
            z: nodeObjects.get(kp._id).position.z
        }));

        // 生成连接关系（示例：基于创建时间）
        const links = [];
        for (let i = 0; i < knowledgePoints.length; i++) {
            for (let j = i + 1; j < knowledgePoints.length; j++) {
                // 简单的连接规则：同类别或相近创建时间的知识点连接
                const kp1 = knowledgePoints[i];
                const kp2 = knowledgePoints[j];
                
                const timeDiff = Math.abs(
                    new Date(kp1.createdAt).getTime() - 
                    new Date(kp2.createdAt).getTime()
                );
                
                if (
                    kp1.category === kp2.category || 
                    timeDiff < 24 * 60 * 60 * 1000 // 24小时内创建的
                ) {
                    links.push({
                        source: kp1._id,
                        target: kp2._id,
                        strength: 0.3 + Math.random() * 0.7
                    });
                }
            }
        }

        // 限制连接数量，避免过于密集
        const maxLinks = Math.min(links.length, knowledgePoints.length * 3);
        const selectedLinks = links.slice(0, maxLinks);
        
        setStats({
            nodes: knowledgePoints.length,
            links: selectedLinks.length
        });

        // 创建力模拟器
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
        console.log('创建连接线...');
        const lineMaterial = new THREE.LineBasicMaterial({ 
            color: 0x4488ff, 
            transparent: true, 
            opacity: 0.3,
            linewidth: 1
        });
        
        selectedLinks.forEach(link => {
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
                    targetId: link.target,
                    strength: link.strength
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
        
        const pointLight = new THREE.PointLight(0xffaa00, 0.5, 100);
        pointLight.position.set(-20, 10, -20);
        scene.add(pointLight);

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
        
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.15,
            transparent: true,
            opacity: 0.7
        });
        
        const stars = new THREE.Points(starGeometry, starMaterial);
        scene.add(stars);

        // === 交互：鼠标拾取 ===
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let currentSelectedSphere = null;

        const handleMouseClick = (event) => {
            if (!currentMount) return;

            // 计算鼠标在归一化设备坐标中的位置
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            // 更新射线
            raycaster.setFromCamera(mouse, camera);

            // 检测相交的物体
            const intersects = raycaster.intersectObjects(spheres);

            if (intersects.length > 0) {
                const clickedSphere = intersects[0].object;
                
                // 恢复之前选中的节点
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

        // 添加点击事件监听
        renderer.domElement.addEventListener('click', handleMouseClick);

        // === 动画循环 ===
        const clock = new THREE.Clock();
        
        const animate = () => {
            requestAnimationFrame(animate);
            
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();
            
            // 更新力导向模拟
            if (simulation) {
                simulation.tick();
                
                // 应用模拟结果到Three.js对象
                simulationData.forEach((nodeData, index) => {
                    const sphere = spheres[index];
                    if (sphere) {
                        const targetPos = new THREE.Vector3(
                            nodeData.x || 0,
                            nodeData.y || 0,
                            nodeData.z || 0
                        );
                        
                        // 平滑过渡
                        sphere.position.lerp(targetPos, 0.1);
                    }
                });
            }
            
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
            
            // 星球浮动动画
            spheres.forEach((sphere, index) => {
                const floatSpeed = 0.3 + index * 0.015;
                sphere.position.y += Math.sin(elapsedTime * floatSpeed) * 0.01;
                sphere.rotation.y += deltaTime * 0.3;
                sphere.rotation.x += deltaTime * 0.1;
            });
            
            // 星空旋转
            stars.rotation.y += deltaTime * 0.01;
            
            // 更新TWEEN动画
            TWEEN.update();
            
            // 更新控制器和渲染
            controls.update();
            renderer.render(scene, camera);
        };

        animate();
        
        // === 窗口大小调整 ===
        const handleResize = () => {
            if (!currentMount) return;
            
            camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        };
        
        window.addEventListener('resize', handleResize);

        // === 清理函数 ===
        return () => {
            console.log('清理3D场景...');
            
            // 移除事件监听
            window.removeEventListener('resize', handleResize);
            if (renderer.domElement) {
                renderer.domElement.removeEventListener('click', handleMouseClick);
            }
            
            // 移除渲染器
            if (currentMount && renderer.domElement) {
                currentMount.removeChild(renderer.domElement);
            }
            
            // 停止力模拟
            if (simulation) {
                simulation.stop();
            }
            
            // 清理Three.js资源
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
                <div>• 双击：重置视角</div>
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
                    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
                    animation: 'fadeIn 0.3s ease'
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
                            background: 'linear-gradient(45deg, #ff6b6b, #ff8e8e)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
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
                        color: '#4ecdc4',
                        display: 'flex',
                        justifyContent: 'space-between'
                    }}>
                        <span>点击其他星球切换查看</span>
                        <span>🎯 已选中</span>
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
            
            {/* 动画样式 */}
            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                
                ::-webkit-scrollbar {
                    width: 6px;
                }
                
                ::-webkit-scrollbar-track {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 3px;
                }
                
                ::-webkit-scrollbar-thumb {
                    background: rgba(255, 107, 107, 0.5);
                    border-radius: 3px;
                }
            `}</style>
        </div>
    );
}

export default KnowledgeUniversePage;