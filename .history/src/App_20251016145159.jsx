        import { Routes, Route } from 'react-router-dom';
        import LoginPage from './pages/LoginPage';
        import RegisterPage from './pages/RegisterPage';
        import DashboardPage from './pages/DashboardPage';

        function App() {
          return (
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/" element={<DashboardPage />} /> 
              {/* 根路径暂时指向Dashboard */}
            </Routes>
          );
        }
        export default App;