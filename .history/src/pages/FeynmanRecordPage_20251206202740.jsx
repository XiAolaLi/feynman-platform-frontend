// src/pages/FeynmanRecordPage.jsx
import { useParams } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import apiClient from '../api/axios';
import RecordRTC from 'recordrtc';

function FeynmanRecordPage() {
    const { id } = useParams();
    const [kpTitle, setKpTitle] = useState('');
    const [kpContent, setKpContent] = useState('');
    const [transcribedText, setTranscribedText] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [debugInfo, setDebugInfo] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [audioUrl, setAudioUrl] = useState('');
    const [recordingTime, setRecordingTime] = useState(0);
    const [audioLevel, setAudioLevel] = useState(0);
    const [showHistory, setShowHistory] = useState(false);
    const [attempts, setAttempts] = useState([]);
    
    // AI反馈相关状态
    const [aiFeedback, setAiFeedback] = useState(null);
    const [isEvaluating, setIsEvaluating] = useState(false);
    
    const recorderRef = useRef(null);
    const streamRef = useRef(null);
    const analyserRef = useRef(null);
    const timerRef = useRef(null);
    const audioContextRef = useRef(null);

    useEffect(() => {
        const fetchKpData = async () => {
            try {
                const response = await apiClient.get(`/knowledge-points/${id}`);
                setKpTitle(response.data.title);
                setKpContent(response.data.content);
            } catch (error) {
                console.error('获取知识点数据失败:', error);
                setDebugInfo(`获取数据失败: ${error.message}`);
            }
        };
        fetchKpData();
    }, [id]);

    // 获取AI评价的函数
const getAiEvaluation = useCallback(async (transcribed) => {
    setIsEvaluating(true);
    setAiFeedback(null);
    try {
        console.log('开始获取AI评价...');
        
        // 首先获取知识点的原始内容
        const kpResponse = await apiClient.get(`/knowledge-points/${id}`);
        const originalContent = kpResponse.data.content;
        
        console.log('发送AI评价请求:', {
            originalContent: originalContent.substring(0, 100) + '...', // 只打印前100字符
            transcribedText: transcribed.substring(0, 100) + '...'
        });
        
        const feedbackResponse = await apiClient.post('/audio/evaluate', {
            originalContent: originalContent,  // 这里改为 originalContent
            transcribedText: transcribed
        });

        console.log('AI评价响应:', feedbackResponse.data);
        
        // 直接使用响应数据，不需要检查 success 字段
        setAiFeedback(feedbackResponse.data);

    } catch (error) {
        console.error('获取AI评价失败:', error);
        // 设置一个默认的错误反馈，避免页面空白
        setAiFeedback({
            polishedText: transcribed,
            evaluation: '抱歉，AI评价服务暂时不可用。',
            strengths: ['您的录音已成功转录'],
            weaknesses: ['无法获取详细评价'],
            score: 0
        });
    } finally {
        setIsEvaluating(false);
    }
}, [id]);

    // 初始化音频分析器
    const setupAudioAnalyser = (stream) => {
        try {
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            const analyser = audioContextRef.current.createAnalyser();
            const microphone = audioContextRef.current.createMediaStreamSource(stream);
            microphone.connect(analyser);
            
            analyser.fftSize = 256;
            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            
            analyserRef.current = analyser;
            
            // 实时更新音频电平
            const updateAudioLevel = () => {
                if (analyserRef.current && isRecording) {
                    analyserRef.current.getByteFrequencyData(dataArray);
                    let sum = 0;
                    for (let i = 0; i < bufferLength; i++) {
                        sum += dataArray[i];
                    }
                    const average = sum / bufferLength;
                    setAudioLevel(Math.min(average / 128, 1)); // 标准化到 0-1
                    requestAnimationFrame(updateAudioLevel);
                }
            };
            updateAudioLevel();
        } catch (error) {
            console.warn('音频分析器初始化失败:', error);
        }
    };

    const startRecording = async () => {
        try {
            setDebugInfo('请求麦克风权限...');
            setRecordingTime(0);
            setAudioLevel(0);
            setAiFeedback(null); // 开始新录音时清除之前的反馈
            setAudioUrl(''); // 清除之前的音频URL
            setTranscribedText(''); // 清除之前的转录文本
            
            // 清理之前的录音器实例
            if (recorderRef.current) {
                try {
                    recorderRef.current.destroy();
                } catch (e) {
                    // 忽略销毁错误
                }
                recorderRef.current = null;
            }
            
            // 清理之前的流
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
            
            // 获取音频流时增加更多选项以提高兼容性
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    channelCount: 1,
                    sampleRate: 16000,
                    sampleSize: 16,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } 
            });
            
            streamRef.current = stream;
            
            // 初始化音频分析器
            try {
                setupAudioAnalyser(stream);
            } catch (analyserError) {
                console.warn('音频分析器初始化失败，不影响录音:', analyserError);
            }
            
            // 使用 RecordRTC 录制，根据浏览器兼容性选择合适的格式
            let mimeType = 'audio/webm';
            if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
                mimeType = 'audio/webm;codecs=opus';
            } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
                mimeType = 'audio/mp4';
            } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
                mimeType = 'audio/ogg;codecs=opus';
            } else {
                // 默认回退到 wav 格式
                mimeType = 'audio/wav';
            }
            
            console.log('使用音频格式:', mimeType);
            
            const recorder = new RecordRTC(stream, {
                type: 'audio',
                mimeType: mimeType,
                recorderType: RecordRTC.StereoAudioRecorder,
                desiredSampRate: 16000,
                numberOfAudioChannels: 1,
                timeSlice: 1000,
                ondataavailable: (blob) => {
                    // 可选：处理分片数据
                    // console.log('录制数据块:', blob.size);
                },
                audioBitsPerSecond: 128000,
                disableLogs: process.env.NODE_ENV === 'production',
                // 增加回调函数处理状态
                onRecordingStopped: () => {
                    console.log('录音已停止回调');
                },
                onStateChanged: (state) => {
                    console.log('录音状态改变:', state);
                }
            });
            
            recorderRef.current = recorder;
            
            // 延迟启动确保一切就绪
            setTimeout(() => {
                recorder.startRecording();
                setIsRecording(true);
                setDebugInfo('🔴 录音中...');
                
                // 开始计时
                timerRef.current = setInterval(() => {
                    setRecordingTime(prev => {
                        // 如果超过300秒自动停止
                        if (prev >= 300) {
                            stopRecording();
                            return prev;
                        }
                        return prev + 1;
                    });
                }, 1000);
                
            }, 100);
            
        } catch (error) {
            console.error('开始录音失败:', error);
            setDebugInfo(`录音失败: ${error.message}`);
            
            // 提供更详细的错误信息
            if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
                alert('请允许使用麦克风权限以进行录音');
            } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
                alert('未找到可用的麦克风设备');
            } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
                alert('麦克风设备被占用，请检查其他应用是否正在使用麦克风');
            } else {
                alert(`录音失败: ${error.message}`);
            }
        }
    };

    const stopRecording = async () => {
        if (recorderRef.current && isRecording) {
            const recorder = recorderRef.current;
            
            // 添加状态检查和超时保护
            if (recorder.state === 'inactive') {
                console.log('录音器已停止，无需再次停止');
                setIsRecording(false);
                return;
            }
            
            setIsRecording(false);
            setDebugInfo('正在停止录音...');
            
            // 清理计时器和分析器
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
            if (audioContextRef.current) {
                audioContextRef.current.close();
                audioContextRef.current = null;
            }
            
            // 使用 Promise 包装 stopRecording，增加超时机制
            const stopPromise = new Promise((resolve, reject) => {
                const timeoutId = setTimeout(() => {
                    reject(new Error('停止录音超时'));
                }, 5000); // 5秒超时
                
                recorder.stopRecording(() => {
                    clearTimeout(timeoutId);
                    resolve();
                });
            });
            
            try {
                await stopPromise;
                setDebugInfo('正在处理录音数据...');
                
                const blob = recorder.getBlob();
                console.log('RecordRTC 录制完成:', {
                    size: blob.size,
                    type: blob.type,
                    duration: recordingTime
                });
                
                // 检查录音是否有效
                if (blob.size < 1000) {
                    console.warn('录音文件过小，可能录音失败');
                    setDebugInfo('录音文件过小，请重新录音');
                    // 清理流
                    if (streamRef.current) {
                        streamRef.current.getTracks().forEach(track => track.stop());
                    }
                    return;
                }
                
                // 创建播放URL
                const url = URL.createObjectURL(blob);
                setAudioUrl(url);
                
                // 上传音频
                await uploadAudio(blob);
                
            } catch (error) {
                console.error('停止录音失败:', error);
                setDebugInfo(`停止录音失败: ${error.message}`);
                
                // 强制停止录音器
                try {
                    recorder.stopRecording();
                } catch (e) {
                    console.log('强制停止录音器');
                }
                
                // 清理流
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(track => track.stop());
                }
            }
        }
    };

    const uploadAudio = async (audioBlob) => {
        setIsUploading(true);
        setTranscribedText('');
        setDebugInfo('正在上传音频...');
        
        try {
            console.log('上传音频详细信息:', {
                size: audioBlob.size,
                type: audioBlob.type,
                duration: recordingTime
            });

            // 根据实际类型确定文件扩展名
            let extension = 'webm';
            if (audioBlob.type.includes('wav')) {
                extension = 'wav';
            } else if (audioBlob.type.includes('mp4')) {
                extension = 'mp4';
            } else if (audioBlob.type.includes('ogg')) {
                extension = 'ogg';
            }

            const audioFile = new File([audioBlob], `recording-${id}.${extension}`, { 
                type: audioBlob.type
            });

            const formData = new FormData();
            formData.append('audio', audioFile);
            formData.append('knowledgePointId', id);
            formData.append('mimeType', audioBlob.type); // 传递原始MIME类型

            setDebugInfo(`上传中... (${(audioBlob.size/1024).toFixed(1)}KB)`);
            
            const response = await apiClient.post('/audio/transcribe', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 60000, // 增加超时时间
            });
            
            console.log('服务器响应:', response.data);
            
            if (response.data.success) {
                const result = response.data.result;
                if (result && result.trim().length > 0) {
                    setTranscribedText(result);
                    setDebugInfo('识别成功！');
                    // 触发AI评价
                    await getAiEvaluation(result);
                } else {
                    setTranscribedText('');
                    setDebugInfo('识别结果为空，请重试');
                }
            } else {
                throw new Error(response.data.msg || '识别失败');
            }
            
        } catch (error) {
            console.error('上传或转录失败:', error);
            setDebugInfo(`错误: ${error.message}`);
            setTranscribedText('');
        } finally {
            setIsUploading(false);
        }
    };

    const saveAttempt = async () => {
        if (!transcribedText.trim()) {
            alert('没有可保存的转录文本');
            return;
        }

        setIsSaving(true);
        try {
            const response = await apiClient.post('/feynman-attempts', {
                knowledgePointId: id,
                transcribedText: transcribedText,
                audioDuration: recordingTime
            });

            if (response.data.success) {
                alert('复述记录保存成功！');
                // 刷新历史记录
                fetchAttempts();
            } else {
                throw new Error(response.data.msg || '保存失败');
            }
        } catch (error) {
            console.error('保存复述记录失败:', error);
            alert(`保存失败: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const fetchAttempts = async () => {
        try {
            const response = await apiClient.get(`/feynman-attempts/knowledge-point/${id}`);
            if (response.data.success) {
                setAttempts(response.data.attempts);
            }
        } catch (error) {
            console.error('获取复述记录失败:', error);
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    // 渲染分数颜色
    const getScoreColor = (score) => {
        if (score >= 90) return '#28a745'; // 优秀 - 绿色
        if (score >= 80) return '#17a2b8'; // 良好 - 蓝色
        if (score >= 60) return '#ffc107'; // 及格 - 黄色
        return '#dc3545'; // 不及格 - 红色
    };

    // 在组件卸载时清理资源
    useEffect(() => {
        return () => {
            // 清理计时器
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
            
            // 清理音频上下文
            if (audioContextRef.current) {
                audioContextRef.current.close();
            }
            
            // 清理录音器
            if (recorderRef.current) {
                try {
                    recorderRef.current.destroy();
                } catch (e) {
                    // 忽略错误
                }
            }
            
            // 清理媒体流
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            
            // 清理音频URL
            if (audioUrl) {
                URL.revokeObjectURL(audioUrl);
            }
        };
    }, [audioUrl]);

    return (
        <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
            <h1>复述知识点: {kpTitle}</h1>
            
            {/* 知识点内容预览 */}
            <details style={{ marginBottom: '20px' }}>
                <summary>📚 查看知识点内容</summary>
                <div style={{ 
                    background: '#f8f9fa', 
                    padding: '15px', 
                    borderRadius: '8px',
                    marginTop: '10px',
                    maxHeight: '200px',
                    overflow: 'auto'
                }}>
                    {kpContent}
                </div>
            </details>
            
            {/* 录音控制区域 */}
            <div style={{ 
                marginBottom: '20px', 
                padding: '20px', 
                border: '2px solid #dee2e6',
                borderRadius: '10px',
                background: '#f8f9fa'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <p><strong>录音状态:</strong> 
                        <span style={{ 
                            color: isRecording ? 'red' : 'blue',
                            fontWeight: 'bold',
                            marginLeft: '10px'
                        }}>
                            {isRecording ? '🔴 录音中...' : '⏸️ 已停止'}
                        </span>
                    </p>
                    
                    {isRecording && (
                        <div style={{ 
                            fontSize: '1.5rem', 
                            fontWeight: 'bold',
                            color: '#dc3545'
                        }}>
                            ⏱️ {formatTime(recordingTime)}
                        </div>
                    )}
                </div>
                
                {/* 音频波形可视化 */}
                {isRecording && (
                    <div style={{ 
                        height: '40px', 
                        background: '#e9ecef',
                        borderRadius: '5px',
                        marginBottom: '15px',
                        overflow: 'hidden',
                        position: 'relative'
                    }}>
                        <div style={{
                            height: '100%',
                            width: `${audioLevel * 100}%`,
                            background: 'linear-gradient(90deg, #28a745, #ffc107)',
                            transition: 'width 0.1s ease',
                            borderRadius: '5px'
                        }} />
                        <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            color: '#495057',
                            fontWeight: 'bold'
                        }}>
                            音量: {Math.round(audioLevel * 100)}%
                        </div>
                    </div>
                )}
                
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button 
                        onClick={startRecording} 
                        disabled={isRecording || isUploading}
                        style={{
                            padding: '10px 20px',
                            fontSize: '1rem',
                            background: isRecording ? '#6c757d' : '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: isRecording || isUploading ? 'not-allowed' : 'pointer'
                        }}
                    >
                        🎤 {isRecording ? '录音中...' : '开始录音'}
                    </button>
                    <button 
                        onClick={stopRecording} 
                        disabled={!isRecording}
                        style={{
                            padding: '10px 20px',
                            fontSize: '1rem',
                            background: !isRecording ? '#6c757d' : '#dc3545',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: !isRecording ? 'not-allowed' : 'pointer'
                        }}
                    >
                        ⏹️ 停止录音
                    </button>
                </div>
            </div>

            {/* 录音回放 */}
            {audioUrl && (
                <div style={{ marginBottom: '20px' }}>
                    <p><strong>录音回放:</strong></p>
                    <audio src={audioUrl} controls style={{ width: '100%' }} />
                </div>
            )}

            {/* 转录结果区域 */}
            <div style={{ marginBottom: '20px' }}>
                <h2>📝 AI 转录结果:</h2>
                {isUploading && (
                    <div style={{ 
                        padding: '15px', 
                        background: '#fff3cd',
                        border: '1px solid #ffeaa7',
                        borderRadius: '5px',
                        marginBottom: '10px'
                    }}>
                        🔄 正在处理音频... ({recordingTime}秒录音)
                    </div>
                )}
                <div style={{ 
                    border: '2px solid #dee2e6', 
                    padding: '15px', 
                    minHeight: '120px',
                    background: '#f8f9fa',
                    borderRadius: '8px',
                    marginBottom: '10px'
                }}>
                    {transcribedText ? (
                        <>
                            <div style={{ 
                                background: 'white', 
                                padding: '15px', 
                                borderRadius: '5px',
                                border: '1px solid #dee2e6',
                                marginBottom: '10px'
                            }}>
                                {transcribedText}
                            </div>
                            <button
                                onClick={saveAttempt}
                                disabled={isSaving}
                                style={{
                                    padding: '8px 16px',
                                    background: '#007bff',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '5px',
                                    cursor: isSaving ? 'not-allowed' : 'pointer'
                                }}
                            >
                                {isSaving ? '保存中...' : '💾 保存复述记录'}
                            </button>
                        </>
                    ) : (
                        '转录结果将显示在这里'
                    )}
                </div>
            </div>

            {/* AI教练反馈区域 */}
            <div style={{ marginBottom: '20px' }}>
                <h2>🤖 AI 教练反馈</h2>
                
                {isEvaluating && (
                    <div style={{ 
                        padding: '20px', 
                        background: '#e7f3ff',
                        border: '2px solid #b8daff',
                        borderRadius: '8px',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '2rem', marginBottom: '10px' }}>🧠</div>
                        <h3>AI教练正在批阅您的答卷...</h3>
                        <p>请稍等，正在分析您的复述内容</p>
                    </div>
                )}
                
                {aiFeedback && (
                    <div style={{ 
                        border: '2px solid #dee2e6',
                        borderRadius: '10px',
                        overflow: 'hidden'
                    }}>
                        {/* 评分头部 */}
                        <div style={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            color: 'white',
                            padding: '20px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <div>
                                <h3 style={{ margin: 0, color: 'white' }}>AI评价报告</h3>
                                <p style={{ margin: '5px 0 0 0', opacity: 0.9 }}>基于您的复述内容分析</p>
                            </div>
                            <div style={{ 
                                textAlign: 'center',
                                background: 'rgba(255,255,255,0.2)',
                                padding: '15px',
                                borderRadius: '10px',
                                minWidth: '100px'
                            }}>
                                <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>综合得分</div>
                                <div style={{ 
                                    fontSize: '2.5rem', 
                                    fontWeight: 'bold',
                                    color: getScoreColor(aiFeedback.score)
                                }}>
                                    {aiFeedback.score}
                                </div>
                            </div>
                        </div>

                        {/* 反馈内容 */}
                        <div style={{ padding: '20px', background: 'white' }}>
                            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                                {/* 左侧：润色文本和综合评价 */}
                                <div style={{ flex: '2', minWidth: '300px' }}>
                                    <div style={{ marginBottom: '20px' }}>
                                        <h4 style={{ 
                                            color: '#495057', 
                                            borderBottom: '2px solid #007bff',
                                            paddingBottom: '5px'
                                        }}>
                                            ✨ AI润色后的文本
                                        </h4>
                                        <div style={{ 
                                            background: '#f8f9fa', 
                                            padding: '15px', 
                                            borderRadius: '5px',
                                            border: '1px solid #e9ecef',
                                            lineHeight: '1.6'
                                        }}>
                                            {aiFeedback.polishedText}
                                        </div>
                                    </div>

                                    <div style={{ marginBottom: '20px' }}>
                                        <h4 style={{ 
                                            color: '#495057',
                                            borderBottom: '2px solid #28a745',
                                            paddingBottom: '5px'
                                        }}>
                                            📋 综合评价
                                        </h4>
                                        <div style={{ 
                                            background: '#f8f9fa', 
                                            padding: '15px', 
                                            borderRadius: '5px',
                                            border: '1px solid #e9ecef',
                                            lineHeight: '1.6'
                                        }}>
                                            {aiFeedback.evaluation}
                                        </div>
                                    </div>
                                </div>

                                {/* 右侧：优点和改进 */}
                                <div style={{ flex: '1', minWidth: '250px' }}>
                                    <div style={{ marginBottom: '20px' }}>
                                        <h4 style={{ 
                                            color: '#28a745',
                                            borderBottom: '2px solid #28a745',
                                            paddingBottom: '5px'
                                        }}>
                                            👍 优点
                                        </h4>
                                        <ul style={{ 
                                            background: '#f8f9fa', 
                                            padding: '15px 15px 15px 30px', 
                                            borderRadius: '5px',
                                            border: '1px solid #e9ecef'
                                        }}>
                                            {aiFeedback.strengths.map((item, index) => (
                                                <li key={index} style={{ marginBottom: '8px', lineHeight: '1.4' }}>
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div>
                                        <h4 style={{ 
                                            color: '#dc3545',
                                            borderBottom: '2px solid #dc3545',
                                            paddingBottom: '5px'
                                        }}>
                                            👇 待改进
                                        </h4>
                                        <ul style={{ 
                                            background: '#f8f9fa', 
                                            padding: '15px 15px 15px 30px', 
                                            borderRadius: '5px',
                                            border: '1px solid #e9ecef'
                                        }}>
                                            {aiFeedback.weaknesses.map((item, index) => (
                                                <li key={index} style={{ marginBottom: '8px', lineHeight: '1.4' }}>
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* 历史记录 */}
            <div style={{ marginBottom: '20px' }}>
                <button
                    onClick={() => {
                        setShowHistory(!showHistory);
                        if (!showHistory) fetchAttempts();
                    }}
                    style={{
                        padding: '8px 16px',
                        background: '#6c757d',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        cursor: 'pointer'
                    }}
                >
                    {showHistory ? '隐藏' : '查看'}历史复述记录
                </button>
                
                {showHistory && (
                    <div style={{ 
                        marginTop: '10px',
                        border: '1px solid #dee2e6',
                        borderRadius: '5px',
                        padding: '15px',
                        background: 'white'
                    }}>
                        <h3>📖 复述历史</h3>
                        {attempts.length === 0 ? (
                            <p>暂无复述记录</p>
                        ) : (
                            attempts.map((attempt, index) => (
                                <div key={attempt._id} style={{
                                    border: '1px solid #e9ecef',
                                    padding: '10px',
                                    marginBottom: '10px',
                                    borderRadius: '5px',
                                    background: index === 0 ? '#f8f9fa' : 'white'
                                }}>
                                    <div style={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between',
                                        marginBottom: '5px'
                                    }}>
                                        <small>#{attempts.length - index}</small>
                                        <small>{new Date(attempt.createdAt).toLocaleString()}</small>
                                    </div>
                                    <div style={{ marginBottom: '5px' }}>
                                        <strong>复述内容:</strong> {attempt.transcribedText}
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#6c757d' }}>
                                        时长: {attempt.audioDuration}秒
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* 调试信息 */}
            <details style={{ marginTop: '20px' }}>
                <summary>🔧 调试信息</summary>
                <div style={{ 
                    background: '#f8f9fa', 
                    padding: '10px', 
                    borderRadius: '5px',
                    fontSize: '0.9rem'
                }}>
                    <p><strong>状态:</strong> {debugInfo}</p>
                    <p><strong>录音时长:</strong> {recordingTime}秒</p>
                    <p><strong>使用库:</strong> RecordRTC</p>
                    <p><strong>知识点ID:</strong> {id}</p>
                    
                    <button
                        onClick={async () => {
                            try {
                                const response = await apiClient.get('/audio/check-agent-config');
                                console.log('Agent配置检查结果:', response.data);
                                alert(`Agent配置: ${response.data.success ? '正常' : '异常'}\nURL: ${response.data.config.agentUrl}`);
                            } catch (error) {
                                console.error('配置检查失败:', error);
                                alert('Agent配置检查失败: ' + error.message);
                            }
                        }}
                        style={{
                            padding: '5px 10px',
                            background: '#17a2b8',
                            color: 'white',
                            border: 'none',
                            borderRadius: '3px',
                            cursor: 'pointer',
                            marginTop: '10px'
                        }}
                    >
                        检查Agent配置
                    </button>

                    <button
                        onClick={async () => {
                            try {
                                const response = await apiClient.get('/audio/test-agent');
                                console.log('Agent测试结果:', response.data);
                                alert(`Agent测试: ${response.data.success ? '成功' : '失败'}\n消息: ${response.data.message || response.data.error}`);
                            } catch (error) {
                                console.error('Agent测试失败:', error);
                                alert('Agent测试失败: ' + error.message);
                            }
                        }}
                        style={{
                            padding: '5px 10px',
                            background: '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '3px',
                            cursor: 'pointer',
                            marginTop: '5px',
                            marginLeft: '10px'
                        }}
                    >
                        测试Agent
                    </button>
                </div>
            </details>
        </div>
    );
}

export default FeynmanRecordPage;