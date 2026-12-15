import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, motion } from 'framer-motion'
import NavBar from './NavBar.jsx'
import './nav.css'

const SLUGS = ['guide', 'explore', 'community', 'me']
const SUBVIEWS = ['detail', 'mine', 'myPosts', 'auth', 'profile']

function readActive() {
  for (const slug of SLUGS) {
    const el = document.getElementById('tab-' + slug)
    if (el && el.getAttribute('aria-selected') === 'true') return slug
  }
  return 'guide'
}

function readSubViewOpen() {
  // 主界面用 history.pushState 切换，不会触发 hashchange，所以直接看视图的激活状态
  return SUBVIEWS.some((id) => {
    const view = document.getElementById('view-' + id)
    return !!view && view.classList.contains('is-active')
  })
}

function isMobileInput() {
  // 触屏或窄屏才需要为软键盘让位，桌面端打字时不隐藏底栏
  return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 640
}

function App() {
  const [active, setActive] = useState(readActive)
  const [subOpen, setSubOpen] = useState(readSubViewOpen)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    // 原始 Tab 自己维护 aria-selected / 视图切换，这里只做同步
    const observer = new MutationObserver(() => setActive(readActive()))
    SLUGS.forEach((slug) => {
      const el = document.getElementById('tab-' + slug)
      if (el) observer.observe(el, { attributes: true, attributeFilter: ['aria-selected'] })
    })

    const subObserver = new MutationObserver(() => setSubOpen(readSubViewOpen()))
    SUBVIEWS.forEach((id) => {
      const view = document.getElementById('view-' + id)
      if (view) subObserver.observe(view, { attributes: true, attributeFilter: ['class'] })
    })

    return () => {
      observer.disconnect()
      subObserver.disconnect()
    }
  }, [])

  useEffect(() => {
    // 安卓/iOS 呼出键盘时视口收缩，固定定位的底栏会被顶到聊天记录中间，
    // 所以在移动端聚焦输入框期间直接收起底栏，收键盘失焦后恢复
    const input = document.getElementById('chatInput')
    if (!input) return
    const onFocus = () => {
      if (isMobileInput()) setEditing(true)
    }
    const onBlur = () => setEditing(false)
    input.addEventListener('focus', onFocus)
    input.addEventListener('blur', onBlur)

    // 兜底：部分安卓 WebView 的 pointer 媒体查询不可靠，
    // 用可视视口收缩幅度判断键盘是否弹出
    const vv = window.visualViewport
    const onViewportResize = () => {
      if (!vv) return
      if (document.activeElement !== input) return
      if (window.innerHeight - vv.height > 120) setEditing(true)
    }
    if (vv) vv.addEventListener('resize', onViewportResize)

    return () => {
      input.removeEventListener('focus', onFocus)
      input.removeEventListener('blur', onBlur)
      if (vv) vv.removeEventListener('resize', onViewportResize)
    }
  }, [])

  const select = useCallback((slug) => {
    // 点击转发给原界面的 Tab 按钮，保留它原有的路由、滚动与埋点逻辑
    const el = document.getElementById('tab-' + slug)
    if (el) el.click()
    setActive(slug)
  }, [])

  const visible = !subOpen && !editing

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[520px] sm:bottom-10"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <NavBar active={active} onSelect={select} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const host = document.createElement('div')
host.id = 'ks-float-nav'
document.body.appendChild(host)
createRoot(host).render(<App />)
