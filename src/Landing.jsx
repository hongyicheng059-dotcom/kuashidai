import { useState } from 'react'
import { motion } from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1]
const APP_URL = `${import.meta.env.BASE_URL}app.html`

export default function Landing() {
  const [leaving, setLeaving] = useState(false)

  function enter() {
    if (leaving) return
    setLeaving(true)
    // 等退场动画走完再切到主界面，避免生硬跳转
    window.setTimeout(() => window.location.assign(APP_URL), 420)
  }

  return (
    <motion.main
      className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[#F5F5F7]"
      initial={false}
      animate={
        leaving
          ? { opacity: 0, scale: 1.02, filter: 'blur(8px)' }
          : { opacity: 1, scale: 1, filter: 'blur(0px)' }
      }
      transition={{ duration: 0.42, ease: EASE }}
    >
      <motion.div
        className="flex flex-col items-center"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: EASE }}
      >
        <motion.h1
          className="select-none text-[64px] leading-none font-black tracking-[0.12em] text-[#1D1D1F] sm:text-[76px]"
          style={{ marginRight: '-0.12em' }}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: EASE }}
        >
          跨时代
        </motion.h1>

        <motion.p
          className="mt-7 select-none text-[12.5px] font-normal tracking-[0.34em] text-[#6E6E73]"
          style={{ marginRight: '-0.34em' }}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
        >
          经验无界，认知同频
        </motion.p>
      </motion.div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center pb-[calc(env(safe-area-inset-bottom,0px)+48px)]">
        <motion.button
          type="button"
          onClick={enter}
          className="h-14 w-4/5 max-w-[420px] rounded-full bg-black text-[17px] font-medium tracking-[0.06em] text-white shadow-[0_10px_24px_rgba(0,0,0,0.10)] outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-black/25 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F5F7]"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
          whileTap={{ scale: 0.95 }}
        >
          进入
        </motion.button>
      </div>
    </motion.main>
  )
}
