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
import ReviewListPage from './pages/ReviewListPage';
import HomePage from './pages/HomePage';
import AgentPage from './pages/AgentPage';
import GraphPage from './pages/GraphPage'; 
import ThreeJSPage from './pages/ThreeJSPage'; // 新增导入
import KnowledgeUniversePage from './pages/KnowledgeUniversePage';
import ProfilePage from './pages/ProfilePage';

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
          <Route path="/knowledge-points" element={<DashboardPage />} />
          <Route path="/kp/new" element={<KnowledgePointFormPage />} />
          <Route path="/kp/edit/:id" element={<KnowledgePointFormPage />} />
          <Route path="/feynman/:id" element={<FeynmanRecordPage />} />
          <Route path="/quiz/:id" element={<QuizPage />} />
          <Route path="/review-list" element={<ReviewListPage />} />
          <Route path="/agent" element={<AgentPage />} />
          <Route path="/graph" element={<GraphPage />} /> {/* 确保路由存在 */}
          <Route path="/3d-world" element={<ThreeJSPage />} />
          <Route path="/knowledge-universe" element={<KnowledgeUniversePage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;