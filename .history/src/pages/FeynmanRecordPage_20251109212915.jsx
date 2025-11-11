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

        const audioFile = new File([audioBlob], `feynman-record-${id}.wav`, { 
            type: 'audio/wav' 
        });

        const formData = new FormData();
        formData.append('audio', audioFile);
        formData.append('knowledgePointId', id);

        setDebugInfo('正在发送请求到后端 /api/audio/transcribe...');
        
        // 添加更详细的请求日志
        console.log('准备发送音频文件:', {
            size: audioFile.size,
            type: audioFile.type,
            name: audioFile.name
        });

        const apiResponse = await apiClient.post('/audio/transcribe', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            timeout: 30000, // 30秒超时
        });
        
        setDebugInfo('转录成功！');
        console.log('百度AI返回结果:', apiResponse.data);
        setTranscribedText(apiResponse.data.result || '转录成功但返回为空');
        
    } catch (error) {
        console.error('上传或转录失败详情:', error);
        let errorMsg = '转录失败，请重试。';
        
        if (error.code === 'ECONNABORTED') {
            errorMsg = '请求超时，请检查网络连接';
        } else if (error.response) {
            // 服务器返回了错误状态码
            errorMsg = `服务器错误: ${error.response.status} - ${error.response.data?.msg || error.response.data || '未知错误'}`;
            console.error('服务器响应数据:', error.response.data);
        } else if (error.request) {
            // 请求已发送但没有收到响应
            errorMsg = '无法连接到服务器，请检查：1. 后端服务是否运行 2. 网络连接 3. CORS配置';
            console.error('请求对象:', error.request);
        } else {
            // 其他错误
            errorMsg = `请求错误: ${error.message}`;
        }
        
        setDebugInfo(`错误: ${errorMsg}`);
        setTranscribedText(`转录失败: ${errorMsg}`);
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
        audio: true,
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