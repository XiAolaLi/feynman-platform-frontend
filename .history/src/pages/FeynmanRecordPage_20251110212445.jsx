// src/pages/FeynmanRecordPage.jsx
import { useParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import apiClient from '../api/axios';

function FeynmanRecordPage() {
    const { id } = useParams();
    const [kpTitle, setKpTitle] = useState('');
    const [transcribedText, setTranscribedText] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [debugInfo, setDebugInfo] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    
    const mediaRecorderRef = useRef(null);
    const streamRef = useRef(null);
    const audioChunksRef = useRef([]);

    useEffect(() => {
        const fetchKpTitle = async () => {
            try {
                const response = await apiClient.get(`/knowledge-points/${id}`);
                setKpTitle(response.data.title);
            } catch (error) {
                console.error('获取知识点标题失败:', error);
                setDebugInfo(`获取标题失败: ${error.message}`);
            }
        };
        fetchKpTitle();
    }, [id]);

    // 开始录音
    const startRecording = async () => {
        try {
            setDebugInfo('请求麦克风权限...');
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    channelCount: 1,
                    sampleRate: 16000,
                    echoCancellation: true,
                    noiseSuppression: true
                } 
            });
            
            streamRef.current = stream;
            audioChunksRef.current = [];
            
            // 创建MediaRecorder - 使用WAV格式
            const options = { mimeType: 'audio/webm;codecs=opus' };
            let mediaRecorder;
            
            // 尝试不同的格式
            if (MediaRecorder.isTypeSupported('audio/wav')) {
                options.mimeType = 'audio/wav';
            } else if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
                options.mimeType = 'audio/webm;codecs=opus';
            } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
                options.mimeType = 'audio/mp4';
            }
            
            console.log('使用的音频格式:', options.mimeType);
            setDebugInfo(`开始录音，格式: ${options.mimeType}`);
            
            mediaRecorder = new MediaRecorder(stream, options);
            mediaRecorderRef.current = mediaRecorder;
            
            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };
            
            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { 
                    type: options.mimeType 
                });
                setAudioBlob(audioBlob);
                setDebugInfo(`录音完成，大小: ${(audioBlob.size/1024).toFixed(1)}KB`);
                uploadAudio(audioBlob, options.mimeType);
            };
            
            mediaRecorder.start();
            setIsRecording(true);
            setDebugInfo('🔴 录音中...');
            
        } catch (error) {
            console.error('开始录音失败:', error);
            setDebugInfo(`录音失败: ${error.message}`);
        }
    };

    // 停止录音
    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            
            // 关闭音轨
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        }
    };

    const uploadAudio = async (blob, mimeType) => {
        setIsUploading(true);
        setTranscribedText('');
        setDebugInfo('正在上传音频...');
        
        try {
            console.log('上传音频信息:', {
                size: blob.size,
                type: blob.type,
                mimeType: mimeType
            });
            
            if (blob.size < 5000) {
                throw new Error(`音频文件太小 (${blob.size} bytes)，请录制更长的语音`);
            }

            // 确定文件扩展名
            let fileExtension = 'webm';
            if (mimeType.includes('wav')) fileExtension = 'wav';
            if (mimeType.includes('mp4')) fileExtension = 'mp4';
            
            const audioFile = new File([blob], `recording-${id}.${fileExtension}`, { 
                type: mimeType 
            });

            const formData = new FormData();
            formData.append('audio', audioFile);
            formData.append('knowledgePointId', id);
            formData.append('mimeType', mimeType);

            setDebugInfo(`上传中... (${(blob.size/1024).toFixed(1)}KB)`);
            
            const apiResponse = await apiClient.post('/audio/transcribe', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 30000,
            });
            
            console.log('服务器响应:', apiResponse.data);
            
            if (apiResponse.data.success) {
                const result = apiResponse.data.result;
                if (result && result.trim().length > 0) {
                    setTranscribedText(`✅ 转录成功！\n\n"${result}"`);
                    setDebugInfo('识别成功！');
                } else {
                    setTranscribedText('❌ 识别结果为空\n\n可能原因：\n• 环境有噪音\n• 说话声音太小\n• 距离麦克风太远\n• 录音内容不清晰');
                    setDebugInfo('识别结果为空');
                }
            } else {
                throw new Error(apiResponse.data.msg || '识别失败');
            }
            
        } catch (error) {
            console.error('上传失败:', error);
            
            let userMessage = '处理失败，请重试';
            
            if (error.response?.data) {
                const serverData = error.response.data;
                userMessage = serverData.msg || `服务器错误: ${error.response.status}`;
                
                if (serverData.errorCode === 3301) {
                    userMessage = '🔇 音频质量差\n\n解决方案：\n1. 在绝对安静的环境录音\n2. 嘴巴距离麦克风10厘米\n3. 用大声清晰的普通话说话\n4. 说完整的句子（5-10秒）';
                } else if (serverData.errorCode === 3302) {
                    userMessage = '⏱️ 录音太短\n\n请录制至少5秒钟的完整语音';
                }
            } else if (error.message.includes('太小')) {
                userMessage = error.message;
            }
            
            setDebugInfo(`错误: ${error.message}`);
            setTranscribedText(`❌ ${userMessage}`);
        } finally {
            setIsUploading(false);
        }
    };

    // 创建音频URL用于回放
    const audioUrl = audioBlob ? URL.createObjectURL(audioBlob) : null;

    return (
        <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
            <h1>复述知识点: {kpTitle}</h1>
            
            {/* 重要提示 */}
            <div style={{ 
                background: '#fff3cd', 
                padding: '15px', 
                borderRadius: '8px',
                marginBottom: '20px',
                border: '1px solid #ffeaa7'
            }}>
                <h3>🎯 成功录音的关键：</h3>
                <ul style={{ margin: '10px 0', paddingLeft: '20px' }}>
                    <li><strong>环境：</strong>绝对安静的房间（关闭所有声音）</li>
                    <li><strong>距离：</strong>嘴巴距离麦克风 <strong>10厘米</strong></li>
                    <li><strong>音量：</strong>用<strong>大声清晰</strong>的普通话</li>
                    <li><strong>内容：</strong>说完整的句子，如："今天天气很好我想出去散步运动"</li>
                    <li><strong>时长：</strong>持续说话 <strong>5-10秒</strong></li>
                </ul>
            </div>
            
            {/* 录音控制 */}
            <div style={{ marginBottom: '20px' }}>
                <p><strong>录音状态:</strong> 
                    <span style={{ 
                        color: isRecording ? 'red' : 'blue',
                        fontWeight: 'bold',
                        marginLeft: '10px'
                    }}>
                        {isRecording ? '🔴 录音中...' : '⏸️ 已停止'}
                    </span>
                </p>
                
                <button 
                    onClick={startRecording} 
                    disabled={isRecording || isUploading}
                    style={{ 
                        marginRight: '10px', 
                        padding: '12px 24px',
                        background: isRecording ? '#ccc' : '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        cursor: isRecording ? 'not-allowed' : 'pointer',
                        fontSize: '16px'
                    }}
                >
                    🎤 开始录音
                </button>
                <button 
                    onClick={stopRecording} 
                    disabled={!isRecording}
                    style={{ 
                        padding: '12px 24px',
                        background: !isRecording ? '#ccc' : '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        cursor: !isRecording ? 'not-allowed' : 'pointer',
                        fontSize: '16px'
                    }}
                >
                    ⏹️ 停止录音
                </button>
            </div>

            {/* 录音回放 */}
            {audioUrl && (
                <div style={{ marginBottom: '20px' }}>
                    <p><strong>录音回放:</strong></p>
                    <audio src={audioUrl} controls style={{ width: '100%' }} />
                </div>
            )}

            <hr style={{ margin: '20px 0' }} />

            {/* 转录结果 */}
            <h2>📝 AI 转录结果:</h2>
            {isUploading && (
                <div style={{ 
                    background: '#d1ecf1', 
                    padding: '10px', 
                    borderRadius: '5px',
                    marginBottom: '10px'
                }}>
                    <p>🔄 正在处理音频，请稍候...（通常需要5-15秒）</p>
                </div>
            )}
            
            <div style={{ 
                border: '2px solid #dee2e6', 
                padding: '15px', 
                minHeight: '120px',
                background: '#f8f9fa',
                borderRadius: '8px',
                fontSize: '16px',
                lineHeight: '1.5',
                whiteSpace: 'pre-wrap'
            }}>
                {transcribedText || (isUploading ? '处理中...' : '转录结果将显示在这里')}
            </div>

            {/* 调试信息 */}
            <details style={{ marginTop: '20px' }}>
                <summary style={{ cursor: 'pointer', color: '#666' }}>
                    🔧 调试信息 (点击展开)
                </summary>
                <div style={{ 
                    marginTop: '10px', 
                    padding: '10px', 
                    background: '#f8f9fa', 
                    border: '1px solid #dee2e6',
                    borderRadius: '5px',
                    fontSize: '12px',
                    fontFamily: 'monospace'
                }}>
                    <p><strong>状态:</strong> {debugInfo || '等待操作'}</p>
                    <p><strong>知识点ID:</strong> {id}</p>
                    <p><strong>录音状态:</strong> {isRecording ? '录音中' : '已停止'}</p>
                    <p><strong>上传状态:</strong> {isUploading ? '上传中' : '空闲'}</p>
                </div>
            </details>

            {/* 测试建议 */}
            <div style={{ 
                marginTop: '20px', 
                padding: '15px', 
                background: '#e7f3ff', 
                border: '1px solid #b3d9ff',
                borderRadius: '5px'
            }}>
                <h4>🧪 测试建议：</h4>
                <p>请按照以下句子大声朗读测试：</p>
                <ul>
                    <li><strong>"今天天气很好阳光明媚适合外出散步运动"</strong> (大声说5秒)</li>
                    <li><strong>"这是一个语音识别功能测试请确认是否可以正常工作"</strong> (大声说5秒)</li>
                </ul>
            </div>
        </div>
    );
}

export default FeynmanRecordPage;