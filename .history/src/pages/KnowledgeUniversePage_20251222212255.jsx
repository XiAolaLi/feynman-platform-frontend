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
    const [error, setError] = useState(null);
    const [stats, setStats] = useState({ nodes: 0, links: 0 });
    const [colorMode, setColorMode] = useState('dark');
    const [isCreatingLink, setIsCreatingLink] = useState(false);
    const [linkSource, setLinkSource] = useState(null);
    
    const sceneRef = useRef(null);
    const rendererRef = useRef(null);
    const controlsRef = useRef(null);
    const nodeObjectsRef = useRef(new Map());
    const lineObjectsRef = useRef([]);
    const animationIdRef = useRef(null);
    const isRenderingRef = useRef(false);

    // 1. 获取知识点数据
    useEffect(() => {
        const fetchKnowledgePoints = async () => {
            console.log('开始请求知识点数据...');
            setLoading(true);
            
            try {
                const response = await apiClient.get('/knowledge-points');
                const data = Array.isArray(response.data) ? response.data : [];
                console.log(`获取到 ${data.length} 个知识点`);
                setKnowledgePoints(data);
                setLoading(false);
                setError(null);
            } catch (error) {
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
            }
        };
        
        fetchKnowledgePoints();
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
        
        for (let i = 0; i < 15; i++) {
            mockNodes.push({
                _id: `kp_${i + 1}`,
                title: topics[i] || `知识点${i + 1}`,
                content: `这是关于${topics[i] || `知识点${i + 1}`}的详细内容，包含核心概念、应用场景和实践案例。`,
                category: Math.floor(Math.random() * 5),
                createdAt: new Date(Date.now() - Math.random() * 1000000000).toISOString(),
                updatedAt: new Date().toISOString()
            });
        }
        
        return mockNodes;
    };

    // 2. 优化的颜色配置
    const getColorConfig = () => {
        if (colorMode === 'light') {
            return {
                // 浅色主题 - 温暖现代
                backgroundColor: 0xf8f9fa,
                ambientLightColor: 0xffffff,
                ambientLightIntensity: 0.7,
                nodeColors: [
                    0x4A90E2, // 清新蓝
                    0x50C878, // 薄荷绿
                    0xFF6B6B, // 珊瑚红
                    0xFFD166, // 阳光黄
                    0x9D4EDD, // 薰衣草紫
                    0x06D6A0, // 青绿色
                    0x118AB2, // 海洋蓝
                    0xEF476F, // 粉红色
                    0xFF9A76, // 桃色
                    0x7209B7, // 深紫色
                    0x3A86FF, // 亮蓝色
                    0x38B000, // 鲜绿色
                    0xFF5400, // 橙色
                    0x8338EC, // 紫色
                    0x3A0CA3  // 深蓝色
                ],
                lineColor: 0x90A4AE,
                highlightColor: 0xFF4081,
                linkPreviewColor: 0x00C853,
                textColor: 0x333333,
                gridColor: 0xcccccc,
                starColor: 0x888888
            };
        } else {
            return {
                // 深色主题 - 专业现代
                backgroundColor: 0x121212,
                ambientLightColor: 0x333366,
                ambientLightIntensity: 0.3,
                nodeColors: [
                    0x64B5F6, // 浅蓝
                    0x81C784, // 浅绿
                    0xFFD54F, // 浅黄
                    0xFF8A65, // 浅橙
                    0xBA68C8, // 浅紫
                    0x4DB6AC, // 浅青
                    0xFFB74D, // 浅橙黄
                    0xA1887F, // 浅棕
                    0x90A4AE, // 浅灰蓝
                    0xCE93D8, // 淡紫
                    0x7986CB, // 淡靛
                    0x4FC3F7, // 淡青
                    0xAED581, // 淡绿
                    0xFF8A80, // 淡红橙
                    0xBCAAA4  // 淡棕
                ],
                lineColor: 0x546E7A,
                highlightColor: 0xFF80AB,
                linkPreviewColor: 0x00E676,
                textColor: 0xffffff,
                gridColor: 0x333333,
                starColor: 0xffffff
            };
        }
    };

    // 3. 创建节点材质
    const createNodeMaterial = (color, isDarkMode) => {
        return new THREE.MeshPhongMaterial({
            color: color,
            shininess: 100,
            specular: isDarkMode ? 0x222222 : 0x111111,
            emissive: new THREE.Color(color).multiplyScalar(isDarkMode ? 0.2 : 0.1),
            emissiveIntensity: 0.3
        });
    };

    // 4. Three.js 初始化
    useEffect(() => {
        if (knowledgePoints.length === 0 || isRenderingRef.current) return;
        
        const currentMount = mountRef.current;
        if (!currentMount) return;
        
        if (currentMount.children.length > 0) {
            console.log('已经渲染过了，跳过重复渲染');
            return;
        }

        console.log('开始渲染3D知识宇宙，知识点数:', knowledgePoints.length);
        isRenderingRef.current = true;

        const colorConfig = getColorConfig();
        const isDarkMode = colorMode === 'dark';

        // 创建场景
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(colorConfig.backgroundColor);
        sceneRef.current = scene;

        // 创建相机
        const camera = new THREE.PerspectiveCamera(
            60,
            currentMount.clientWidth / currentMount.clientHeight,
            0.1,
            1000
        );
        camera.position.set(0, 20, 40);

        // 创建渲染器
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        currentMount.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        // 添加轨道控制器
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.rotateSpeed = 0.5;
        controls.enablePan = true;
        controls.panSpeed = 0.5;
        controls.minDistance = 10;
        controls.maxDistance = 100;
        controlsRef.current = controls;

        // 双击恢复初始状态
        renderer.domElement.addEventListener('dblclick', () => {
            controls.reset();
        });

        // 存储对象
        const nodeObjects = new Map();
        const spheres = [];
        const lines = [];
        const materials = [];
        const geometries = [];
        const labels = [];
        nodeObjectsRef.current = nodeObjects;
        lineObjectsRef.current = lines;

        // 创建知识点节点
        console.log('创建3D节点...');
        const sphereGeometry = new THREE.SphereGeometry(1, 32, 32);
        geometries.push(sphereGeometry);
        
        knowledgePoints.forEach((kp, index) => {
            const colorIndex = index % colorConfig.nodeColors.length;
            const nodeMaterial = createNodeMaterial(colorConfig.nodeColors[colorIndex], isDarkMode);
            materials.push(nodeMaterial);
            
            const sphere = new THREE.Mesh(sphereGeometry, nodeMaterial);
            sphere.castShadow = true;
            sphere.receiveShadow = true;
            
            // 优化布局：圆形排列
            const radius = 20;
            const angle = (Math.PI * 2 * index) / knowledgePoints.length;
            const heightVariation = (Math.random() - 0.5) * 8;
            
            sphere.position.set(
                radius * Math.cos(angle),
                heightVariation,
                radius * Math.sin(angle)
            );
            
            sphere.userData = { 
                id: kp._id,
                title: kp.title,
                content: kp.content,
                originalPosition: sphere.position.clone(),
                color: colorConfig.nodeColors[colorIndex],
                material: nodeMaterial
            };
            
            scene.add(sphere);
            nodeObjects.set(kp._id, sphere);
            spheres.push(sphere);

            // 创建文字标签
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = 256;
            canvas.height = 64;
            
            // 根据模式设置标签背景
            context.clearRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = isDarkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.85)';
            context.fillRect(0, 0, canvas.width, canvas.height);
            
            context.font = 'bold 20px "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillStyle = colorConfig.textColor;
            
            // 确保标题不会太长
            const title = kp.title.length > 12 ? kp.title.substring(0, 12) + '...' : kp.title;
            context.fillText(title, canvas.width / 2, canvas.height / 2);
            
            const texture = new THREE.CanvasTexture(canvas);
            const labelMaterial = new THREE.SpriteMaterial({ 
                map: texture,
                transparent: true,
                opacity: 0.9
            });
            materials.push(labelMaterial);
            
            const label = new THREE.Sprite(labelMaterial);
            label.position.copy(sphere.position);
            label.position.y += 2.5;
            label.scale.set(10, 2.5, 1);
            label.userData = { id: kp._id };
            
            scene.add(label);
            labels.push(label);
        });

        // 创建连接关系
        const links = [];
        for (let i = 0; i < knowledgePoints.length; i++) {
            for (let j = i + 1; j < knowledgePoints.length; j++) {
                const kp1 = knowledgePoints[i];
                const kp2 = knowledgePoints[j];
                
                // 根据类别和时间创建连接
                if (kp1.category === kp2.category || 
                    Math.random() > 0.7) { // 随机连接一些节点
                    links.push({
                        source: kp1._id,
                        target: kp2._id,
                        strength: 0.3 + Math.random() * 0.7
                    });
                }
            }
        }

        const maxLinks = Math.min(links.length, knowledgePoints.length * 2);
        const selectedLinks = links.slice(0, maxLinks);
        
        setStats({
            nodes: knowledgePoints.length,
            links: selectedLinks.length
        });

        // 创建连接线
        console.log('创建3D连接线...');
        const lineMaterial = new THREE.LineBasicMaterial({ 
            color: colorConfig.lineColor, 
            transparent: true, 
            opacity: 0.6,
            linewidth: 1.5
        });
        materials.push(lineMaterial);
        
        selectedLinks.forEach(link => {
            const sourceNode = nodeObjects.get(link.source);
            const targetNode = nodeObjects.get(link.target);
            
            if (sourceNode && targetNode) {
                const lineGeometry = new THREE.BufferGeometry();
                const positions = new Float32Array(6);
                positions[0] = sourceNode.position.x;
                positions[1] = sourceNode.position.y;
                positions[2] = sourceNode.position.z;
                positions[3] = targetNode.position.x;
                positions[4] = targetNode.position.y;
                positions[5] = targetNode.position.z;
                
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

        // 临时连线预览
        let tempLinkLine = null;

        // 添加光照
        const ambientLight = new THREE.AmbientLight(
            colorConfig.ambientLightColor,
            colorConfig.ambientLightIntensity
        );
        scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(30, 50, 30);
        directionalLight.castShadow = true;
        scene.add(directionalLight);

        // 添加辅助网格
        const gridHelper = new THREE.GridHelper(40, 20, colorConfig.gridColor, colorConfig.gridColor);
        gridHelper.position.y = -10;
        scene.add(gridHelper);

        // 鼠标交互
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let currentSelectedSphere = null;

        const handleCanvasClick = (event) => {
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);

            if (intersects.length > 0) {
                const clickedSphere = intersects[0].object;
                
                if (isCreatingLink) {
                    // 如果是创建连线模式
                    if (!linkSource) {
                        // 选择第一个节点
                        setLinkSource(clickedSphere.userData.id);
                        clickedSphere.material.emissive.setHex(colorConfig.linkPreviewColor);
                        clickedSphere.material.emissiveIntensity = 0.8;
                    } else if (linkSource !== clickedSphere.userData.id) {
                        // 选择第二个节点，创建连线
                        console.log('创建连线:', linkSource, '->', clickedSphere.userData.id);
                        
                        // 创建新连线
                        const sourceNode = nodeObjects.get(linkSource);
                        const targetNode = clickedSphere;
                        
                        if (sourceNode && targetNode) {
                            const lineGeometry = new THREE.BufferGeometry();
                            const positions = new Float32Array(6);
                            positions[0] = sourceNode.position.x;
                            positions[1] = sourceNode.position.y;
                            positions[2] = sourceNode.position.z;
                            positions[3] = targetNode.position.x;
                            positions[4] = targetNode.position.y;
                            positions[5] = targetNode.position.z;
                            lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                            geometries.push(lineGeometry);
                            
                            const newLineMaterial = new THREE.LineBasicMaterial({ 
                                color: colorConfig.highlightColor, 
                                transparent: true, 
                                opacity: 0.8,
                                linewidth: 2
                            });
                            materials.push(newLineMaterial);
                            
                            const line = new THREE.Line(lineGeometry, newLineMaterial);
                            line.userData = {
                                sourceId: linkSource,
                                targetId: clickedSphere.userData.id,
                                geometry: lineGeometry,
                                isNew: true
                            };
                            
                            scene.add(line);
                            lines.push(line);
                            
                            // 更新统计
                            setStats(prev => ({
                                ...prev,
                                links: prev.links + 1
                            }));
                        }
                        
                        // 重置创建连线状态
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

                    // 高亮选中的节点
                    currentSelectedSphere = clickedSphere;
                    currentSelectedSphere.material.emissive.setHex(colorConfig.highlightColor);
                    currentSelectedSphere.material.emissiveIntensity = 0.8;
                    
                    // 更新React状态
                    setSelectedNode({
                        id: clickedSphere.userData.id,
                        title: clickedSphere.userData.title,
                        content: clickedSphere.userData.content
                    });
                }

            } else {
                if (isCreatingLink && linkSource) {
                    // 点击空白处取消创建连线
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere) {
                        sourceSphere.material.emissive.setHex(0x000000);
                        sourceSphere.material.emissiveIntensity = 0;
                    }
                    setIsCreatingLink(false);
                    setLinkSource(null);
                } else if (currentSelectedSphere && !isCreatingLink) {
                    // 点击空白区域，取消选中
                    currentSelectedSphere.material.emissive.setHex(0x000000);
                    currentSelectedSphere.material.emissiveIntensity = 0;
                    currentSelectedSphere = null;
                    setSelectedNode(null);
                }
            }
        };

        // 鼠标移动事件（悬停高亮）
        const handleMouseMove = (event) => {
            if (!currentMount || currentSelectedSphere) return;
            
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);
            
            // 重置所有悬停效果
            spheres.forEach(sphere => {
                if (sphere.userData.isHovered) {
                    sphere.material.emissive.setHex(0x000000);
                    sphere.material.emissiveIntensity = 0;
                    sphere.userData.isHovered = false;
                }
            });
            
            // 设置新的悬停效果
            if (intersects.length > 0) {
                const hoveredSphere = intersects[0].object;
                hoveredSphere.material.emissive.setHex(isDarkMode ? 0xffffff : 0x000000);
                hoveredSphere.material.emissiveIntensity = 0.3;
                hoveredSphere.userData.isHovered = true;
                renderer.domElement.style.cursor = 'pointer';
                
                // 如果是创建连线模式且有源节点，显示预览线
                if (isCreatingLink && linkSource) {
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere && hoveredSphere !== sourceSphere) {
                        if (!tempLinkLine) {
                            const lineGeometry = new THREE.BufferGeometry();
                            const positions = new Float32Array(6);
                            lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                            
                            const tempLineMaterial = new THREE.LineBasicMaterial({ 
                                color: colorConfig.linkPreviewColor,
                                transparent: true,
                                opacity: 0.4,
                                linewidth: 1.5
                            });
                            
                            tempLinkLine = new THREE.Line(lineGeometry, tempLineMaterial);
                            scene.add(tempLinkLine);
                        }
                        
                        const positions = tempLinkLine.geometry.attributes.position.array;
                        positions[0] = sourceSphere.position.x;
                        positions[1] = sourceSphere.position.y;
                        positions[2] = sourceSphere.position.z;
                        positions[3] = hoveredSphere.position.x;
                        positions[4] = hoveredSphere.position.y;
                        positions[5] = hoveredSphere.position.z;
                        tempLinkLine.geometry.attributes.position.needsUpdate = true;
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

        // 键盘交互
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                if (currentSelectedSphere) {
                    currentSelectedSphere.material.emissive.setHex(0x000000);
                    currentSelectedSphere.material.emissiveIntensity = 0;
                    currentSelectedSphere = null;
                    setSelectedNode(null);
                }
                if (isCreatingLink && linkSource) {
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere) {
                        sourceSphere.material.emissive.setHex(0x000000);
                        sourceSphere.material.emissiveIntensity = 0;
                    }
                    setIsCreatingLink(false);
                    setLinkSource(null);
                }
            }
        };

        // 添加事件监听器
        renderer.domElement.addEventListener('click', handleCanvasClick);
        renderer.domElement.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('keydown', handleKeyDown);

        // 动画循环
        const clock = new THREE.Clock();
        
        const animate = () => {
            animationIdRef.current = requestAnimationFrame(animate);
            
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();
            
            // 星球浮动动画
            spheres.forEach((sphere, index) => {
                const originalPos = sphere.userData.originalPosition;
                const floatSpeed = 0.5 + index * 0.02;
                
                sphere.position.x = originalPos.x + Math.sin(elapsedTime * floatSpeed + index) * 0.3;
                sphere.position.y = originalPos.y + Math.cos(elapsedTime * floatSpeed * 0.7 + index) * 0.2;
                sphere.position.z = originalPos.z + Math.sin(elapsedTime * floatSpeed * 0.3 + index) * 0.4;
                
                sphere.rotation.y += deltaTime * 0.3;
                sphere.rotation.x += deltaTime * 0.1;
                
                // 更新标签位置
                const label = labels[index];
                if (label) {
                    const labelOffset = 2.5 + Math.sin(elapsedTime * 0.3 + index) * 0.2;
                    label.position.copy(sphere.position);
                    label.position.y += labelOffset;
                    label.lookAt(camera.position);
                }
            });
            
            // 更新连接线位置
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
            console.log('清理3D场景资源...');
            isRenderingRef.current = false;
            
            if (animationIdRef.current) {
                cancelAnimationFrame(animationIdRef.current);
            }
            
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('keydown', handleKeyDown);
            
            if (renderer && renderer.domElement) {
                renderer.domElement.removeEventListener('click', handleCanvasClick);
                renderer.domElement.removeEventListener('mousemove', handleMouseMove);
                renderer.domElement.removeEventListener('dblclick', () => {});
            }
            
            if (currentMount && renderer && renderer.domElement) {
                try {
                    currentMount.removeChild(renderer.domElement);
                } catch (e) {
                    console.warn('移除渲染器DOM元素失败:', e);
                }
            }
            
            // 清理Three.js资源
            try {
                materials.forEach(material => {
                    if (material && material.dispose) {
                        material.dispose();
                        if (material.map) material.map.dispose();
                    }
                });
                
                geometries.forEach(geometry => {
                    if (geometry && geometry.dispose) {
                        geometry.dispose();
                    }
                });
                
                scene.clear();
                
            } catch (error) {
                console.error('资源清理时出错:', error);
            }
            
            // 最后清理渲染器和控制器
            if (renderer) {
                try {
                    renderer.dispose();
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
            
            console.log('3D场景资源清理完成');
        };
    }, [knowledgePoints, colorMode, isCreatingLink, linkSource]);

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
                background: colorMode === 'dark' 
                    ? 'linear-gradient(135deg, #121212 0%, #1a1a1a 100%)' 
                    : 'linear-gradient(135deg, #f8f9fa 0%, #e3f2fd 100%)',
                color: colorMode === 'dark' ? 'white' : '#333'
            }}>
                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🌌</div>
                <h3 style={{ color: colorMode === 'dark' ? '#64B5F6' : '#4A90E2' }}>
                    正在构建知识宇宙...
                </h3>
                <p style={{ 
                    color: colorMode === 'dark' ? '#90A4AE' : '#666',
                    marginTop: '10px' 
                }}>
                    加载知识点数据并初始化三维场景
                </p>
            </div>
        );
    }

    return (
        <div style={{ 
            width: '100%', 
            height: '80vh', 
            position: 'relative',
            background: colorMode === 'dark' ? '#121212' : '#f8f9fa'
        }}>
            {/* 错误提示 */}
            {error && (
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: colorMode === 'dark' 
                        ? 'rgba(239, 71, 111, 0.9)' 
                        : 'rgba(255, 107, 107, 0.85)',
                    color: 'white',
                    padding: '15px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.2)',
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
            
            {/* 顶部控制栏 */}
            <div style={{
                position: 'absolute',
                top: '20px',
                left: '20px',
                zIndex: 1000,
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap'
            }}>
                {/* 模式切换按钮 */}
                <button
                    onClick={toggleColorMode}
                    style={{
                        padding: '10px 20px',
                        background: colorMode === 'dark' 
                            ? 'rgba(100, 181, 246, 0.85)' 
                            : 'rgba(74, 144, 226, 0.85)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontWeight: 'bold',
                        backdropFilter: 'blur(10px)',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                    }}
                >
                    {colorMode === 'dark' ? '🌙 深色模式' : '☀️ 浅色模式'}
                </button>

                {/* 创建连线按钮 */}
                <button
                    onClick={isCreatingLink ? cancelCreatingLink : startCreatingLink}
                    style={{
                        padding: '10px 20px',
                        background: isCreatingLink 
                            ? 'rgba(239, 71, 111, 0.85)' 
                            : 'rgba(80, 200, 120, 0.85)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontWeight: 'bold',
                        backdropFilter: 'blur(10px)',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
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
                    background: colorMode === 'dark' 
                        ? 'rgba(0, 230, 118, 0.2)' 
                        : 'rgba(0, 200, 83, 0.15)',
                    color: colorMode === 'dark' ? '#00E676' : '#00C853',
                    padding: '12px 20px',
                    borderRadius: '8px',
                    border: `1px solid ${colorMode === 'dark' ? '#00E676' : '#00C853'}`,
                    backdropFilter: 'blur(10px)',
                    maxWidth: '300px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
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
                background: colorMode === 'dark' 
                    ? 'rgba(18, 18, 18, 0.8)' 
                    : 'rgba(255, 255, 255, 0.85)',
                color: colorMode === 'dark' ? 'white' : '#333',
                padding: '15px',
                borderRadius: '10px',
                border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                backdropFilter: 'blur(10px)',
                minWidth: '180px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
                <div style={{ 
                    marginBottom: '10px', 
                    color: colorMode === 'dark' ? '#64B5F6' : '#4A90E2', 
                    fontWeight: 'bold' 
                }}>
                    📊 知识宇宙统计
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>知识星球:</span>
                    <span style={{ 
                        color: colorMode === 'dark' ? '#81C784' : '#50C878', 
                        fontWeight: 'bold' 
                    }}>
                        {stats.nodes}
                    </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>知识连接:</span>
                    <span style={{ 
                        color: colorMode === 'dark' ? '#FFD54F' : '#FFD166', 
                        fontWeight: 'bold' 
                    }}>
                        {stats.links}
                    </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>选中节点:</span>
                    <span style={{ 
                        color: colorMode === 'dark' ? '#FF80AB' : '#FF4081', 
                        fontWeight: 'bold' 
                    }}>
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
                background: colorMode === 'dark' 
                    ? 'rgba(18, 18, 18, 0.8)' 
                    : 'rgba(255, 255, 255, 0.85)',
                color: colorMode === 'dark' ? 'white' : '#333',
                padding: '15px',
                borderRadius: '10px',
                border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                backdropFilter: 'blur(10px)',
                fontSize: '14px',
                maxWidth: '250px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
                <div style={{ 
                    color: colorMode === 'dark' ? '#FFD54F' : '#FFD166', 
                    fontWeight: 'bold', 
                    marginBottom: '8px' 
                }}>
                    🎮 操作指南
                </div>
                <div style={{ marginBottom: '4px' }}>• 左键拖拽：旋转视角</div>
                <div style={{ marginBottom: '4px' }}>• 滚轮：缩放画面</div>
                <div style={{ marginBottom: '4px' }}>• 右键拖拽：平移场景</div>
                <div style={{ marginBottom: '4px' }}>• 双击：恢复初始状态</div>
                <div style={{ marginBottom: '4px' }}>• 悬停：高亮显示节点</div>
                <div style={{ marginBottom: '4px' }}>• ESC键：取消选中/连线</div>
                <div>• 点击"创建连线"建立关联</div>
            </div>
            
            {/* 选中节点信息面板 */}
            {selectedNode && (
                <div style={{
                    position: 'absolute',
                    bottom: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: colorMode === 'dark' 
                        ? 'rgba(18, 18, 18, 0.9)' 
                        : 'rgba(255, 255, 255, 0.95)',
                    color: colorMode === 'dark' ? 'white' : '#333',
                    padding: '20px',
                    borderRadius: '12px',
                    border: `1px solid ${colorMode === 'dark' ? 'rgba(100, 181, 246, 0.3)' : 'rgba(74, 144, 226, 0.3)'}`,
                    backdropFilter: 'blur(10px)',
                    maxWidth: '350px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
                }}>
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        marginBottom: '15px',
                        paddingBottom: '10px',
                        borderBottom: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`
                    }}>
                        <div style={{ 
                            width: '40px', 
                            height: '40px', 
                            background: colorMode === 'dark' ? '#64B5F6' : '#4A90E2',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: '12px',
                            color: 'white',
                            fontWeight: 'bold'
                        }}>
                            {selectedNode.title?.charAt(0) || 'K'}
                        </div>
                        <div style={{ flex: 1 }}>
                            <h3 style={{ 
                                margin: 0, 
                                color: colorMode === 'dark' ? '#64B5F6' : '#4A90E2',
                                fontSize: '1.2rem'
                            }}>
                                {selectedNode.title}
                            </h3>
                            <div style={{ 
                                fontSize: '0.8rem', 
                                color: colorMode === 'dark' ? '#90A4AE' : '#666',
                                marginTop: '4px'
                            }}>
                                ID: {selectedNode.id.substring(0, 8)}...
                            </div>
                        </div>
                        <button 
                            onClick={() => setSelectedNode(null)}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: colorMode === 'dark' ? '#90A4AE' : '#999',
                                cursor: 'pointer',
                                fontSize: '1.5rem',
                                padding: '5px'
                            }}
                        >
                            ×
                        </button>
                    </div>
                    
                    <div style={{ 
                        fontSize: '0.9rem', 
                        lineHeight: '1.6',
                        maxHeight: '200px',
                        overflowY: 'auto',
                        paddingRight: '10px',
                        color: colorMode === 'dark' ? '#E0E0E0' : '#555'
                    }}>
                        {selectedNode.content}
                    </div>
                    
                    <div style={{ 
                        marginTop: '15px', 
                        paddingTop: '10px',
                        borderTop: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                        fontSize: '0.85rem',
                        color: colorMode === 'dark' ? '#81C784' : '#50C878'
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
                color: colorMode === 'dark' ? 'white' : '#333',
                textAlign: 'center',
                background: colorMode === 'dark' 
                    ? 'rgba(18, 18, 18, 0.7)' 
                    : 'rgba(255, 255, 255, 0.85)',
                padding: '12px 35px',
                borderRadius: '50px',
                backdropFilter: 'blur(10px)',
                border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
            }}>
                <h2 style={{ 
                    margin: 0, 
                    background: colorMode === 'dark' 
                        ? 'linear-gradient(45deg, #64B5F6, #BA68C8, #FFD54F)'
                        : 'linear-gradient(45deg, #4A90E2, #9D4EDD, #FFD166)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontSize: '1.5rem'
                }}>
                    🪐 3D知识宇宙
                </h2>
                <div style={{ 
                    fontSize: '0.8rem', 
                    color: colorMode === 'dark' ? '#90A4AE' : '#666',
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
                    cursor: isCreatingLink ? 'crosshair' : 'grab'
                }} 
            />
        </div>
    );
}

export default KnowledgeUniversePage;