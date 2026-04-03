// src/pages/ThreeJSPage.jsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import apiClient from '../api/axios';
import { useNavigate } from 'react-router-dom';

function ThreeJSPage() {
    const mountRef = useRef(null);
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [colorMode, setColorMode] = useState('dark');
    const [isCreatingLink, setIsCreatingLink] = useState(false);
    const [linkSource, setLinkSource] = useState(null);
    const [selectedNode, setSelectedNode] = useState(null);
    const navigate = useNavigate();
    
    const isRendering = useRef(false);
    const cleanupRef = useRef(false);

    // 获取图谱数据
    useEffect(() => {
        console.log('开始请求知识图谱数据...');
        setLoading(true);
        
        const controller = new AbortController();
        
        apiClient.get('/graph/knowledge-map', { signal: controller.signal })
            .then(response => {
                console.log('知识图谱数据获取成功:', response.data);
                
                const data = response.data;
                const formattedData = {
                    nodes: data.nodes || [],
                    links: data.links || data.edges || []
                };
                
                setGraphData(formattedData);
                setLoading(false);
                setError(null);
            })
            .catch(error => {
                if (error.name === 'AbortError') {
                    console.log('请求被取消');
                    return;
                }
                
                console.error('获取知识图谱数据失败:', error);
                setLoading(false);
                
                if (error.response?.status === 404) {
                    setError('API /graph/knowledge-map 未找到');
                } else if (error.response?.status === 401) {
                    setError('未授权，请先登录');
                } else {
                    setError('网络连接错误，请检查服务器状态');
                }
                
                console.log('使用模拟数据进行演示...');
                const mockData = generateMockGraphData();
                setGraphData(mockData);
            });
            
        return () => {
            controller.abort();
        };
    }, []);

    // 生成模拟数据
    const generateMockGraphData = () => {
        console.log('生成模拟数据...');
        
        const mockNodes = [];
        const mockLinks = [];
        
        const topics = [
            '计算机网络', '软件体系结构', '数据挖掘理论', '最优化理论', 'test1',
            '软件项目管理', 'test2', '用户智能评价', 'test3', '操作系统',
            'JavaScript', 'React', 'Three.js', 'Node.js', 'Python',
            '机器学习', '深度学习', '神经网络', '数据可视化', 'WebGL'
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
        
        for (let i = 0; i < mockNodes.length; i++) {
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
                    value: 0.5 + Math.random() * 1.5,
                    id: `link_${mockNodes[i].id}_${mockNodes[j].id}`
                });
            });
        }
        
        return { nodes: mockNodes, links: mockLinks };
    };

    // 根据颜色模式获取颜色配置
    const getColorConfig = () => {
        if (colorMode === 'light') {
            return {
                backgroundColor: 0xf0f7ff,
                ambientLightColor: 0xffffff,
                ambientLightIntensity: 0.7,
                nodeColors: [
                    0x4A90E2, 0x50C878, 0xFF6B6B, 0xFFD166, 0x9D4EDD,
                    0x06D6A0, 0x118AB2, 0xEF476F, 0xFF9A76, 0x7209B7,
                    0x3A86FF, 0x38B000, 0xFF5400, 0x8338EC, 0x3A0CA3
                ],
                lineColor: 0x90A4AE,
                starColor: 0x888888,
                highlightColor: 0xFF4081,
                linkPreviewColor: 0x00C853,
                hoverColor: 0xFFFF00,
                selectedColor: 0xFF0000,
                relatedColor: 0xFFA500  // 添加相关节点高亮颜色
            };
        } else {
            return {
                backgroundColor: 0x121212,
                ambientLightColor: 0x333366,
                ambientLightIntensity: 0.3,
                nodeColors: [
                    0x64B5F6, 0x81C784, 0xFFD54F, 0xFF8A65, 0xBA68C8,
                    0x4DB6AC, 0xFFB74D, 0xA1887F, 0x90A4AE, 0xCE93D8,
                    0x7986CB, 0x4FC3F7, 0xAED581, 0xFF8A80, 0xBCAAA4
                ],
                lineColor: 0x546E7A,
                starColor: 0xffffff,
                highlightColor: 0xFF80AB,
                linkPreviewColor: 0x00E676,
                hoverColor: 0xFFFF00,
                selectedColor: 0xFF0000,
                relatedColor: 0xFFD700  // 添加相关节点高亮颜色
            };
        }
    };

    // 创建球形材质
    const createSphereMaterial = (color, isDarkMode) => {
        if (isDarkMode) {
            return new THREE.MeshStandardMaterial({
                color: color,
                metalness: 0.5,
                roughness: 0.3,
                emissive: new THREE.Color(color).multiplyScalar(0.2),
                emissiveIntensity: 0.4
            });
        } else {
            return new THREE.MeshStandardMaterial({
                color: color,
                metalness: 0.2,
                roughness: 0.5,
                emissive: new THREE.Color(color).multiplyScalar(0.1),
                emissiveIntensity: 0.2
            });
        }
    };

    // 创建中文标签纹理
    const createChineseLabelTexture = (title, isDarkMode) => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        const fontSize = 24;
        const padding = 10;
        const charWidth = fontSize * 1.1;
        const titleWidth = title.length * charWidth;
        
        let canvasWidth = Math.min(titleWidth + padding * 2, 300);
        let canvasHeight = fontSize + padding * 2;
        
        const maxWidth = 250;
        if (titleWidth > maxWidth) {
            const lines = Math.ceil(titleWidth / maxWidth);
            canvasHeight = lines * (fontSize * 1.3) + padding * 2;
            canvasWidth = Math.min(maxWidth + padding * 2, 300);
        }
        
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        
        context.clearRect(0, 0, canvas.width, canvas.height);
        
        context.fillStyle = isDarkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.85)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        context.font = `bold ${fontSize}px "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = isDarkMode ? '#ffffff' : '#333333';
        
        if (titleWidth > maxWidth) {
            const charsPerLine = Math.floor(maxWidth / charWidth);
            const lines = [];
            
            for (let i = 0; i < title.length; i += charsPerLine) {
                lines.push(title.substring(i, i + charsPerLine));
            }
            
            const displayLines = lines.slice(0, 2);
            const lineHeight = fontSize * 1.3;
            const startY = canvas.height / 2 - ((displayLines.length - 1) * lineHeight) / 2;
            
            displayLines.forEach((line, lineIndex) => {
                const y = startY + lineIndex * lineHeight;
                context.fillText(line, canvas.width / 2, y);
            });
        } else {
            context.fillText(title, canvas.width / 2, canvas.height / 2);
        }
        
        return { 
            canvas, 
            width: canvas.width, 
            height: canvas.height,
            scaleX: canvas.width / 50,
            scaleY: canvas.height / 50
        };
    };

    // 保存手动创建的连线
    const saveManualLink = async (sourceId, targetId) => {
        try {
            const response = await apiClient.post('/graph/manual-link', {
                sourceId,
                targetId,
                label: '手动关联',
                strength: 1.0
            });
            
            console.log('关联保存成功:', response.data);
            
            if (response.data.success) {
                // 更新前端状态
                const newLink = response.data.link;
                setGraphData(prev => ({
                    ...prev,
                    links: [...prev.links, {
                        source: newLink.source,
                        target: newLink.target,
                        value: newLink.value,
                        label: newLink.label,
                        category: 'manual',
                        isManual: true,
                        id: newLink.id
                    }]
                }));
                
                return true;
            }
            return false;
        } catch (error) {
            console.error('保存关联失败:', error);
            alert('保存关联失败，请检查网络连接');
            return false;
        }
    };

    // Three.js 渲染主逻辑
    useEffect(() => {
        if (graphData.nodes.length === 0) return;
        if (isRendering.current) return;
        
        const currentMount = mountRef.current;
        if (!currentMount) return;
        
        if (currentMount.children.length > 0) {
            console.log('已经渲染过了，跳过重复渲染');
            return;
        }

        console.log('开始渲染3D场景，节点数:', graphData.nodes.length, '连接数:', graphData.links.length);
        isRendering.current = true;
        cleanupRef.current = false;

        const colorConfig = getColorConfig();
        const isDarkMode = colorMode === 'dark';

        // 创建场景
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(colorConfig.backgroundColor);

        // 创建相机
        const camera = new THREE.PerspectiveCamera(
            60,
            currentMount.clientWidth / currentMount.clientHeight,
            0.1,
            1000
        );
        camera.position.set(0, 20, 30);

        // 创建渲染器
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        currentMount.appendChild(renderer.domElement);
        renderer.domElement.style.position = 'absolute';
        renderer.domElement.style.zIndex = '1';

        // 添加轨道控制器
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.rotateSpeed = 0.5;
        controls.enablePan = true;
        controls.panSpeed = 0.5;
        controls.minDistance = 10;
        controls.maxDistance = 100;

        // 存储对象
        const nodeObjects = new Map();
        const spheres = [];
        const lines = [];
        const materials = [];
        const geometries = [];
        const labels = [];

        // 临时连线预览
        let tempLinkLine = null;
        let hoveredSphere = null;
        let selectedSphere = null;
        let relatedNodes = new Set(); // 存储相关节点ID
        let relatedLines = new Set(); // 存储相关连线索引

        // 创建节点
        console.log('创建3D节点...');
        const sphereGeometry = new THREE.SphereGeometry(1, 32, 32);
        geometries.push(sphereGeometry);
        
        graphData.nodes.forEach((node, index) => {
            const colorIndex = index % colorConfig.nodeColors.length;
            const nodeMaterial = createSphereMaterial(colorConfig.nodeColors[colorIndex], isDarkMode);
            materials.push(nodeMaterial);
            
            const sphere = new THREE.Mesh(sphereGeometry, nodeMaterial);
            sphere.castShadow = true;
            sphere.receiveShadow = true;
            
            const radius = 15;
            const angle = (Math.PI * 2 * index) / graphData.nodes.length;
            const heightVariation = (Math.random() - 0.5) * 5;
            
            sphere.position.set(
                radius * Math.cos(angle),
                heightVariation,
                radius * Math.sin(angle)
            );
            
            sphere.userData = { 
                id: node.id, 
                name: node.name || node.label || '未知节点',
                title: node.name || node.label || '未命名',
                originalPosition: sphere.position.clone(),
                color: colorConfig.nodeColors[colorIndex],
                material: nodeMaterial,
                originalEmissive: new THREE.Color(colorConfig.nodeColors[colorIndex]).multiplyScalar(isDarkMode ? 0.2 : 0.1),
                originalEmissiveIntensity: isDarkMode ? 0.4 : 0.2,
                isSelected: false,
                isHovered: false,
                isRelated: false
            };
            
            // 设置初始发光效果
            sphere.material.emissive.copy(sphere.userData.originalEmissive);
            sphere.material.emissiveIntensity = sphere.userData.originalEmissiveIntensity;
            
            scene.add(sphere);
            nodeObjects.set(node.id, sphere);
            spheres.push(sphere);

            // 创建文字标签
            const labelInfo = createChineseLabelTexture(sphere.userData.title, isDarkMode);
            const texture = new THREE.CanvasTexture(labelInfo.canvas);
            texture.needsUpdate = true;
            
            const labelMaterial = new THREE.SpriteMaterial({ 
                map: texture,
                transparent: true,
                opacity: 0.9,
                depthTest: false
            });
            materials.push(labelMaterial);
            
            const label = new THREE.Sprite(labelMaterial);
            label.position.copy(sphere.position);
            label.position.y += 2.5;
            
            label.scale.set(labelInfo.scaleX, labelInfo.scaleY, 1);
            
            label.userData = { 
                id: node.id,
                canvas: labelInfo.canvas
            };
            
            scene.add(label);
            labels.push(label);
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
        
        graphData.links.forEach((link, index) => {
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
                    geometry: lineGeometry,
                    originalColor: colorConfig.lineColor,
                    originalOpacity: 0.6,
                    isManual: link.isManual || false,
                    index: index
                };
                
                scene.add(line);
                lines.push(line);
            }
        });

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
        const gridHelper = new THREE.GridHelper(40, 20, isDarkMode ? 0x333333 : 0xcccccc, isDarkMode ? 0x444444 : 0xdddddd);
        gridHelper.position.y = -10;
        scene.add(gridHelper);

        // 鼠标交互
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();

        // 重置悬停效果
        const resetHoverEffects = () => {
            // 重置所有节点发光效果
            spheres.forEach(sphere => {
                if (sphere !== selectedSphere) {
                    sphere.material.emissive.copy(sphere.userData.originalEmissive);
                    sphere.material.emissiveIntensity = sphere.userData.originalEmissiveIntensity;
                    sphere.userData.isHovered = false;
                    sphere.userData.isRelated = false;
                }
            });
            
            // 重置所有连线颜色
            lines.forEach(line => {
                line.material.color.setHex(line.userData.originalColor);
                line.material.opacity = line.userData.originalOpacity;
            });
            
            relatedNodes.clear();
            relatedLines.clear();
        };

        // 处理鼠标悬停
        const handleMouseMove = (event) => {
            if (cleanupRef.current || !currentMount) return;
            
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);
            
            // 重置悬停效果
            resetHoverEffects();
            
            if (intersects.length > 0) {
                const newHoveredSphere = intersects[0].object;
                
                // 确保悬停的不是选中的节点
                if (newHoveredSphere !== selectedSphere) {
                    // 高亮悬停节点
                    newHoveredSphere.material.emissive.setHex(colorConfig.hoverColor);
                    newHoveredSphere.material.emissiveIntensity = 0.8;
                    newHoveredSphere.userData.isHovered = true;
                    
                    hoveredSphere = newHoveredSphere;
                    renderer.domElement.style.cursor = 'pointer';
                    
                    // 收集相关节点和连线
                    lines.forEach(line => {
                        if (line.userData.sourceId === newHoveredSphere.userData.id || 
                            line.userData.targetId === newHoveredSphere.userData.id) {
                            
                            // 高亮连线
                            line.material.color.setHex(colorConfig.highlightColor);
                            line.material.opacity = 0.9;
                            relatedLines.add(line.userData.index);
                            
                            // 获取相关节点ID
                            const relatedNodeId = line.userData.sourceId === newHoveredSphere.userData.id 
                                ? line.userData.targetId 
                                : line.userData.sourceId;
                            relatedNodes.add(relatedNodeId);
                        }
                    });
                    
                    // 高亮相关节点
                    relatedNodes.forEach(nodeId => {
                        const relatedSphere = nodeObjects.get(nodeId);
                        if (relatedSphere && relatedSphere !== newHoveredSphere && relatedSphere !== selectedSphere) {
                            relatedSphere.material.emissive.setHex(colorConfig.relatedColor);
                            relatedSphere.material.emissiveIntensity = 0.6;
                            relatedSphere.userData.isRelated = true;
                        }
                    });
                }
                
                // 连线预览（创建连线模式）
                if (isCreatingLink && linkSource) {
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere && newHoveredSphere !== sourceSphere) {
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
                        positions[3] = newHoveredSphere.position.x;
                        positions[4] = newHoveredSphere.position.y;
                        positions[5] = newHoveredSphere.position.z;
                        tempLinkLine.geometry.attributes.position.needsUpdate = true;
                    }
                }
            } else {
                // 鼠标没有悬停在任何节点上
                if (hoveredSphere) {
                    hoveredSphere = null;
                }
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

        // 处理点击事件
        const handleCanvasClick = (event) => {
            if (cleanupRef.current) return;
            
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);

            if (intersects.length > 0) {
                const clickedSphere = intersects[0].object;
                
                if (isCreatingLink) {
                    // 创建连线模式
                    if (!linkSource) {
                        setLinkSource(clickedSphere.userData.id);
                        clickedSphere.material.emissive.setHex(colorConfig.linkPreviewColor);
                        clickedSphere.material.emissiveIntensity = 0.8;
                    } else if (linkSource !== clickedSphere.userData.id) {
                        // 创建新连线
                        console.log('创建连线:', linkSource, '->', clickedSphere.userData.id);
                        
                        // 保存到后端
                        saveManualLink(linkSource, clickedSphere.userData.id);
                        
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
                                isNew: true,
                                isManual: true,
                                originalColor: colorConfig.highlightColor,
                                originalOpacity: 0.8,
                                index: lines.length
                            };
                            
                            scene.add(line);
                            lines.push(line);
                        }
                        
                        // 重置状态
                        const sourceSphere = nodeObjects.get(linkSource);
                        if (sourceSphere) {
                            sourceSphere.material.emissive.copy(sourceSphere.userData.originalEmissive);
                            sourceSphere.material.emissiveIntensity = sourceSphere.userData.originalEmissiveIntensity;
                        }
                        
                        setIsCreatingLink(false);
                        setLinkSource(null);
                    }
                } else {
                    // 正常选中模式
                    // 重置之前选中的节点
                    if (selectedSphere && selectedSphere !== clickedSphere) {
                        selectedSphere.material.emissive.copy(selectedSphere.userData.originalEmissive);
                        selectedSphere.material.emissiveIntensity = selectedSphere.userData.originalEmissiveIntensity;
                        selectedSphere.userData.isSelected = false;
                    }

                    selectedSphere = clickedSphere;
                    
                    // 设置选中高亮
                    selectedSphere.material.emissive.setHex(colorConfig.selectedColor);
                    selectedSphere.material.emissiveIntensity = 1.0;
                    selectedSphere.userData.isSelected = true;
                    
                    // 更新React状态
                    setSelectedNode({
                        id: clickedSphere.userData.id,
                        name: clickedSphere.userData.name,
                        title: clickedSphere.userData.title
                    });
                }

            } else {
                // 点击空白区域
                if (isCreatingLink && linkSource) {
                    // 取消创建连线
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere) {
                        sourceSphere.material.emissive.copy(sourceSphere.userData.originalEmissive);
                        sourceSphere.material.emissiveIntensity = sourceSphere.userData.originalEmissiveIntensity;
                    }
                    setIsCreatingLink(false);
                    setLinkSource(null);
                } else if (selectedSphere && !isCreatingLink) {
                    // 取消选中
                    selectedSphere.material.emissive.copy(selectedSphere.userData.originalEmissive);
                    selectedSphere.material.emissiveIntensity = selectedSphere.userData.originalEmissiveIntensity;
                    selectedSphere.userData.isSelected = false;
                    selectedSphere = null;
                    setSelectedNode(null);
                }
            }
        };

        // 处理双击事件
        const handleDoubleClick = (event) => {
            if (cleanupRef.current) return;
            
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(spheres);
            
            if (intersects.length > 0) {
                const clickedSphere = intersects[0].object;
                const nodeId = clickedSphere.userData.id;
                
                console.log('双击进入知识点:', nodeId);
                
                // 使用React Router导航
                navigate(`/kp/edit/${nodeId}`);
            }
        };

        // 键盘交互
        const handleKeyDown = (event) => {
            if (cleanupRef.current) return;
            
            if (event.key === 'Escape') {
                if (selectedSphere) {
                    selectedSphere.material.emissive.copy(selectedSphere.userData.originalEmissive);
                    selectedSphere.material.emissiveIntensity = selectedSphere.userData.originalEmissiveIntensity;
                    selectedSphere.userData.isSelected = false;
                    selectedSphere = null;
                    setSelectedNode(null);
                }
                if (isCreatingLink && linkSource) {
                    const sourceSphere = nodeObjects.get(linkSource);
                    if (sourceSphere) {
                        sourceSphere.material.emissive.copy(sourceSphere.userData.originalEmissive);
                        sourceSphere.material.emissiveIntensity = sourceSphere.userData.originalEmissiveIntensity;
                    }
                    setIsCreatingLink(false);
                    setLinkSource(null);
                }
            }
        };

        // 添加事件监听器
        renderer.domElement.addEventListener('click', handleCanvasClick);
        renderer.domElement.addEventListener('mousemove', handleMouseMove);
        renderer.domElement.addEventListener('dblclick', handleDoubleClick);
        window.addEventListener('keydown', handleKeyDown);

        // 动画循环
        const clock = new THREE.Clock();
        let animationFrameId = null;
        
        const animate = () => {
            if (cleanupRef.current) return;
            
            animationFrameId = requestAnimationFrame(animate);
            
            const deltaTime = clock.getDelta();
            const elapsedTime = clock.getElapsedTime();
            
            // 星球浮动动画
            if (!cleanupRef.current) {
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
            
            controls.update();
            renderer.render(scene, camera);
        };

        animate();
        
        // 窗口大小调整
        const handleResize = () => {
            if (cleanupRef.current || !currentMount) return;
            
            camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        };
        
        window.addEventListener('resize', handleResize);

        // 清理函数
        return () => {
            console.log('清理ThreeJSPage 3D场景资源...');
            cleanupRef.current = true;
            isRendering.current = false;
            
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }
            
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('keydown', handleKeyDown);
            
            if (renderer && renderer.domElement) {
                renderer.domElement.removeEventListener('click', handleCanvasClick);
                renderer.domElement.removeEventListener('mousemove', handleMouseMove);
                renderer.domElement.removeEventListener('dblclick', handleDoubleClick);
            }
            
            if (currentMount && renderer && renderer.domElement) {
                try {
                    currentMount.removeChild(renderer.domElement);
                } catch (e) {
                    console.warn('移除渲染器DOM元素失败:', e);
                }
            }
            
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
            
            console.log('ThreeJSPage 3D场景资源清理完成');
        };
    }, [graphData, colorMode, isCreatingLink, linkSource, navigate]);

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
                    : 'linear-gradient(135deg, #f0f7ff 0%, #e3f2fd 100%)',
                color: colorMode === 'dark' ? 'white' : '#333'
            }}>
                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🌌</div>
                <h3 style={{ color: colorMode === 'dark' ? '#64B5F6' : '#4A90E2' }}>
                    正在生成3D知识宇宙...
                </h3>
                <p style={{ 
                    color: colorMode === 'dark' ? '#90A4AE' : '#666',
                    marginTop: '10px' 
                }}>
                    初始化三维场景中，请稍候
                </p>
            </div>
        );
    }

    return (
        <div style={{ 
            width: '100%', 
            height: '80vh', 
            position: 'relative',
            background: colorMode === 'dark' ? '#121212' : '#f0f7ff',
            overflow: 'hidden'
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
                        <strong style={{ fontSize: '1.1rem' }}>API连接失败</strong>
                    </div>
                    <div style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>
                        {error}<br/>
                        <span style={{ opacity: 0.8 }}>当前显示模拟数据用于演示效果</span>
                    </div>
                </div>
            )}
            
            {/* 控制栏 */}
            <div style={{
                position: 'absolute',
                top: '20px',
                left: '20px',
                zIndex: 1000,
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap'
            }}>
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
            
            {/* 选中节点信息 */}
            {selectedNode && (
                <div style={{
                    position: 'absolute',
                    top: '100px',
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
                            {selectedNode.name?.charAt(0) || 'K'}
                        </div>
                        <div style={{ flex: 1 }}>
                            <h3 style={{ 
                                margin: 0, 
                                color: colorMode === 'dark' ? '#64B5F6' : '#4A90E2',
                                fontSize: '1.2rem'
                            }}>
                                {selectedNode.name}
                            </h3>
                            <div style={{ 
                                fontSize: '0.8rem', 
                                color: colorMode === 'dark' ? '#90A4AE' : '#666',
                                marginTop: '4px'
                            }}>
                                ID: {selectedNode.id?.substring(0, 8)}...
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
                        marginBottom: '15px',
                        color: colorMode === 'dark' ? '#E0E0E0' : '#555'
                    }}>
                        双击此节点可以进入知识点编辑页面
                    </div>
                    
                    <button
                        onClick={() => navigate(`/kp/edit/${selectedNode.id}`)}
                        style={{
                            width: '100%',
                            padding: '10px',
                            background: colorMode === 'dark' ? '#64B5F6' : '#4A90E2',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            textAlign: 'center'
                        }}
                    >
                        进入知识点编辑页面
                    </button>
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
                    🌟 知识宇宙统计
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>星球数量:</span>
                    <span style={{ 
                        color: colorMode === 'dark' ? '#81C784' : '#50C878', 
                        fontWeight: 'bold' 
                    }}>
                        {graphData.nodes.length}
                    </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>星际航线:</span>
                    <span style={{ 
                        color: colorMode === 'dark' ? '#FFD54F' : '#FFD166', 
                        fontWeight: 'bold' 
                    }}>
                        {graphData.links.length}
                    </span>
                </div>
            </div>
            
            {/* 操作提示 */}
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
                <div style={{ marginBottom: '4px' }}>• 鼠标悬停: 高亮节点和关联</div>
                <div style={{ marginBottom: '4px' }}>• 单击: 选中节点</div>
                <div style={{ marginBottom: '4px' }}>• <strong>双击: 进入知识点编辑</strong></div>
                <div style={{ marginBottom: '4px' }}>• 左键拖拽: 旋转视角</div>
                <div style={{ marginBottom: '4px' }}>• 滚轮: 缩放画面</div>
                <div style={{ marginBottom: '4px' }}>• 右键拖拽: 平移场景</div>
                <div style={{ marginBottom: '4px' }}>• ESC键: 取消选中/连线</div>
                <div>• 点击"创建连线"建立关联</div>
            </div>
            
            {/* Three.js 渲染器容器 - 放在前面 */}
            <div ref={mountRef} style={{ 
                width: '100%', 
                height: '100%',
                cursor: isCreatingLink ? 'crosshair' : 'grab'
            }} />
            
            {/* 标题 - 放在渲染器之后，确保在最上层 */}
            <div style={{
                position: 'absolute',
                top: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 1000, // 与其他控制元素相同的z-index
                color: colorMode === 'dark' ? 'white' : '#333',
                textAlign: 'center',
                background: colorMode === 'dark' 
                    ? 'rgba(18, 18, 18, 0.95)'
                    : 'rgba(255, 255, 255, 0.98)',
                padding: '12px 35px',
                borderRadius: '50px',
                backdropFilter: 'blur(15px)',
                border: `1px solid ${colorMode === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.15)'}`,
                boxShadow: colorMode === 'dark' 
                    ? '0 10px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(100, 181, 246, 0.1)'
                    : '0 10px 40px rgba(0,0,0,0.15), 0 0 0 1px rgba(74, 144, 226, 0.1)',
                pointerEvents: 'none' // 关键：避免标题拦截鼠标事件
            }}>
                <h2 style={{ 
                    margin: 0, 
                    background: colorMode === 'dark' 
                        ? 'linear-gradient(45deg, #64B5F6, #BA68C8, #FFD54F)'
                        : 'linear-gradient(45deg, #4A90E2, #9D4EDD, #FFD166)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    textShadow: colorMode === 'dark' 
                        ? '0 2px 10px rgba(100, 181, 246, 0.3)'
                        : '0 2px 10px rgba(74, 144, 226, 0.2)'
                }}>
                    🌌 3D知识宇宙
                </h2>
                <div style={{ 
                    fontSize: '0.85rem', 
                    color: colorMode === 'dark' ? '#90A4AE' : '#666',
                    marginTop: '6px',
                    fontWeight: 500,
                    letterSpacing: '0.5px'
                }}>
                    可视化知识网络与关联
                </div>
            </div>
        </div>
    );
}

export default ThreeJSPage;