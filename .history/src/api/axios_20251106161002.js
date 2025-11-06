import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'http://localhost:3000', // <- 后端运行地址（不要在这里再加 /api 如果后端路由包含 /api）
  withCredentials: true, // 如果后端要处理 cookie/session 可以开启
  headers: {
    'Content-Type': 'application/json',
  },
});

export default apiClient;