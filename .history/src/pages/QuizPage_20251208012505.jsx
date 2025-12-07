import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';

function QuizPage() {
    const { id } = useParams(); // 知识点ID
    const navigate = useNavigate();

    const [knowledgePoint, setKnowledgePoint] = useState(null);
    const [question, setQuestion] = useState(null);
    const [selectedOption, setSelectedOption] = useState('');
    const [shortAnswer, setShortAnswer] = useState('');
    const [result, setResult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    
    // 新增状态：用户选择的类型和难度
    const [selectedType, setSelectedType] = useState('single-choice');
    const [selectedDifficulty, setSelectedDifficulty] = useState('中等');
    const [hasGenerated, setHasGenerated] = useState(false); // 标记是否已生成题目
    const [isGenerating, setIsGenerating] = useState(false); // 新增：专门用于生成状态的标志

    // 1. 加载知识点内容
    useEffect(() => {
        const fetchKp = async () => {
            try {
                const response = await apiClient.get(`/knowledge-points/${id}`);
                setKnowledgePoint(response.data);
            } catch (error) {
                console.error(error);
            }
        };
        fetchKp();
    }, [id]);

    // 2. 获取题目函数 - 修复版本
    const fetchQuestion = async () => {
        console.log('=== 前端：调用生成题目API ===');
  console.log('使用类型:', selectedType);
  console.log('使用难度:', selectedDifficulty);
  console.log('调用的API端点:', '/ai/generate-question');
        // 防止重复点击
        if (isGenerating || isLoading) {
            console.log('正在生成中，请稍候...');
            return;
        }

        if (!knowledgePoint) {
            alert('请等待知识点加载完成');
            return;
        }
        
        console.log('开始生成题目...');
        setIsGenerating(true);
        setIsLoading(true);
        setQuestion(null);
        setResult(null);
        setSelectedOption('');
        setShortAnswer('');
        
        try {
            console.log('请求参数:', { 
                type: selectedType, 
                difficulty: selectedDifficulty, 
                contentLength: knowledgePoint.content?.length || 0
            });
            
            const response = await apiClient.post('/ai/generate-question', {
                knowledgePointContent: knowledgePoint.content,
                difficulty: selectedDifficulty,
                type: selectedType
            });
            
            console.log('API响应:', response.data);
            
            // 处理响应数据 - 简化版本
            let questionData = response.data.question || response.data;
            
            if (!questionData) {
                throw new Error('未获取到题目数据');
            }
            
            // 确保必要字段存在
            const processedQuestion = {
                type: questionData.type || selectedType,
                difficulty: questionData.difficulty || selectedDifficulty,
                question: questionData.question || `关于"${knowledgePoint.title}"的测试题`,
                options: questionData.options || {},
                answer: questionData.answer || 'B',
                explanation: questionData.explanation || '这是AI生成的题目解释',
                answer_key_points: questionData.answer_key_points || [],
                isMock: questionData.isMock || false
            };
            
            console.log('处理后的题目:', processedQuestion);
            
            setQuestion(processedQuestion);
            setHasGenerated(true);
            
        } catch (error) {
            console.error('获取题目失败:', error);
            
            // 创建更详细的错误信息
            let errorMessage = '生成题目失败';
            if (error.response) {
                console.error('响应状态:', error.response.status);
                console.error('响应数据:', error.response.data);
                errorMessage = `服务器错误: ${error.response.status}`;
            } else if (error.request) {
                console.error('请求失败:', error.request);
                errorMessage = '网络请求失败，请检查网络连接';
            } else {
                errorMessage = error.message;
            }
            
            // 创建降级题目
            const mockQuestion = {
                type: selectedType,
                difficulty: selectedDifficulty,
                question: `关于"${knowledgePoint.title}"的测试题`,
                options: selectedType === 'single-choice' ? { 
                    A: '错误选项A', 
                    B: '正确选项B', 
                    C: '错误选项C', 
                    D: '错误选项D' 
                } : {},
                answer: 'B',
                explanation: `生成题目时出错: ${errorMessage}`,
                answer_key_points: selectedType === 'short-answer' ? [
                    '这是模拟要点1',
                    '这是模拟要点2',
                    '这是模拟要点3'
                ] : [],
                isMock: true,
                error: errorMessage
            };
            
            console.log('使用降级题目:', mockQuestion);
            setQuestion(mockQuestion);
            setHasGenerated(true);
            
        } finally {
            setIsLoading(false);
            setIsGenerating(false);
        }
    };
    
    // 3. 提交答案函数
    const handleSubmit = async (e) => {
        console.log('=== 前端：提交答案 ===');
        console.log('题目类型:', question?.type);
        console.log('调用的API端点:', question?.type === 'short-answer' ? '/ai/grade-answer' : '本地判断');

        e.preventDefault();
        
        if (!question) {
            alert('请先生成题目！');
            return;
        }
        
        if (question.type === 'single-choice') {
            if (!selectedOption) {
                alert('请选择一个答案！');
                return;
            }
            
            const isCorrect = selectedOption === question.answer;
            setResult({
                isCorrect: isCorrect,
                explanation: question.explanation || '选择题答案判断'
            });

            if (!isCorrect) {
                updateReviewStatus(true);
            }
        }// 在提交答案的简答题部分，修改为：
} else if (question.type === 'short-answer') {
    if (!shortAnswer.trim()) {
        alert('请输入你的答案！');
        return;
    }
    
    setIsLoading(true);
    try {
        const response = await apiClient.post('/ai/grade-answer', {
            question: question.question,
            answerKeyPoints: question.answer_key_points || [],
            studentAnswer: shortAnswer
        });
        
        console.log('AI评分结果:', response.data);
        
        const isCorrect = response.data.isCorrect;  // 获取 isCorrect
        setResult({
            isCorrect: isCorrect,
            explanation: response.data.explanation || 'AI评分结果'
        });
        
        if (!isCorrect) {
            // 添加到复习列表
            try {
                await apiClient.post('/review-list', {
                    knowledgePointId: id,
                    title: knowledgePoint.title,
                    content: knowledgePoint.content,
                    difficulty: selectedDifficulty
                });
                console.log('已添加到复习列表');
            } catch (error) {
                console.error('添加到复习列表失败:', error);
            }
            updateReviewStatus(true);
        }
    } catch (error) {
        console.error('AI评分失败:', error);
        const isCorrect = shortAnswer.length > 20;
        setResult({
            isCorrect: isCorrect,
            explanation: 'AI评分服务暂时不可用，使用简单判断。'
        });
        
        if (!isCorrect) {
            // 添加到复习列表
            try {
                await apiClient.post('/review-list', {
                    knowledgePointId: id,
                    title: knowledgePoint.title,
                    content: knowledgePoint.content,
                    difficulty: selectedDifficulty
                });
                console.log('已添加到复习列表');
            } catch (error) {
                console.error('添加到复习列表失败:', error);
            }
            updateReviewStatus(true);
        }
    } finally {
        setIsLoading(false);
    }
}
  


    const updateReviewStatus = async (needsReview) => {
        try {
            await apiClient.put(`/knowledge-points/${id}`, { reviewList: needsReview });
            console.log('复习状态已更新:', needsReview);
        } catch (error) {
            console.error("更新复习状态失败", error);
        }
    };

    if (!knowledgePoint) return <p>加载知识点信息...</p>;

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <h1>知识点测评: {knowledgePoint.title}</h1>
            
            <div style={{ 
                marginBottom: '20px', 
                padding: '15px', 
                background: '#f8f9fa', 
                borderRadius: '8px',
                border: '1px solid #dee2e6'
            }}>
                <h3 style={{ marginBottom: '15px', color: '#333' }}>题目设置</h3>
                
                {/* 题目类型选择 */}
                <div style={{ marginBottom: '20px' }}>
                    <p style={{ marginBottom: '10px', fontWeight: 'bold' }}>选择题目类型:</p>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button 
                            onClick={() => setSelectedType('single-choice')}
                            style={{
                                padding: '10px 20px',
                                flex: 1,
                                background: selectedType === 'single-choice' ? '#007bff' : '#e9ecef',
                                color: selectedType === 'single-choice' ? 'white' : '#495057',
                                border: `2px solid ${selectedType === 'single-choice' ? '#007bff' : '#dee2e6'}`,
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: selectedType === 'single-choice' ? 'bold' : 'normal'
                            }}
                        >
                            选择题
                        </button>
                        <button 
                            onClick={() => setSelectedType('short-answer')}
                            style={{
                                padding: '10px 20px',
                                flex: 1,
                                background: selectedType === 'short-answer' ? '#007bff' : '#e9ecef',
                                color: selectedType === 'short-answer' ? 'white' : '#495057',
                                border: `2px solid ${selectedType === 'short-answer' ? '#007bff' : '#dee2e6'}`,
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: selectedType === 'short-answer' ? 'bold' : 'normal'
                            }}
                        >
                            简答题
                        </button>
                    </div>
                </div>
                
                {/* 题目难度选择 */}
                <div style={{ marginBottom: '20px' }}>
                    <p style={{ marginBottom: '10px', fontWeight: 'bold' }}>选择题目难度:</p>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button 
                            onClick={() => setSelectedDifficulty('基础')}
                            style={{
                                padding: '10px 20px',
                                flex: 1,
                                background: selectedDifficulty === '基础' ? '#28a745' : '#e9ecef',
                                color: selectedDifficulty === '基础' ? 'white' : '#495057',
                                border: `2px solid ${selectedDifficulty === '基础' ? '#28a745' : '#dee2e6'}`,
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: selectedDifficulty === '基础' ? 'bold' : 'normal'
                            }}
                        >
                            基础
                        </button>
                        <button 
                            onClick={() => setSelectedDifficulty('中等')}
                            style={{
                                padding: '10px 20px',
                                flex: 1,
                                background: selectedDifficulty === '中等' ? '#ffc107' : '#e9ecef',
                                color: selectedDifficulty === '中等' ? 'white' : '#495057',
                                border: `2px solid ${selectedDifficulty === '中等' ? '#ffc107' : '#dee2e6'}`,
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: selectedDifficulty === '中等' ? 'bold' : 'normal'
                            }}
                        >
                            中等
                        </button>
                        <button 
                            onClick={() => setSelectedDifficulty('困难')}
                            style={{
                                padding: '10px 20px',
                                flex: 1,
                                background: selectedDifficulty === '困难' ? '#dc3545' : '#e9ecef',
                                color: selectedDifficulty === '困难' ? 'white' : '#495057',
                                border: `2px solid ${selectedDifficulty === '困难' ? '#dc3545' : '#dee2e6'}`,
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: selectedDifficulty === '困难' ? 'bold' : 'normal'
                            }}
                        >
                            困难
                        </button>
                    </div>
                </div>
                
                {/* 生成题目按钮 */}
                <div style={{ textAlign: 'center' }}>
                    <button 
                        onClick={fetchQuestion}
                        disabled={isLoading}
                        style={{
                            padding: '12px 30px',
                            background: '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: isLoading ? 'not-allowed' : 'pointer',
                            fontSize: '16px',
                            fontWeight: 'bold',
                            minWidth: '200px',
                            opacity: isLoading ? 0.7 : 1
                        }}
                    >
                        {isLoading ? '正在生成题目...' : '生成题目'}
                    </button>
                    
                    {!hasGenerated && !isLoading && (
                        <p style={{ 
                            marginTop: '10px', 
                            color: '#6c757d', 
                            fontStyle: 'italic',
                            fontSize: '14px'
                        }}>
                            请先设置题目类型和难度，然后点击"生成题目"
                        </p>
                    )}
                </div>
            </div>
            
            <hr />

            {/* 题目显示区域 */}
            {isLoading && (
                <div style={{ 
                    textAlign: 'center', 
                    padding: '40px',
                    background: '#f8f9fa',
                    borderRadius: '8px',
                    marginTop: '20px'
                }}>
                    <div style={{ 
                        display: 'inline-block',
                        width: '40px',
                        height: '40px',
                        border: '4px solid #f3f3f3',
                        borderTop: '4px solid #007bff',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                        marginBottom: '20px'
                    }}></div>
                    <p style={{ fontSize: '18px', color: '#333', marginBottom: '10px' }}>
                        AI正在智能出题中...
                    </p>
                    <p style={{ color: '#6c757d' }}>
                        正在根据知识点内容生成{selectedDifficulty}难度的{selectedType === 'single-choice' ? '选择题' : '简答题'}
                    </p>
                    <style>{`
                        @keyframes spin {
                            0% { transform: rotate(0deg); }
                            100% { transform: rotate(360deg); }
                        }
                    `}</style>
                </div>
            )}

            {!isLoading && question && !result && (
                <div style={{ 
                    marginTop: '20px',
                    padding: '20px',
                    background: 'white',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }}>
                    <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between',
                        marginBottom: '20px',
                        paddingBottom: '15px',
                        borderBottom: '1px solid #eee'
                    }}>
                        <div>
                            <span style={{ 
                                display: 'inline-block',
                                padding: '4px 8px',
                                background: selectedDifficulty === '基础' ? '#d4edda' : 
                                         selectedDifficulty === '中等' ? '#fff3cd' : '#f8d7da',
                                color: selectedDifficulty === '基础' ? '#155724' : 
                                     selectedDifficulty === '中等' ? '#856404' : '#721c24',
                                borderRadius: '4px',
                                fontSize: '14px',
                                fontWeight: 'bold',
                                marginRight: '10px'
                            }}>
                                {selectedDifficulty}
                            </span>
                            <span style={{ 
                                display: 'inline-block',
                                padding: '4px 8px',
                                background: '#e9ecef',
                                color: '#495057',
                                borderRadius: '4px',
                                fontSize: '14px'
                            }}>
                                {question.type === 'single-choice' ? '选择题' : '简答题'}
                            </span>
                        </div>
                        
                        <button 
                            onClick={() => {
                                setQuestion(null);
                                setSelectedOption('');
                                setShortAnswer('');
                                setHasGenerated(false);
                            }}
                            style={{
                                padding: '6px 12px',
                                background: 'transparent',
                                color: '#6c757d',
                                border: '1px solid #6c757d',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '14px'
                            }}
                        >
                            重新设置
                        </button>
                    </div>
                    
                    <h3 style={{ 
                        marginBottom: '20px', 
                        color: '#333',
                        lineHeight: '1.5'
                    }}>
                        {question.question}
                    </h3>
                    
                    {question.type === 'single-choice' ? (
                        <div style={{ marginBottom: '20px' }}>
                            {question.options ? (
                                Object.entries(question.options).map(([key, value]) => (
                                    <div 
                                        key={key} 
                                        onClick={() => setSelectedOption(key)}
                                        style={{ 
                                            marginBottom: '10px', 
                                            padding: '15px',
                                            border: `2px solid ${selectedOption === key ? '#007bff' : '#eee'}`,
                                            borderRadius: '8px',
                                            background: selectedOption === key ? '#f0f8ff' : 'white',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease'
                                        }}
                                    >
                                        <input
                                            type="radio"
                                            id={key}
                                            name="option"
                                            value={key}
                                            checked={selectedOption === key}
                                            onChange={(e) => setSelectedOption(e.target.value)}
                                            style={{ 
                                                marginRight: '10px',
                                                transform: 'scale(1.2)'
                                            }}
                                        />
                                        <label htmlFor={key} style={{ cursor: 'pointer' }}>
                                            <strong style={{ 
                                                color: selectedOption === key ? '#007bff' : '#495057',
                                                marginRight: '8px'
                                            }}>{key}.</strong> 
                                            {value}
                                        </label>
                                    </div>
                                ))
                            ) : (
                                <p style={{ color: '#dc3545' }}>选项数据加载失败</p>
                            )}
                        </div>
                    ) : (
                        <div style={{ marginBottom: '20px' }}>
                            <textarea
                                value={shortAnswer}
                                onChange={(e) => setShortAnswer(e.target.value)}
                                placeholder="请在这里输入你的答案..."
                                style={{
                                    width: '100%',
                                    height: '150px',
                                    padding: '15px',
                                    border: '2px solid #007bff',
                                    borderRadius: '8px',
                                    fontSize: '16px',
                                    resize: 'vertical',
                                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                                    fontFamily: 'inherit',
                                    lineHeight: '1.5'
                                }}
                            />
                            <div style={{ 
                                marginTop: '15px', 
                                fontSize: '0.9rem', 
                                color: '#6c757d', 
                                background: '#f8f9fa', 
                                padding: '10px', 
                                borderRadius: '5px',
                                borderLeft: '4px solid #007bff'
                            }}>
                                <strong>📝 答题提示：</strong> 
                                请用自己的话回答问题，尽量涵盖所有要点，保持逻辑清晰。
                            </div>
                        </div>
                    )}
                    
                    <div style={{ textAlign: 'center', marginTop: '30px' }}>
                        <button 
                            onClick={handleSubmit}
                            style={{
                                padding: '12px 40px',
                                background: '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: 'bold',
                                minWidth: '200px',
                                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                            }}
                        >
                            提交答案
                        </button>
                    </div>
                    
                    {question.isMock && (
                        <div style={{ 
                            marginTop: '20px',
                            padding: '15px',
                            background: '#fff3cd',
                            borderLeft: '4px solid #ffc107',
                            borderRadius: '4px'
                        }}>
                            <p style={{ 
                                margin: 0, 
                                color: '#856404',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                <span style={{ fontSize: '18px' }}>⚠️</span>
                                <span>当前显示的是模拟题目，因为AI服务暂时不可用。</span>
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* 结果显示区域 */}
            {result && (
                <div style={{ 
                    padding: '20px', 
                    background: result.isCorrect ? '#d4edda' : '#f8d7da',
                    borderRadius: '8px',
                    marginTop: '20px',
                    animation: 'fadeIn 0.5s ease'
                }}>
                    <h2 style={{ 
                        color: result.isCorrect ? '#155724' : '#721c24',
                        marginBottom: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px'
                    }}>
                        {result.isCorrect ? (
                            <>
                                <span style={{ fontSize: '24px' }}>✅</span>
                                <span>回答正确！</span>
                            </>
                        ) : (
                            <>
                                <span style={{ fontSize: '24px' }}>❌</span>
                                <span>回答错误！</span>
                            </>
                        )}
                    </h2>
                    
                    {question && question.type === 'single-choice' && (
                        <div style={{ 
                            marginBottom: '20px',
                            padding: '15px',
                            background: 'white',
                            borderRadius: '6px',
                            border: '1px solid #dee2e6'
                        }}>
                            <p style={{ margin: 0 }}>
                                <strong>正确答案是：</strong>
                                <span style={{ 
                                    color: '#28a745',
                                    fontWeight: 'bold',
                                    marginLeft: '8px'
                                }}>{question.answer}</span>
                            </p>
                        </div>
                    )}
                    
                    <div style={{ 
                        marginBottom: '20px',
                        padding: '15px',
                        background: 'white',
                        borderRadius: '6px',
                        border: '1px solid #dee2e6'
                    }}>
                        <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>详细解析：</p>
                        <p style={{ margin: 0, lineHeight: '1.6' }}>{result.explanation}</p>
                    </div>
                    
                    {!result.isCorrect && (
                        <div style={{ 
                            marginBottom: '20px',
                            padding: '15px',
                            background: '#fff3cd',
                            borderRadius: '6px',
                            borderLeft: '4px solid #ffc107'
                        }}>
                            <p style={{ 
                                margin: 0, 
                                color: '#856404',
                                fontWeight: 'bold',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                <span>⚠️</span>
                                <span>该知识点已加入你的复习列表。</span>
                            </p>
                        </div>
                    )}
                    
                    <div style={{ 
                        display: 'flex', 
                        justifyContent: 'center',
                        gap: '15px',
                        marginTop: '20px'
                    }}>
                        <button 
                            onClick={() => {
                                setResult(null);
                                setSelectedOption('');
                                setShortAnswer('');
                                fetchQuestion();
                            }}
                            style={{
                                padding: '10px 25px',
                                background: '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: 'bold'
                            }}
                        >
                            再来一题
                        </button>
                        <button 
                            onClick={() => navigate('/knowledge-points')}
                            style={{
                                padding: '10px 25px',
                                background: '#6c757d',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: 'bold'
                            }}
                        >
                            返回列表
                        </button>
                    </div>
                    
                    <style>{`
                        @keyframes fadeIn {
                            from { opacity: 0; transform: translateY(10px); }
                            to { opacity: 1; transform: translateY(0); }
                        }
                    `}</style>
                </div>
            )}
        </div>
    );
}

export default QuizPage;