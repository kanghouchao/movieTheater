import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // 地球那一块（three.js + globe.gl）压缩后约 2.1MB，只在首页按需加载，属于预期内
    chunkSizeWarningLimit: 2500,
  },
});
