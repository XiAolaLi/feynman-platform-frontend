import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const PERF_STORAGE_KEYS = {
    FIRST_LOAD: 'feynman_firstLoad',
    CACHED_LOAD: 'feynman_cachedLoad',
    LOAD_COUNT: 'feynman_loadCount'
};

const PerformanceMonitor = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [startTime] = useState(Date.now());
    const [performanceData, setPerformanceData] = useState({
        firstLoadTime: parseInt(localStorage.getItem(PERF_STORAGE_KEYS.FIRST_LOAD) || '0'),
        cachedLoadTime: parseInt(localStorage.getItem(PERF_STORAGE_KEYS.CACHED_LOAD) || '0'),
        loadCount: parseInt(localStorage.getItem(PERF_STORAGE_KEYS.LOAD_COUNT) || '0')
    });
    const [currentLoadTime, setCurrentLoadTime] = useState(0);

    const navigate = useNavigate();

    // 页面加载完成时记录时间
    useEffect(() => {
        const handleLoad = () => {
            const loadTime = Date.now() - startTime;
            setCurrentLoadTime(loadTime);
            
            const newLoadCount = performanceData.loadCount + 1;
            let newFirstLoadTime = performanceData.firstLoadTime;
            let newCachedLoadTime = performanceData.cachedLoadTime;
            
            if (newLoadCount === 1) {
                newFirstLoadTime = loadTime;
                localStorage.setItem(PERF_STORAGE_KEYS.FIRST_LOAD, loadTime.toString());
            } else {
                newCachedLoadTime = loadTime;
                localStorage.setItem(PERF_STORAGE_KEYS.CACHED_LOAD, loadTime.toString());
            }
            
            localStorage.setItem(PERF_STORAGE_KEYS.LOAD_COUNT, newLoadCount.toString());
            
            setPerformanceData({
                firstLoadTime: newFirstLoadTime,
                cachedLoadTime: newCachedLoadTime,
                loadCount: newLoadCount
            });
        };

        if (document.readyState === 'complete') {
            handleLoad();
        } else {
            window.addEventListener('load', handleLoad);
            return () => window.removeEventListener('load', handleLoad);
        }
    }, []);

    // 计算性能提升百分比
    const calculateImprovement = () => {
        if (performanceData.firstLoadTime && performanceData.cachedLoadTime) {
            const improvement = Math.floor((1 - performanceData.cachedLoadTime / performanceData.firstLoadTime) * 100);
            return Math.max(0, improvement);
        }
        return 0;
    };

    // 刷新测试
    const handleRefresh = () => {
        window.location.reload();
    };

    // 返回首页
    const handleGoHome = () => {
        navigate('/');
    };

    // 重置性能数据
    const resetPerformance = () => {
        localStorage.removeItem(PERF_STORAGE_KEYS.FIRST_LOAD);
        localStorage.removeItem(PERF_STORAGE_KEYS.CACHED_LOAD);
        localStorage.removeItem(PERF_STORAGE_KEYS.LOAD_COUNT);
        setPerformanceData({
            firstLoadTime: 0,
            cachedLoadTime: 0,
            loadCount: 0
        });
    };

    return (
        <>
            {/* 性能优化悬浮按钮 */}
            <div
                className="perf-float-btn"
                onClick={() => setIsModalOpen(true)}
            >
                📊
            </div>

            {/* 性能优化面板 */}
            {isModalOpen && (
                <div className="perf-modal-mask" onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}>
                    <div className="perf-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="perf-modal-header">
                            <span className="perf-modal-title">性能优化数据</span>
                            <span className="perf-modal-close" onClick={() => setIsModalOpen(false)}>×</span>
                        </div>
                        
                        <div className="perf-modal-body">
                            <div className="perf-item">
                                <span className="perf-label">加载耗时：</span>
                                <span className="perf-value time">{currentLoadTime}ms</span>
                            </div>
                            <div className="perf-item">
                                <span className="perf-label">优化前（无缓存）：</span>
                                <span className="perf-value before">{performanceData.firstLoadTime || 0}ms</span>
                            </div>
                            <div className="perf-item">
                                <span className="perf-label">优化后（有缓存）：</span>
                                <span className="perf-value after">{performanceData.cachedLoadTime || 0}ms</span>
                            </div>
                            <div className="perf-item improvement">
                                <span className="perf-label">性能提升：</span>
                                <span className="perf-value improvement-val">{calculateImprovement()}%</span>
                            </div>
                        </div>
                        
                        <div className="perf-modal-footer">
                            <button className="perf-action-btn" onClick={handleRefresh}>
                                <span className="btn-icon">↻</span>
                                <span className="btn-text">刷新测试</span>
                            </button>
                            <button className="perf-action-btn secondary" onClick={handleGoHome}>
                                <span className="btn-icon">←</span>
                                <span className="btn-text">返回首页</span>
                            </button>
                        </div>

                        <div style={{
                            padding: '0 20px 20px',
                            display: 'flex',
                            justifyContent: 'center'
                        }}>
                            <button
                                onClick={resetPerformance}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#999',
                                    cursor: 'pointer',
                                    fontSize: '12px'
                                }}
                            >
                                重置数据
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 样式 */}
            <style>{`
                /* 性能悬浮按钮 */
                .perf-float-btn {
                    position: fixed;
                    right: 20px;
                    bottom: 80px;
                    width: 60px;
                    height: 60px;
                    background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 4px 16px rgba(255, 152, 0, 0.4);
                    z-index: 9999;
                    font-size: 28px;
                    cursor: pointer;
                    transition: transform 0.2s;
                    user-select: none;
                }

                .perf-float-btn:hover {
                    transform: scale(1.1);
                }

                /* 性能面板弹窗 */
                .perf-modal-mask {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background-color: rgba(0, 0, 0, 0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10000;
                }

                .perf-modal-content {
                    width: 80%;
                    max-width: 400px;
                    background-color: white;
                    border-radius: 16px;
                    overflow: hidden;
                    animation: slideIn 0.3s ease;
                }

                @keyframes slideIn {
                    from {
                        transform: translateY(20px);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }

                .perf-modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px;
                    border-bottom: 1px solid #eee;
                }

                .perf-modal-title {
                    font-size: 18px;
                    font-weight: bold;
                    color: #333;
                }

                .perf-modal-close {
                    font-size: 28px;
                    color: #999;
                    width: 40px;
                    height: 40px;
                    text-align: center;
                    line-height: 40px;
                    cursor: pointer;
                }

                .perf-modal-body {
                    padding: 20px;
                }

                .perf-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px 0;
                    border-bottom: 1px solid #f5f5f5;
                }

                .perf-item:last-child {
                    border-bottom: none;
                }

                .perf-label {
                    font-size: 14px;
                    color: #666;
                }

                .perf-value {
                    font-size: 16px;
                    font-weight: bold;
                }

                .perf-value.time {
                    color: #07c160;
                }

                .perf-value.before {
                    color: #f44336;
                }

                .perf-value.after {
                    color: #07c160;
                }

                .perf-value.improvement-val {
                    color: #07c160;
                }

                .perf-modal-footer {
                    display: flex;
                    gap: 12px;
                    padding: 0 20px 20px;
                }

                .perf-action-btn {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background-color: #ff9800;
                    border: none;
                    border-radius: 8px;
                    padding: 14px;
                    font-size: 14px;
                    font-weight: bold;
                    color: white;
                    cursor: pointer;
                    transition: background-color 0.2s;
                }

                .perf-action-btn:hover {
                    background-color: #f57c00;
                }

                .perf-action-btn.secondary {
                    background-color: #999;
                }

                .perf-action-btn.secondary:hover {
                    background-color: #777;
                }

                .btn-icon {
                    font-size: 16px;
                    margin-right: 6px;
                }

                .btn-text {
                    font-size: 14px;
                    font-weight: bold;
                }
            `}</style>
        </>
    );
};

export default PerformanceMonitor;
