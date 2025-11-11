// src/pages/FeynmanRecordPage.jsx
import { useReactMediaRecorder } from 'react-media-recorder';
import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import apiClient from '../api/axios';

function FeynmanRecordPage() {
    const { id } = useParams();
    const [kpTitle, setKpTitle] = useState('');
    const [transcribedText, setTranscribedText] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [debugInfo, setDebugInfo] = useState('');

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

    // 修改：强制使用WAV格式配置
    const { 
        status, 
        startRecording, 
        stopRecording, 
        mediaBlobUrl, 
        clearBlobUrl 
    } = useReactMediaRecorder({ 
        audio: {
            channelCount: 1,      // 单声道
            sampleRate: 16000,    // 16kHz采样率
            sampleSize: 16,       // 16bit采样大小
            echoCancellation: true,
            noiseSuppression: true
        },
        onStop: (blobUrl, blob) => {
            console.log('录音完成，开始上传:', { 
                size: blob.size, 
                type: blob.type 
            });
            uploadAudio(blob);
        }
    });

    const uploadAudio = async (audioBlob) => {
        setIsUploading(true);
        setTranscribedText('');
        setDebugInfo('正在上传音频...');
        
        try {
            console.log('上传音频详细信息:', {
                size: audioBlob.size,
                type: audioBlob.type,
                sampleRate: '16000',
                channels: '1'
            });

            if (audioBlob.size < 10000) {
                throw new Error(`音频文件太小 (${audioBlob.size} bytes)，请录制更长的语音`);
            }

            // 修改：强制使用WAV格式
            const audioFile = new File([audioBlob], `recording-${id}.wav`, { 
                type: 'audio/wav'  // 强制WAV格式
            });

            const formData = new FormData();
            formData.append('audio', audioFile);
            formData.append('knowledgePointId', id);
            formData.append('mimeType', 'audio/wav');

            setDebugInfo(`上传中... (${(audioBlob.size/1024).toFixed(1)}KB, WAV格式)`);
            
            const response = await apiClient.post('/audio/transcribe', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 30000,
            });
            
            console.log('服务器响应:', response.data);
            
            if (response.data.success) {
                const result = response.data.result;
                if (result && result.trim().length > 0) {
                    setTranscribedText(`✅ 转录成功！\n\n"${result}"`);
                    setDebugInfo('识别成功！');
                } else {
                    setTranscribedText('❌ 识别结果为空\n\n技术原因：音频格式兼容性问题\n建议：请确保在绝对安静环境下录音');
                    setDebugInfo('识别结果为空');
                }
            } else {
                throw new Error(response.data.msg || '识别失败');
            }
            
        } catch (error) {
            console.error('上传或转录失败:', error);
            
            let userMessage = '处理失败，请重试';
            
            if (error.response?.data) {
                const serverData = error.response.data;
                userMessage = serverData.msg || `服务器错误: ${error.response.status}`;
                
                if (serverData.errorCode === 3301) {
                    userMessage = '🔇 音频格式兼容性问题\n\n解决方案：\n1. 尝试使用Chrome浏览器\n2. 确保录音环境绝对安静\n3. 录制5-10秒完整句子\n4. 如果仍失败，可能是浏览器兼容性问题';
                } else if (serverData.errorCode === 3302) {
                    userMessage = '⏱️ 录音太短\n\n请录制至少5秒钟的完整语音';
                }
            }
            
            setDebugInfo(`错误: ${error.message}`);
            setTranscribedText(`❌ ${userMessage}`);
        } finally {
            setIsUploading(false);
        }
    };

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
                    <li><strong>格式：</strong>WAV (16kHz, 单声道)</li>
                    <li><strong>状态：</strong>{status}</li>
                </ul>
            </div>
            
            {/* 录音控制 */}
            <div style={{ marginBottom: '20px' }}>
                <p><strong>录音状态:</strong> 
                    <span style={{ 
                        color: status === 'recording' ? 'red' : 'blue',
                        fontWeight: 'bold',
                        marginLeft: '10px'
                    }}>
                        {status === 'recording' ? '🔴 录音中...' : 
                         status === 'stopped' ? '⏹️ 已停止' : 
                         status === 'idle' ? '⏸️ 待开始' : status}
                    </span>
                </p>
                
                <button 
                    onClick={startRecording} 
                    disabled={status === 'recording' || isUploading}
                    style={{ 
                        marginRight: '10px', 
                        padding: '12px 24px',
                        background: (status === 'recording' || isUploading) ? '#ccc' : '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        cursor: (status === 'recording' || isUploading) ? 'not-allowed' : 'pointer',
                        fontSize: '16px'
                    }}
                >
                    🎤 开始录音
                </button>
                <button 
                    onClick={stopRecording} 
                    disabled={status !== 'recording'}
                    style={{ 
                        padding: '12px 24px',
                        background: status !== 'recording' ? '#ccc' : '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        cursor: status !== 'recording' ? 'not-allowed' : 'pointer',
                        fontSize: '16px'
                    }}
                >
                    ⏹️ 停止录音
                </button>

                {mediaBlobUrl && (
                    <button 
                        onClick={clearBlobUrl}
                        style={{ 
                            marginLeft: '10px',
                            padding: '12px 24px',
                            background: '#6c757d',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontSize: '16px'
                        }}
                    >
                        🗑️ 清除录音
                    </button>
                )}
            </div>

            {/* 录音回放 */}
            {mediaBlobUrl && (
                <div style={{ marginBottom: '20px' }}>
                    <p><strong>录音回放:</strong></p>
                    <audio src={mediaBlobUrl} controls style={{ width: '100%' }} />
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
                    <p>🔄 正在上传并转录，请稍候...（通常需要5-15秒）</p>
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
                    <p><strong>录音状态:</strong> {status}</p>
                    <p><strong>上传状态:</strong> {isUploading ? '上传中' : '空闲'}</p>
                    <p><strong>音频格式:</strong> WAV (16kHz, 单声道)</p>
                    <p><strong>使用库:</strong> react-media-recorder</p>
                </div>
            </details>

            {/* 浏览器兼容性提示 */}
            <div style={{ 
                marginTop: '20px', 
                padding: '15px', 
                background: '#e7f3ff', 
                border: '1px solid #b3d9ff',
                borderRadius: '5px'
            }}>
                <h4>🌐 重要提示：</h4>
                <p>如果持续失败，请：</p>
                <ul>
                    <li><strong>使用 Google Chrome 浏览器</strong>（兼容性最好）</li>
                    <li>确保浏览器是最新版本</li>
                    <li>检查麦克风权限是否已授权</li>
                    <li>尝试使用手机版Chrome浏览器</li>
                </ul>
            </div>
        </div>
    );
}

export default FeynmanRecordPage;