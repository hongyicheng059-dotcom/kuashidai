import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // GitHub Pages 项目站点部署在 /<repo>/ 子路径下，资源与跳转都要带这个前缀
  base: '/kuashidai/',
  plugins: [react(), tailwindcss()],
})
