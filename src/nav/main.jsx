import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, motion } from 'framer-motion'
import NavBar from './NavBar.jsx'
import './nav.css'

const SLUGS = ['guide', 'explore', 'community', 'me']
const SUBVIEWS = ['detail', 'mine', 'auth', 'admin']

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

function App() {
  const [active, setActive] = useState(readActive)
  const [subOpen, setSubOpen] = useState(readSubViewOpen)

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

  const select = useCallback((slug) => {
    // 点击转发给原界面的 Tab 按钮，保留它原有的路由、滚动与埋点逻辑
    const el = document.getElementById('tab-' + slug)
    if (el) el.click()
    setActive(slug)
  }, [])

  const visible = !subOpen

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="pointer-events-none fixed inset-x-0 z-50 flex justify-center"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)' }}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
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
