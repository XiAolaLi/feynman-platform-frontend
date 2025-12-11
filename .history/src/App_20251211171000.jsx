import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import SidebarLayout from './components/SidebarLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import KnowledgePointFormPage from './pages/KnowledgePointFormPage';
import FeynmanRecordPage from './pages/FeynmanRecordPage';
import QuizPage from './pages/QuizPage';
import ReviewListPage from './pages/ReviewListPage'; // 新增
import HomePage from './pages/HomePage'; // 需要创建这个页面
import AgentPage from './pages/AgentPage'; // 新增：导入AgentPage组件

function App() {
  return (
    <Routes>
      {/* 公共路由（无侧边栏） */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* 受保护的主应用路由（有侧边栏） */}
      <Route element={<ProtectedRoute />}>
        <Route element={<SidebarLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/knowledge-points" element={<DashboardPage />} /> {/* 原来的主页改为知识点列表 */}
          <Route path="/kp/new" element={<KnowledgePointFormPage />} />
          <Route path="/kp/edit/:id" element={<KnowledgePointFormPage />} />
          <Route path="/feynman/:id" element={<FeynmanRecordPage />} />
          <Route path="/quiz/:id" element={<QuizPage />} />
          <Route path="/review-list" element={<ReviewListPage />} /> {/* 新增复习列表路由 */}
          <Route path="/agent" element={<AgentPage />} /> {/* 使用导入的AgentPage */}
          <Route path="/graph" element={<GraphPage />} />
          {/* 可以根据需要添加更多路由 */}
        </Route>
      </Route>
    </Routes>
  );
}

export default App;