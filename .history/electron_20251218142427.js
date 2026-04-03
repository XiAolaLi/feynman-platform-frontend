// electron.js
        const { app, BrowserWindow } = require('electron');
        const path = require('path');

        function createWindow() {
          // 创建浏览器窗口
          const win = new BrowserWindow({
            width: 1200,
            height: 800,
            webPreferences: {
              nodeIntegration: false, // 推荐关闭，更安全
              contextIsolation: true, // 推荐开启
            },
          });

          // 加载React应用
          // 开发环境下，加载Vite启动的开发服务器
          // 生产环境下，加载打包后的index.html文件
          const startUrl = process.env.ELECTRON_START_URL || `file://${path.join(__dirname, './dist/index.html')}`;
          win.loadURL(startUrl);

          // （可选）打开开发者工具
          if (process.env.ELECTRON_START_URL) {
            win.webContents.openDevTools();
          }
        }

        app.whenReady().then(createWindow);

        app.on('window-all-closed', () => {
          if (process.platform !== 'darwin') {
            app.quit();
          }
        });

        app.on('activate', () => {
          if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
          }
        });