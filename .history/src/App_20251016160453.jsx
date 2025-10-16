// src/App.jsx
import { Routes, Route } from 'react-router-dom'; // 添加
import Layout from './components/Layout'; // 引入Layout
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}> {/* Layout 作为父路由 */}
        <Route index element={<DashboardPage />} /> {/* 默认子路由 */}
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
      </Route>
    </Routes>
  );
}
export default App;