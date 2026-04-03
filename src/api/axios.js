import axios from 'axios';

        const apiClient = axios.create({
            baseURL: 'https://feynman-platform-backend.onrender.com/api',
            timeout: 60000, // 延长超时时间到60秒（根据需要调整）
            headers: {
                'Content-Type': 'application/json',
            },
        });

        // 添加一个请求拦截器
        apiClient.interceptors.request.use(
            (config) => {
                const token = localStorage.getItem('token'); // 从localStorage获取token
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
            },
            (error) => {
                return Promise.reject(error);
            }
        );

        export default apiClient;