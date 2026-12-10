import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 单独把悬浮导航打成 nav.js + nav.css，供 public/app.html 直接引用
export default defineConfig({
  plugins: [react(), tailwindcss()],
  publicDir: false,
  // 独立 IIFE 产物里没有 Node 环境，React 的 CJS 分支会读 process.env
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    global: 'globalThis',
  },
  build: {
    // 产物直接落到 public/：dev 能直接访问，正式构建时再被复制进 dist
    outDir: 'public',
    emptyOutDir: false,
    lib: {
      entry: 'src/nav/main.jsx',
      name: 'KsFloatNav',
      formats: ['iife'],
      fileName: () => 'nav.js',
      cssFileName: 'nav',
    },
  },
})
