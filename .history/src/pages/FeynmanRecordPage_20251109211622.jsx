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
            // 获取音频 blob
            const audioBlob = await fetch(blobUrl).then(r => r.blob());
            setDebugInfo(`音频大小: ${audioBlob.size} bytes`);
            
            const audioFile = new File([audioBlob], `feynman-record-${id}.wav`, { type: 'audio/wav' });

            const formData = new FormData();
            formData.append('audio', audioFile);
            formData.append('knowledgePointId', id);

            setDebugInfo('正在发送请求到后端...');
            
            const response = await apiClient.post('/audio/transcribe', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            
            setDebugInfo('转录成功！');
            setTranscribedText(response.data.result);
            
        } catch (error) {
            console.error('上传或转录失败', error);
            let errorMsg = '转录失败，请重试。';
            
            if (error.response) {
                errorMsg = `服务器错误: ${error.response.status} - ${error.response.data.msg || error.response.data}`;
            } else if (error.request) {
                errorMsg = '无法连接到服务器，请检查后端服务是否运行';
            } else {
                errorMsg = `请求错误: ${error.message}`;
            }
            
            setDebugInfo(errorMsg);
            setTranscribedText(errorMsg);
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