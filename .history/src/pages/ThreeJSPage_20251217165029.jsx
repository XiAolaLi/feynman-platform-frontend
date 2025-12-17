 // src/pages/ThreeJSPage.jsx
        import { useEffect, useRef } from 'react';
        import * as THREE from 'three';
        import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
        import { useState } from 'react'; // 引入useState
        import apiClient from '../api/axios'; // 引入apiClient

        function ThreeJSPage() {
            const mountRef = useRef(null);
            const [graphData, setGraphData] = useState({ nodes: [], edges: [] });

            useEffect(() => {
                const currentMount = mountRef.current;

                // 1. 创建场景 (Scene)
                const scene = new THREE.Scene();
                scene.background = new THREE.Color(0x1a2a3a); // 设置背景色

                // 2. 创建相机 (Camera)
                const camera = new THREE.PerspectiveCamera(
                    75, // 视野角度 (Field of View)
                    currentMount.clientWidth / currentMount.clientHeight, // 宽高比
                    0.1, // 近截面
                    1000 // 远截面
                );
                camera.position.z = 5; // 将相机向后移，以便能看到物体

                // 3. 创建渲染器 (Renderer)
                const renderer = new THREE.WebGLRenderer({ antialias: true }); // antialias抗锯齿
                renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
                currentMount.appendChild(renderer.domElement);

                // 4. 创建物体 (几何体 + 材质 -> 网格)
                const geometry = new THREE.BoxGeometry(1, 1, 1); // 1x1x1的立方体
                const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 }); // 绿色基础材质
                const cube = new THREE.Mesh(geometry, material);
                scene.add(cube); // 将立方体添加到场景中

                // 5. 添加轨道控制器 (OrbitControls)
                const controls = new OrbitControls(camera, renderer.domElement);
                controls.enableDamping = true; // 启用阻尼效果，使旋转更平滑

                // 6. 创建动画循环 (Animation Loop)
                const animate = () => {
                    requestAnimationFrame(animate); // 请求下一帧

                    // 使立方体旋转
                    cube.rotation.x += 0.01;
                    cube.rotation.y += 0.01;

                    controls.update(); // 更新控制器
                    renderer.render(scene, camera); // 渲染场景
                };

                animate();
                
                // 7. 处理窗口大小变化
                const handleResize = () => {
                    camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
                    camera.updateProjectionMatrix();
                    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
                };
                window.addEventListener('resize', handleResize);

                // 8. 组件卸载时清理资源
                return () => {
                    window.removeEventListener('resize', handleResize);
                    currentMount.removeChild(renderer.domElement);
                };
            }, []);

            return <div ref={mountRef} style={{ width: '100%', height: '80vh' }} />;
        }
        export default ThreeJSPage;