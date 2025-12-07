import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';

function QuizPage() {
    const { id } = useParams(); // 知识点ID
    const navigate = useNavigate();

    const [knowledgePoint, setKnowledgePoint] = useState(null);
    const [question, setQuestion] = useState(null);
    const [selectedOption, setSelectedOption] = useState('');
    const [shortAnswer, setShortAnswer] = useState(''); // 新增：简答题答案
    const [result, setResult] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [questionType, setQuestionType] = useState('single-choice'); // 新增：题目类型选择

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

    // 2. 获取题目
    const fetchQuestion = async (difficulty, type = questionType) => {
        if (!knowledgePoint) return;
        setIsLoading(true);
        setQuestion(null);
        setResult(null);
        setSelectedOption('');
        setShortAnswer('');
        
        try {
        console.log('请求参数:', { type, difficulty, contentLength: knowledgePoint.content.length });
        const response = await apiClient.post('/ai/generate-question', {
            knowledgePointContent: knowledgePoint.content,
            difficulty: difficulty,
            type: type
        });
        
        console.log('获取到的题目数据:', response.data);
        console.log('题目类型:', response.data.type);
        console.log('题目内容:', response.data.question);
        
        if (response.data.type === 'single-choice') {
            console.log('选项:', response.data.options);
            console.log('正确答案:', response.data.answer);
        } else {
            console.log('答案要点:', response.data.answer_key_points);
        }
        
        setQuestion(response.data);
        setQuestionType(response.data.type || type);
        
    } catch (error) {
        console.error('获取题目失败:', error);
        console.error('错误详情:', error.response?.data);
        
        // 创建更详细的模拟题目
        const mockQuestion = type === 'short-answer' ? {
            type: 'short-answer',
            difficulty: difficulty,
            question: `请简述关于"${knowledgePoint.title}"的主要内容`,
            answer_key_points: [
                '这是第一个要点',
                '这是第二个要点',
                '这是第三个要点'
            ]
        } : {
            type: 'single-choice',
            difficulty: difficulty,
            question: `以下关于"${knowledgePoint.title}"的描述，哪一项是正确的？`,
            options: { 
                A: '错误选项A', 
                B: '正确选项B', 
                C: '错误选项C', 
                D: '错误选项D' 
            },
            answer: 'B',
            explanation: '这是模拟题目的解释'
        };
        
        console.log('使用模拟题目:', mockQuestion);
        setQuestion(mockQuestion);
        setQuestionType(type);
    } finally {
        setIsLoading(false);
    }
};
    
    // 3. 提交答案（修改以支持两种题型）
    const handleSubmit = async (e) => {
        e.preventDefault();
        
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

            // 如果回答错误，自动将知识点加入复习列表
            if (!isCorrect) {
                updateReviewStatus(true);
            }
        } else if (question.type === 'short-answer') {
            if (!shortAnswer.trim()) {
                alert('请输入你的答案！');
                return;
            }
            
            setIsLoading(true);
            try {
                // 调用AI评分API
                const response = await apiClient.post('/ai/grade-answer', {
                    question: question.question,
                    answerKeyPoints: question.answer_key_points || [],
                    studentAnswer: shortAnswer
                });
                
                console.log('AI评分结果:', response.data);
                
                setResult({
                    isCorrect: response.data.isCorrect,
                    explanation: response.data.explanation || 'AI评分结果'
                });
                
                // 如果回答错误，自动将知识点加入复习列表
                if (!response.data.isCorrect) {
                    updateReviewStatus(true);
                }
            } catch (error) {
                console.error('AI评分失败:', error);
                // 降级处理：简单判断
                const isCorrect = shortAnswer.length > 20; // 简单逻辑
                setResult({
                    isCorrect: isCorrect,
                    explanation: 'AI评分服务暂时不可用，使用简单判断。'
                });
                
                if (!isCorrect) {
                    updateReviewStatus(true);
                }
            } finally {
                setIsLoading(false);
            }
        }
    };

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
            
            <div style={{ marginBottom: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px' }}>
                <p style={{ marginBottom: '10px', fontWeight: 'bold' }}>选择题目类型和难度:</p>
                
                <div style={{ marginBottom: '15px' }}>
                    <span style={{ marginRight: '15px' }}>题目类型:</span>
                    <button 
                        onClick={() => setQuestionType('single-choice')}
                        style={{
                            padding: '8px 15px',
                            marginRight: '10px',
                            background: questionType === 'single-choice' ? '#007bff' : '#6c757d',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        选择题
                    </button>
                    <button 
                        onClick={() => setQuestionType('short-answer')}
                        style={{
                            padding: '8px 15px',
                            background: questionType === 'short-answer' ? '#007bff' : '#6c757d',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        简答题
                    </button>
                </div>
                
                <div>
                    <span style={{ marginRight: '15px' }}>题目难度:</span>
                    <button 
                        onClick={() => fetchQuestion('基础', questionType)}
                        style={{
                            padding: '8px 15px',
                            marginRight: '10px',
                            background: '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        基础
                    </button>
                    <button 
                        onClick={() => fetchQuestion('中等', questionType)}
                        style={{
                            padding: '8px 15px',
                            marginRight: '10px',
                            background: '#ffc107',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        中等
                    </button>
                    <button 
                        onClick={() => fetchQuestion('困难', questionType)}
                        style={{
                            padding: '8px 15px',
                            background: '#dc3545',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        困难
                    </button>
                </div>
            </div>
            
            <hr />

            {isLoading && (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                    <p>AI正在出题中...</p>
                </div>
            )}

            {question && !result && (
                <form onSubmit={handleSubmit}>
                    <h3 style={{ marginBottom: '20px' }}>{question.question}</h3>
                    
                    {question.type === 'single-choice' ? (
                        <div style={{ marginBottom: '20px' }}>
                            {Object.entries(question.options).map(([key, value]) => (
                                <div key={key} style={{ marginBottom: '10px' }}>
                                    <input
                                        type="radio"
                                        id={key}
                                        name="option"
                                        value={key}
                                        checked={selectedOption === key}
                                        onChange={(e) => setSelectedOption(e.target.value)}
                                        style={{ marginRight: '10px' }}
                                    />
                                    <label htmlFor={key}>
                                        <strong>{key}.</strong> {value}
                                    </label>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ marginBottom: '20px' }}>
                            <textarea
                                value={shortAnswer}
                                onChange={(e) => setShortAnswer(e.target.value)}
                                placeholder="请输入你的答案..."
                                style={{
                                    width: '100%',
                                    height: '150px',
                                    padding: '10px',
                                    border: '1px solid #ced4da',
                                    borderRadius: '4px',
                                    fontSize: '16px',
                                    resize: 'vertical'
                                }}
                            />
                            <div style={{ marginTop: '10px', fontSize: '0.9rem', color: '#6c757d' }}>
                                提示：请用自己的话回答问题，AI会根据答案要点进行评分。
                            </div>
                        </div>
                    )}
                    
                    <button 
                        type="submit"
                        style={{
                            padding: '10px 25px',
                            background: '#007bff',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '16px'
                        }}
                    >
                        提交答案
                    </button>
                </form>
            )}

            {result && (
                <div style={{ 
                    padding: '20px', 
                    background: result.isCorrect ? '#d4edda' : '#f8d7da',
                    borderRadius: '8px',
                    marginTop: '20px'
                }}>
                    <h2>测评结果</h2>
                    <p style={{ 
                        color: result.isCorrect ? '#155724' : '#721c24', 
                        fontWeight: 'bold',
                        fontSize: '18px'
                    }}>
                        {result.isCorrect ? '✅ 回答正确！' : '❌ 回答错误！'}
                    </p>
                    
                    {question.type === 'single-choice' && (
                        <p><strong>正确答案是: {question.answer}</strong></p>
                    )}
                    
                    <div style={{ 
                        margin: '15px 0',
                        padding: '15px',
                        background: 'white',
                        borderRadius: '6px',
                        border: '1px solid #dee2e6'
                    }}>
                        <p><strong>解释:</strong> {result.explanation}</p>
                    </div>
                    
                    {!result.isCorrect && (
                        <p style={{color: '#856404', fontWeight: 'bold'}}>
                            ⚠️ 该知识点已加入你的复习列表。
                        </p>
                    )}
                    
                    <div style={{ marginTop: '20px' }}>
                        <button 
                            onClick={() => fetchQuestion(question.difficulty, question.type)}
                            style={{
                                padding: '10px 20px',
                                marginRight: '10px',
                                background: '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            再来一题（{question.difficulty}）
                        </button>
                        <button 
                            onClick={() => navigate('/')}
                            style={{
                                padding: '10px 20px',
                                background: '#6c757d',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            返回主页
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default QuizPage;