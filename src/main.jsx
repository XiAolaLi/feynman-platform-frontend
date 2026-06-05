import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './mobile.css';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import App from './App';
import PerformanceMonitor from './components/PerformanceMonitor';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <PerformanceMonitor />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);