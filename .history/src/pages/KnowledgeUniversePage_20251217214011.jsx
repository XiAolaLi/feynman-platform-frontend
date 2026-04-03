        // KnowledgeUniversePage.jsx
        import { useEffect, useRef, useState } from 'react';
        import * as THREE from 'three';
        import apiClient from '../api/axios';
        // ... (其他引入)

        function KnowledgeUniversePage() {
            const mountRef = useRef(null);
            const [knowledgePoints, setKnowledgePoints] = useState([]);

            // 1. 获取知识点数据
            useEffect(() => {
                apiClient.get('/knowledge-points')
                    .then(res => setKnowledgePoints(res.data))
                    .catch(err => console.error('Failed to fetch knowledge points', err));
            }, []);

            // 2. 当数据加载后，初始化3D场景
            useEffect(() => {
                if (knowledgePoints.length === 0) return;

                // --- Three.js 基础设置 (从上节课复制) ---
                const scene = new THREE.Scene();
                const camera = new THREE.PerspectiveCamera(/* ... */);
                const renderer = new THREE.WebGLRenderer(/* ... */);
                // ... 灯光、控制器等

                // --- 核心：数据驱动创建对象 ---
                const nodes = knowledgePoints.map(kp => {
                    const geometry = new THREE.SphereGeometry(5, 32, 32); // 创建一个球体
                    const material = new THREE.MeshStandardMaterial({ color: Math.random() * 0xffffff });
                    const sphere = new THREE.Mesh(geometry, material);
                    
                    // 将后端数据附加到3D对象上，方便后续交互
                    sphere.userData = { id: kp._id, title: kp.title, content: kp.content };

                    // 随机放置初始位置
                    sphere.position.set(
                        (Math.random() - 0.5) * 200,
                        (Math.random() - 0.5) * 200,
                        (Math.random() - 0.5) * 200
                    );
                    scene.add(sphere);
                    return sphere;
                });

                // --- 动画循环 ---
                const animate = () => {
                    requestAnimationFrame(animate);
                    // ...
                    renderer.render(scene, camera);
                };
                animate();

                // ... (清理函数)
            }, [knowledgePoints]); // 依赖于知识点数据

            return <div ref={mountRef} />;
        }