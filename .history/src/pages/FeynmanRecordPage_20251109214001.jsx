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

   const uploadAudio = async (blobUrl) => {
    setIsUploading(true);
    setTranscribedText('');
    setDebugInfo('开始上传音频...');
    
    try {
        setDebugInfo('获取音频Blob数据...');
        const response = await fetch(blobUrl);
        const audioBlob = await response.blob();
        
        setDebugInfo(`音频大小: ${audioBlob.size} bytes, 类型: ${audioBlob.type}`);
        
        if (audioBlob.size === 0) {
            throw new Error('录音数据为空，请重新录音');
        }
        
        if (audioBlob.size < 1000) {
            setDebugInfo(`警告: 音频文件过小 (${audioBlob.size} bytes)，可能录音不成功`);
        }

        const audioFile = new File([audioBlob], `feynman-record-${id}.wav`, { 
            type: 'audio/wav' 
        });

        const formData = new FormData();
        formData.append('audio', audioFile);
        formData.append('knowledgePointId', id);

        setDebugInfo(`上传音频: ${(audioFile.size/1024).toFixed(2)} KB`);
        
        const apiResponse = await apiClient.post('/audio/transcribe', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            timeout: 30000,
        });
        
        console.log('完整API响应:', apiResponse);
        
        // 修复结果处理逻辑
        if (apiResponse.data) {
            // 检查是否有有效的结果
            if (apiResponse.data.result && Array.isArray(apiResponse.data.result)) {
                const transcription = apiResponse.data.result[0] ? apiResponse.data.result[0].trim() : '';
                
                if (transcription === '' || transcription.length < 2) {
                    setTranscribedText('❌ 录音内容过短或不清楚，请重新录制更长的语音\n\n建议：\n• 在安静环境下录音\n• 距离麦克风近一些\n• 说话声音大一些\n• 录音时间至少5秒');
                    setDebugInfo('识别结果为空或过短');
                } else {
                    setTranscribedText(`✅ 转录成功：\n\n"${transcription}"`);
                    setDebugInfo(`转录成功: ${transcription}`);
                }
            } else if (apiResponse.data.rawResult) {
                // 处理调试模式返回的原始结果
                const rawTranscription = apiResponse.data.rawResult.result && 
                                       apiResponse.data.rawResult.result[0] ? 
                                       apiResponse.data.rawResult.result[0].trim() : '';
                
                if (rawTranscription && rawTranscription.length > 1) {
                    setTranscribedText(`✅ 转录成功：\n\n"${rawTranscription}"`);
                    setDebugInfo(`转录成功(原始结果): ${rawTranscription}`);
                } else {
                    setTranscribedText('❌ 录音未能识别出有效内容\n\n可能原因：\n• 环境噪音太大\n• 说话声音太小\n• 麦克风距离太远\n• 录音时间太短');
                    setDebugInfo('原始识别结果为空');
                }
            } else {
                setTranscribedText('❌ 返回结果格式异常，请联系管理员');
                setDebugInfo('API返回格式异常');
            }
        } else {
            setTranscribedText('❌ 服务器返回空响应');
            setDebugInfo('服务器返回空响应');
        }
        
    } catch (error) {
        console.error('上传或转录失败详情:', error);
        let errorMsg = '转录失败，请重试。';
        
        if (error.response) {
            const serverError = error.response.data;
            errorMsg = `服务器错误: ${error.response.status}`;
            if (serverError.errorMsg) {
                errorMsg += ` - ${serverError.errorMsg}`;
            } else if (serverError.msg) {
                errorMsg += ` - ${serverError.msg}`;
            }
        } else if (error.request) {
            errorMsg = '无法连接到服务器，请检查后端服务是否运行';
        } else {
            errorMsg = `请求错误: ${error.message}`;
        }
        
        setDebugInfo(`错误: ${errorMsg}`);
        setTranscribedText(`❌ 转录失败: ${errorMsg}`);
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
        mimeType: 'audio/webm;codecs=opus', // 使用更兼容的格式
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