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

  const uploadAudio = async (blobUrl, mimeType = 'audio/wav') => {
    setIsUploading(true);
    setTranscribedText('');
    setDebugInfo('开始上传音频...');
    
    try {
        setDebugInfo('获取音频数据...');
        const response = await fetch(blobUrl);
        const audioBlob = await response.blob();
        
        console.log('音频信息:', {
            size: audioBlob.size,
            type: audioBlob.type,
            mimeType: mimeType
        });
        
        setDebugInfo(`音频: ${(audioBlob.size/1024).toFixed(1)}KB, 格式: ${mimeType}`);
        
        // 音频质量检查
        if (audioBlob.size < 3000) { // 至少3KB
            throw new Error(`音频太短 (${audioBlob.size} bytes)，请录制至少3秒`);
        }

        // 根据实际格式设置文件扩展名
        let fileExtension = 'wav';
        if (mimeType.includes('webm')) fileExtension = 'webm';
        if (mimeType.includes('ogg')) fileExtension = 'ogg';
        
        const audioFile = new File([audioBlob], `recording-${id}.${fileExtension}`, { 
            type: mimeType
        });

        const formData = new FormData();
        formData.append('audio', audioFile);
        formData.append('knowledgePointId', id);
        formData.append('mimeType', mimeType); // 告诉后端音频格式

        setDebugInfo('正在发送到语音识别服务...');
        
        const apiResponse = await apiClient.post('/audio/transcribe', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            timeout: 20000,
        });
        
        console.log('API响应:', apiResponse.data);
        
        if (apiResponse.data.success) {
            const transcription = apiResponse.data.result;
            if (transcription && transcription.length > 1) {
                setTranscribedText(`✅ 转录成功：\n\n"${transcription}"`);
                setDebugInfo(`成功识别: ${transcription}`);
            } else {
                setTranscribedText('❌ 识别结果为空\n\n建议：\n• 在安静环境下录音\n• 靠近麦克风清晰说话\n• 录音时长3-10秒');
                setDebugInfo('识别结果为空');
            }
        } else {
            throw new Error(apiResponse.data.msg || '识别失败');
        }
        
    } catch (error) {
        console.error('转录失败:', error);
        
        let errorMsg = '转录失败，请重试';
        let debugMsg = error.message;
        
        if (error.response) {
            const serverError = error.response.data;
            errorMsg = serverError.msg || `服务器错误: ${error.response.status}`;
            debugMsg = `${errorMsg} (代码: ${serverError.errorCode})`;
            
            // 特定错误处理
            if (serverError.errorCode === 3301) {
                errorMsg = '音频质量不佳：请在安静环境下，靠近麦克风清晰录音';
            } else if (serverError.errorCode === 3302) {
                errorMsg = '录音太短：请录制至少3秒钟的语音';
            }
        } else if (error.message.includes('太短')) {
            errorMsg = error.message;
        }
        
        setDebugInfo(`错误: ${debugMsg}`);
        setTranscribedText(`❌ ${errorMsg}`);
    } finally {
        setIsUploading(false);
    }
};
    const { 
    status: recStatus, 
    startRecording: recStart, 
    stopRecording: recStop, 
    mediaBlobUrl: recUrl 
} = useReactMediaRecorder({ 
    audio: {
        channelCount: 1,
        sampleRate: 16000, // 与百度AI要求的采样率匹配
        sampleSize: 16,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
    },
    mediaRecorderOptions: {
        mimeType: 'audio/webm', 
        audioBitsPerSecond: 128000
    },
    onStop: (blobUrl) => {
        setDebugInfo('录音停止，开始上传...');
        uploadAudio(blobUrl);
    }
});

    return (
        <div style={{ padding: '20px' }}>
            <h1>复述知识点: {kpTitle}</h1>
            <p>录音状态: {recStatus}</p>
            
            <button 
                onClick={recStart} 
                disabled={recStatus === 'recording'}
                style={{ marginRight: '10px', padding: '10px 20px' }}
            >
                开始录音
            </button>
            <button 
                onClick={recStop} 
                disabled={recStatus !== 'recording'}
                style={{ padding: '10px 20px' }}
            >
                停止录音
            </button>

            {recUrl && (
                <div style={{ marginTop: '20px' }}>
                    <p>录音回放:</p>
                    <audio src={recUrl} controls style={{ width: '100%' }} />
                </div>
            )}

            <hr style={{ margin: '20px 0' }} />

            <h2>AI 转录结果:</h2>
            {isUploading && (
                <div style={{ color: 'blue', margin: '10px 0' }}>
                    <p>正在上传并转录，请稍候...</p>
                </div>
            )}
            
            <div style={{ 
                border: '1px solid #ccc', 
                padding: '1rem', 
                minHeight: '100px',
                backgroundColor: '#f9f9f9',
                borderRadius: '5px'
            }}>
                {transcribedText || (isUploading ? '处理中...' : '转录结果将显示在这里')}
            </div>

            {/* 调试信息 */}
            <div style={{ 
                marginTop: '20px', 
                padding: '10px', 
                backgroundColor: '#f0f0f0', 
                border: '1px solid #ddd',
                fontSize: '12px'
            }}>
                <h3>调试信息:</h3>
                <p>{debugInfo || '暂无调试信息'}</p>
                <p>知识点ID: {id}</p>
                <p>当前状态: {recStatus}</p>
            </div>
        </div>
    );
}

export default FeynmanRecordPage;