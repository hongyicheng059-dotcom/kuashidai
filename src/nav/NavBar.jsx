import { motion } from 'framer-motion'

const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 }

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

export default function NavBar({ active, onSelect }) {
  return (
    <nav
      role="tablist"
      aria-label="板块导航"
      className="pointer-events-auto flex w-[min(92vw,420px)] items-center gap-0.5 rounded-full border border-white/20 bg-white/70 p-1.5 shadow-[0_10px_36px_rgba(0,0,0,0.14)] backdrop-blur-xl [-webkit-backdrop-filter:blur(24px)]"
    >
      {TABS.map((tab) => {
        const on = tab.slug === active
        return (
          <button
            key={tab.slug}
            type="button"
            role="tab"
            aria-selected={on}
            aria-label={tab.label}
            onClick={() => onSelect(tab.slug)}
            className="relative flex min-h-[54px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/40"
          >
            {/* 高亮块：layoutId 让它在 Tab 之间穿梭，弹簧过渡 */}
            {on && (
              <motion.span
                layoutId="activeTab"
                className="absolute inset-0 rounded-full bg-black/[0.055]"
                transition={SPRING}
              />
            )}

            <motion.svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`relative z-10 h-[22px] w-[22px] ${on ? 'text-[#0A84FF]' : 'text-gray-500'}`}
              animate={{ scale: on ? 1.06 : 1 }}
              transition={SPRING}
              whileTap={{ scale: 0.9 }}
            >
              {tab.icon}
            </motion.svg>

            <span
              className={`relative z-10 text-[10px] tracking-[0.04em] ${
                on ? 'font-semibold text-[#0A6CFF]' : 'font-medium text-gray-500'
              }`}
            >
              {tab.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
