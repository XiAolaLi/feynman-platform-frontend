// src/pages/QuizPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';

function QuizPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [knowledgePoint, setKnowledgePoint] = useState(null);
  const [question, setQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');
   const [studentAnswer, setStudentAnswer] = useState(''); // 新增：简答答案
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchKp = async () => {
      try {
        const res = await apiClient.get(`/knowledge-points/${id}`);
        setKnowledgePoint(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchKp();
  }, [id]);

  const fetchQuestion = async (difficulty) => {
    if (!knowledgePoint) return;
    setIsLoading(true);
    setQuestion(null);
    setResult(null);
    setSelectedOption('');
    try {
      const res = await apiClient.post('/ai/generate-question', {
        knowledgePointContent: knowledgePoint.content,
        difficulty,
      });
      setQuestion(res.data);
    } catch (err) {
      console.error('获取题目失败', err);
    } finally {
      setIsLoading(false);
    }
  };

  const updateReviewStatus = async (needsReview) => {
    try {
      await apiClient.put(`/knowledge-points/${id}`, { reviewList: needsReview });
    } catch (err) {
      console.error('更新复习状态失败', err);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question) return;
    if (question.type === 'single-choice') {
      if (!selectedOption) {
        alert('请选择一个答案');
        return;
      }
      const isCorrect = selectedOption === question.answer;
      setResult({ isCorrect, explanation: question.explanation });
      if (!isCorrect) updateReviewStatus(true);
    } else {
      // 简答题：若后端提供 AI 评分接口，应调用后端 grade 接口；此处做简单处理
      alert('此题型需要后端 AI 评分，暂未实现');
    }
  };

  if (!knowledgePoint) return <p>加载知识点信息...</p>;

  return (
    <div>
      <h1>知识点测评: {knowledgePoint.title}</h1>

      <div style={{ marginBottom: 12 }}>
        <button onClick={() => fetchQuestion('基础')}>基础</button>
        <button onClick={() => fetchQuestion('中等')} style={{ marginLeft: 8 }}>中等</button>
        <button onClick={() => fetchQuestion('困难')} style={{ marginLeft: 8 }}>困难</button>
        <button onClick={() => navigate(-1)} style={{ marginLeft: 16 }}>返回</button>
      </div>

      {isLoading && <p>AI 正在出题...</p>}

      {question && !result && question.type === 'single-choice' && (
        <form onSubmit={handleSubmit}>
          <h3>{question.question}</h3>
          {Object.entries(question.options || {}).map(([key, val]) => (
            <div key={key}>
              <label>
                <input
                  type="radio"
                  name="option"
                  value={key}
                  checked={selectedOption === key}
                  onChange={(e) => setSelectedOption(e.target.value)}
                />
                {key}. {val}
              </label>
            </div>
          ))}
          <button type="submit" style={{ marginTop: 8 }}>提交答案</button>
        </form>
      )}

      {result && (
        <div style={{ marginTop: 12 }}>
          <h2>测评结果</h2>
          <p style={{ color: result.isCorrect ? 'green' : 'red' }}>
            {result.isCorrect ? '回答正确' : '回答错误'}
          </p>
          <p><strong>解释：</strong>{result.explanation}</p>
          <button onClick={() => fetchQuestion(question.difficulty)}>再来一题</button>
          <button onClick={() => navigate('/') } style={{ marginLeft: 8 }}>返回主页</button>
        </div>
      )}
    </div>
  );
}

export default QuizPage;