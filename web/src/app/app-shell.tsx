import {
  ChartColumn,
  HardDrive,
  Leaf,
  Refrigerator,
  Settings,
  ShoppingBasket,
  Sun,
} from 'lucide-react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { NavLink, Outlet, useLocation } from 'react-router'

const tabs = [
  { label: 'Today', to: '/today', Icon: Sun },
  { label: 'Pantry', to: '/pantry', Icon: Refrigerator },
  { label: 'List', to: '/list', Icon: ShoppingBasket },
  { label: 'Insights', to: '/insights', Icon: ChartColumn },
]

function getTitle(pathname: string) {
  if (pathname.startsWith('/pantry/')) return 'Pantry'
  if (pathname === '/settings') return 'Settings'
  return tabs.find((tab) => tab.to === pathname)?.label ?? 'Today'
}

function PrimaryNavigation({ placement }: { placement: 'rail' | 'bottom' }) {
  return (
    <nav
      aria-label="Primary navigation"
      className={`app-nav app-nav--${placement}`}
    >
      {tabs.map(({ label, to, Icon }) => (
        <NavLink
          key={to}
          aria-label={label}
          className={({ isActive }) =>
            `app-nav__link${isActive ? ' app-nav__link--active' : ''}`
          }
          end
          to={to}
        >
          <Icon aria-hidden="true" className="app-nav__icon" strokeWidth={1.8} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export function AppShell() {
  const location = useLocation()
  const title = getTitle(location.pathname)

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <aside aria-label="Shelfwise navigation" className="app-rail">
          <NavLink aria-label="Shelfwise home" className="app-brand" to="/today">
            <span aria-hidden="true" className="app-brand__mark">
              <Leaf size={20} strokeWidth={2} />
            </span>
            <span>Shelfwise</span>
          </NavLink>
          <PrimaryNavigation placement="rail" />
        </aside>

        <div className="app-workspace">
          <header className="app-header">
            <h1>{title}</h1>
            <div className="app-header__actions">
              <span
                aria-label="Saved on this device"
                className="sync-status"
                role="img"
              >
                <HardDrive aria-hidden="true" size={17} strokeWidth={1.8} />
                <span>Saved on this device</span>
              </span>
              <NavLink
                aria-label="Settings"
                className={({ isActive }) =>
                  `icon-button${isActive ? ' icon-button--active' : ''}`
                }
                title="Settings"
                to="/settings"
              >
                <Settings aria-hidden="true" size={20} strokeWidth={1.8} />
              </NavLink>
            </div>
          </header>

          <main aria-label={title} className="app-content">
            <div className="app-content__inner">
              <AnimatePresence initial={false} mode="wait">
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="route-frame"
                  exit={{ opacity: 0, y: -6 }}
                  initial={{ opacity: 0, y: 6 }}
                  key={location.pathname.split('/')[1]}
                  transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>

        <PrimaryNavigation placement="bottom" />
      </div>
    </MotionConfig>
  )
}
