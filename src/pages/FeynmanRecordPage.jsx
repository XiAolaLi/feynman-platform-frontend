// src/pages/FeynmanRecordPage.jsx
import { useParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import apiClient from '../api/axios';
import RecordRTC from 'recordrtc';

function FeynmanRecordPage() {
    const { id } = useParams();
    const [kpTitle, setKpTitle] = useState('');
    const [transcribedText, setTranscribedText] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [debugInfo, setDebugInfo] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [audioUrl, setAudioUrl] = useState('');
    
    const recorderRef = useRef(null);
    const streamRef = useRef(null);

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

    const startRecording = async () => {
        try {
            setDebugInfo('请求麦克风权限...');
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    channelCount: 1,
                    sampleRate: 16000,
                    sampleSize: 16,
                    echoCancellation: true,
                    noiseSuppression: true
                } 
            });
            
            streamRef.current = stream;
            
            // 使用 RecordRTC 录制 WAV 格式
            const recorder = new RecordRTC(stream, {
                type: 'audio',
                mimeType: 'audio/wav',
                recorderType: RecordRTC.StereoAudioRecorder,
                desiredSampRate: 16000,
                numberOfAudioChannels: 1,
                timeSlice: 1000,
                ondataavailable: (blob) => {
                    console.log('录制数据块:', blob.size);
                }
            });
            
            recorderRef.current = recorder;
            
            recorder.startRecording();
            setIsRecording(true);
            setDebugInfo('🔴 录音中... (使用RecordRTC)');
            
        } catch (error) {
            console.error('开始录音失败:', error);
            setDebugInfo(`录音失败: ${error.message}`);
        }
    };

    const stopRecording = async () => {
        if (recorderRef.current && isRecording) {
            const recorder = recorderRef.current;
            
            recorder.stopRecording(async () => {
                setIsRecording(false);
                setDebugInfo('正在处理录音...');
                
                const blob = recorder.getBlob();
                console.log('RecordRTC 录制完成:', {
                    size: blob.size,
                    type: blob.type
                });
                
                // 创建播放URL
                const url = URL.createObjectURL(blob);
                setAudioUrl(url);
                
                // 上传音频
                await uploadAudio(blob);
                
                // 清理流
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(track => track.stop());
                }
            });
        }
    };

    const uploadAudio = async (audioBlob) => {
        setIsUploading(true);
        setTranscribedText('');
        setDebugInfo('正在上传音频...');
        
        try {
            console.log('上传音频详细信息:', {
                size: audioBlob.size,
                type: audioBlob.type
            });

            const audioFile = new File([audioBlob], `recording-${id}.wav`, { 
                type: 'audio/wav'
            });

            const formData = new FormData();
            formData.append('audio', audioFile);
            formData.append('knowledgePointId', id);
            formData.append('mimeType', 'audio/wav');

            setDebugInfo(`上传中... (${(audioBlob.size/1024).toFixed(1)}KB)`);
            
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
                    setTranscribedText('❌ 识别结果为空');
                    setDebugInfo('识别结果为空');
                }
            } else {
                throw new Error(response.data.msg || '识别失败');
            }
            
        } catch (error) {
            console.error('上传或转录失败:', error);
            setDebugInfo(`错误: ${error.message}`);
            setTranscribedText(`❌ ${error.response?.data?.msg || error.message}`);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
            <h1>复述知识点: {kpTitle}</h1>
            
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
                >
                    🎤 开始录音
                </button>
                <button 
                    onClick={stopRecording} 
                    disabled={!isRecording}
                >
                    ⏹️ 停止录音
                </button>
            </div>

            {audioUrl && (
                <div style={{ marginBottom: '20px' }}>
                    <p><strong>录音回放:</strong></p>
                    <audio src={audioUrl} controls style={{ width: '100%' }} />
                </div>
            )}

            <h2>📝 AI 转录结果:</h2>
            {isUploading && <p>🔄 正在处理音频...</p>}
            <div style={{ 
                border: '2px solid #dee2e6', 
                padding: '15px', 
                minHeight: '120px',
                background: '#f8f9fa',
                borderRadius: '8px'
            }}>
                {transcribedText || '转录结果将显示在这里'}
            </div>

            <details style={{ marginTop: '20px' }}>
                <summary>🔧 调试信息</summary>
                <div>
                    <p><strong>状态:</strong> {debugInfo}</p>
                    <p><strong>使用库:</strong> RecordRTC</p>
                </div>
            </details>
        </div>
    );
}

export default FeynmanRecordPage;