import { useAnimation, motion } from 'framer-motion'

const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 }
const JELLY = { duration: 0.3, ease: 'easeInOut', times: [0, 0.35, 0.7, 1] }

const TABS = [
  {
    slug: 'guide',
    label: '引路人',
    icon: (
      <>
        <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H11v16H6.5A2.5 2.5 0 0 1 4 17.5z" />
        <path d="M20 6.5A2.5 2.5 0 0 0 17.5 4H13v16h4.5A2.5 2.5 0 0 0 20 17.5z" />
      </>
    ),
  },
  {
    slug: 'explore',
    label: '探索地图',
    icon: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M15.2 8.8l-1.7 4.4-4.7 2 1.7-4.4z" />
      </>
    ),
  },
  {
    slug: 'community',
    label: '平行时空',
    icon: (
      <>
        <rect x="3.5" y="4" width="7.5" height="10" rx="2" />
        <rect x="13" y="4" width="7.5" height="6.5" rx="2" />
        <rect x="13" y="12.5" width="7.5" height="7.5" rx="2" />
        <rect x="3.5" y="16" width="7.5" height="4" rx="1.6" />
      </>
    ),
  },
  {
    slug: 'me',
    label: '我',
    icon: (
      <>
        <circle cx="12" cy="8.2" r="3.7" />
        <path d="M4.8 20c.6-3.6 3.6-5.7 7.2-5.7s6.6 2.1 7.2 5.7" />
      </>
    ),
  },
]

function TabItem({ tab, active, onPress, onJelly }) {
  const bounce = useAnimation()

  function handleClick() {
    if (active) {
      // 点已选中的 Tab：图标与文字原地果冻回弹，底栏同时轻微起伏
      bounce.start({ scale: [1, 0.85, 1.15, 1], transition: JELLY })
      onJelly()
      return
    }
    onPress(tab.slug)
  }

  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={tab.label}
      onClick={handleClick}
      className="relative flex h-[52px] flex-1 flex-col items-center justify-center rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-black/10"
    >
      {active && (
        <motion.span
          layoutId="activeTab"
          className="absolute inset-0 rounded-[14px] bg-[#F2F2F7]"
          transition={SPRING}
        />
      )}

      <motion.div
        className="relative z-10 flex flex-col items-center justify-center gap-[3px]"
        animate={bounce}
      >
        <motion.svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-[22px] w-[22px] ${active ? 'text-black' : 'text-[#8E8E93]'}`}
          animate={{ scale: active ? 1.06 : 1 }}
          transition={SPRING}
          whileTap={{ scale: 0.9 }}
        >
          {tab.icon}
        </motion.svg>

        <span
          className={`text-[10px] tracking-[0.04em] ${
            active ? 'font-semibold text-black' : 'font-medium text-[#8E8E93]'
          }`}
        >
          {tab.label}
        </span>
      </motion.div>
    </button>
  )
}

export default function NavBar({ active, onSelect }) {
  const shell = useAnimation()

  function jelly() {
    // 全宽底栏做整体缩放会有边缘溢出，这里把幅度压到 1.5%
    shell.start({ scale: [1, 1.015, 1], transition: { duration: 0.3, ease: 'easeInOut' } })
  }

  return (
    <motion.nav
      role="tablist"
      aria-label="板块导航"
      animate={shell}
      style={{
        transformOrigin: '50% 100%',
        paddingBottom: 'calc(6px + env(safe-area-inset-bottom, 0px))',
      }}
      className="pointer-events-auto flex w-full max-w-[520px] items-stretch gap-1 border-t border-[#E5E5EA]/70 bg-white px-2 pt-1.5 sm:rounded-b-[32px]"
    >
      {TABS.map((tab) => (
        <TabItem
          key={tab.slug}
          tab={tab}
          active={tab.slug === active}
          onPress={onSelect}
          onJelly={jelly}
        />
      ))}
    </motion.nav>
  )
}
