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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question) return;

    if (question.type === 'single-choice') {
      if (!selectedOption) {
        alert('请选择一个答案');
        return;
      }
      const isCorrect = selectedOption === question.answer;
      setResult({ isCorrect, explanation: question.explanation || '' });
      if (!isCorrect) await updateReviewStatus(true);
      return;
    }

    // short-answer 路径：调用后端 grade-answer
    if (question.type === 'short-answer') {
      if (!studentAnswer || studentAnswer.trim() === '') {
        alert('请填写你的回答');
        return;
      }
      setIsLoading(true);
      try {
        const resp = await apiClient.post('/ai/grade-answer', {
          question: question.question,
          // 有的后端字段用 answer_key_points 或 answerKeyPoints，兼容两种写法
          answerKeyPoints: question.answer_key_points || question.answerKeyPoints || question.answer_key || [],
          studentAnswer,
        });
        // 期望 { isCorrect: boolean, explanation: string }
        setResult({ isCorrect: resp.data.isCorrect, explanation: resp.data.explanation || '' });
        if (!resp.data.isCorrect) await updateReviewStatus(true);
      } catch (err) {
        console.error('评分失败', err);
        alert('评分失败，请稍后重试');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    alert('未知题型');
  };

  if (!knowledgePoint) return <p>加载知识点信息...</p>;

  return (
    <div>
      <h1>知识点测评: {knowledgePoint?.title}</h1>

      <div style={{ marginBottom: 12 }}>
        <button onClick={() => fetchQuestion('基础')}>基础</button>
        <button onClick={() => fetchQuestion('中等')} style={{ marginLeft: 8 }}>中等</button>
        <button onClick={() => fetchQuestion('困难')} style={{ marginLeft: 8 }}>困难</button>
        <button onClick={() => navigate(-1)} style={{ marginLeft: 16 }}>返回</button>
      </div>

      {isLoading && <p>处理中...</p>}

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

      {question && !result && question.type === 'short-answer' && (
        <form onSubmit={handleSubmit}>
          <h3>{question.question}</h3>
          <textarea
            value={studentAnswer}
            onChange={(e) => setStudentAnswer(e.target.value)}
            rows={6}
            style={{ width: '100%' }}
          />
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