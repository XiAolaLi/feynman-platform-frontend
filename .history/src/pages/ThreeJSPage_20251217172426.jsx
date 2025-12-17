// src/pages/ThreeJSPage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';

function ThreeJSPage() {
    const mountRef = useRef(null);
    const [graphData, setGraphData] = useState({ nodes: [], edges: [] });

    // 获取图谱数据
    useEffect(() => {
        apiClient.get('/graph/knowledge-map')
            .then(response => setGraphData(response.data))
            .catch(error => console.error('获取知识图谱数据失败:', error));
    }, []);

    // Three.js 的主 useEffect，依赖 graphData
    useEffect(() => {
        if (graphData.nodes.length === 0) return;

        const currentMount = mountRef.current;
        if (!currentMount) return;

        // 1. 创建场景 (Scene)
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x1a2a3a);

        // 2. 创建相机 (Camera)
        const camera = new THREE.PerspectiveCamera(
            75,
            currentMount.clientWidth / currentMount.clientHeight,
            0.1,
            1000
        );
        camera.position.z = 15;

        // 3. 创建渲染器 (Renderer)
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        currentMount.appendChild(renderer.domElement);

        // 4. 添加轨道控制器 (OrbitControls)
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;

        // --- 核心改造部分：根据数据创建物体 ---
        
        // 存储节点对象，方便后续连线
        const nodeObjects = new Map();
        const spheres = []; // 用于存储所有球体对象，方便在动画中旋转
        const lines = []; // 用于存储所有线条对象

        // 1. 创建节点 (星球)
        const sphereGeometry = new THREE.SphereGeometry(0.2, 32, 32);
        graphData.nodes.forEach(node => {
            const nodeMaterial = new THREE.MeshStandardMaterial({ 
                color: Math.random() * 0xffffff,
                metalness: 0.7,
                roughness: 0.2
            });
            const sphere = new THREE.Mesh(sphereGeometry, nodeMaterial);
            
            // 随机放置在空间中
            sphere.position.set(
                (Math.random() - 0.5) * 15,
                (Math.random() - 0.5) * 15,
                (Math.random() - 0.5) * 15
            );
            
            sphere.userData = { 
                id: node.id, 
                label: node.label,
                originalColor: nodeMaterial.color.getHex(),
                originalPosition: sphere.position.clone() // 存储原始位置用于动画
            };
            
            scene.add(sphere);
            nodeObjects.set(node.id, sphere);
            spheres.push(sphere);
        });

        // 2. 创建边 (星际航线)
        const lineMaterial = new THREE.LineBasicMaterial({ 
            color: 0xaaaaaa, 
            transparent: true, 
            opacity: 0.5 
        });
        
        graphData.edges.forEach(edge => {
            const sourceNode = nodeObjects.get(edge.source);
            const targetNode = nodeObjects.get(edge.target);
            
            if (sourceNode && targetNode) {
                const points = [
                    sourceNode.position.clone(),
                    targetNode.position.clone()
                ];
                const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
                const line = new THREE.Line(lineGeometry, lineMaterial);
                
                line.userData = {
                    sourceId: edge.source,
                    targetId: edge.target
                };
                
                scene.add(line);
                lines.push(line);
            }
        });

        // 3. 添加光照
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);
        
        const pointLight = new THREE.PointLight(0xffffff, 1, 100);
        pointLight.position.set(10, 10, 10);
        scene.add(pointLight);

        // 添加第二个点光源增加层次感
        const pointLight2 = new THREE.PointLight(0xffaa00, 0.8, 100);
        pointLight2.position.set(-10, -10, -10);
        scene.add(pointLight2);

        // 4. 创建动画循环 (Animation Loop)
        const animate = () => {
            requestAnimationFrame(animate);

            // 使所有星球轻微浮动
            spheres.forEach((sphere, index) => {
                const time = Date.now() * 0.001;
                const originalPos = sphere.userData.originalPosition;
                
                // 轻微的位置浮动动画
                sphere.position.x = originalPos.x + Math.sin(time * 0.5 + index) * 0.1;
                sphere.position.y = originalPos.y + Math.cos(time * 0.7 + index) * 0.1;
                sphere.position.z = originalPos.z + Math.sin(time * 0.3 + index) * 0.1;
                
                // 轻微的旋转
                sphere.rotation.y += 0.005;
            });

            // 更新所有线条的位置（跟随星球移动）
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

            controls.update();
            renderer.render(scene, camera);
        };

        animate();
        
        // 5. 处理窗口大小变化
        const handleResize = () => {
            if (!currentMount) return;
            
            camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        };
        window.addEventListener('resize', handleResize);

        // 6. 组件卸载时清理资源
        return () => {
            window.removeEventListener('resize', handleResize);
            
            if (currentMount && renderer.domElement) {
                currentMount.removeChild(renderer.domElement);
            }
            
            // 清理几何体和材质
            sphereGeometry.dispose();
            spheres.forEach(sphere => {
                sphere.material.dispose();
            });
            lines.forEach(line => {
                line.geometry.dispose();
                line.material.dispose();
            });
            
            renderer.dispose();
        };
    }, [graphData]); // 依赖图谱数据

    // 如果数据为空，显示加载状态
    if (graphData.nodes.length === 0) {
        return (
            <div style={{ 
                width: '100%', 
                height: '80vh', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                color: '#666',
                fontSize: '18px'
            }}>
                正在加载3D知识宇宙...
            </div>
        );
    }

    return <div ref={mountRef} style={{ width: '100%', height: '80vh' }} />;
}

export default ThreeJSPage;