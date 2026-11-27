import { useCallback, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  History,
  LayoutDashboard,
  QrCode,
  Receipt,
  Ticket,
  UserCircle2,
  Users,
} from 'lucide-react'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { StateBanner } from '@/components/shared/StateBanner'
import { Button } from '@/components/ui/button'
import { useAppSession } from '@/context/AppSessionContext'
import { getRoleHomeRoute } from '@/lib/permissions'
import { cn } from '@/lib/utils'

const SIDEBAR_STORAGE_KEY = 'ticketwale.organizer.sidebarCollapsed'

function getInitialCollapsed(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY)
    if (saved !== null) return saved === 'true'
  } catch {
    // Ignore storage read failure
  }
  return window.innerWidth < 1180
}

export function DashboardShell() {
  const { currentUser, isOnline } = useAppSession()
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState<boolean>(getInitialCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [pwBannerDismissed, setPwBannerDismissed] = useState(false)

  useEffect(() => {
    const handleResize = () => {
      try {
        const hasSaved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY) !== null
        if (!hasSaved) {
          setCollapsed(window.innerWidth < 1180)
        }
      } catch {
        setCollapsed(window.innerWidth < 1180)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage write failure
      }
      return next
    })
  }, [])

  const closeMobile = useCallback(() => {
    setMobileOpen(false)
  }, [])

  if (!currentUser) return null

  const homeRoute = getRoleHomeRoute(currentUser.role)

  const mobileNavItems = (() => {
    switch (currentUser.role) {
      case 'ORGANIZER':
        return [
          { label: 'Dashboard', to: homeRoute, icon: LayoutDashboard },
          { label: 'Events', to: '/events', icon: CalendarDays },
          { label: 'Analytics', to: '/analytics', icon: BarChart3 },
          { label: 'Tickets', to: '/tickets', icon: Ticket },
          { label: 'Profile', to: '/profile', icon: UserCircle2 },
        ]
      case 'ADMIN':
        return [
          { label: 'Dashboard', to: homeRoute, icon: LayoutDashboard },
          { label: 'Events', to: '/events', icon: CalendarDays },
          { label: 'Orders', to: '/orders', icon: Receipt },
          { label: 'Sub Admins', to: '/team', icon: Users },
          { label: 'Profile', to: '/profile', icon: UserCircle2 },
        ]
      case 'SUB_ADMIN':
        return [
          { label: 'Dashboard', to: homeRoute, icon: LayoutDashboard },
          { label: 'Scanner', to: '/scanner', icon: QrCode },
          { label: 'Gate Staff', to: '/team', icon: Users },
          { label: 'History', to: '/scanner/history', icon: History },
          { label: 'Profile', to: '/profile', icon: UserCircle2 },
        ]
      case 'GATE_STAFF':
        return [
          { label: 'Dashboard', to: homeRoute, icon: LayoutDashboard },
          { label: 'Scanner', to: '/scanner', icon: QrCode },
          { label: 'History', to: '/scanner/history', icon: History },
          { label: 'Profile', to: '/profile', icon: UserCircle2 },
        ]
    }
  })()

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-tw-canvas text-tw-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-xl focus:bg-tw-charcoal focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <AppSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={closeMobile}
      />

      <div className="flex min-w-0 flex-1 flex-col h-dvh overflow-hidden">
        <AppHeader
          sidebarCollapsed={collapsed}
          onToggleDesktopSidebar={toggleCollapse}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 overflow-y-auto overflow-x-hidden p-5 sm:p-6 lg:p-8 pb-24 min-[900px]:pb-8 focus:outline-none"
        >
          <div className="w-full space-y-6">
            {!isOnline && (
              <StateBanner
                tone="offline"
                title="You are currently offline"
                description="Network connectivity is unavailable. Live server actions and mutations are disabled until your connection returns."
              />
            )}

            {currentUser.mustChangePassword && !pwBannerDismissed && (
              <StateBanner
                tone="warning"
                title="Temporary password active"
                description="Update your initial password in Settings to keep your account secure."
                onDismiss={() => setPwBannerDismissed(true)}
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate('/settings?action=change-password')}
                  >
                    Change password
                  </Button>
                }
              />
            )}

            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
              className="w-full"
            >
              <Outlet />
            </motion.div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (< 900px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex min-h-[72px] min-[900px]:hidden items-center justify-around border-t border-white/[0.08] bg-tw-charcoal px-2 pb-[env(safe-area-inset-bottom)] shadow-lg"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon
          const isActive =
            item.to === '/scanner'
              ? location.pathname === '/scanner' || location.pathname === '/scanner/manual'
              : location.pathname === item.to ||
                (item.to !== homeRoute && location.pathname.startsWith(`${item.to}/`))

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                'relative flex flex-1 flex-col items-center justify-center transition-all duration-150',
                isActive
                  ? '-mt-2 h-[52px] rounded-b-xl bg-tw-canvas pt-1 font-semibold text-tw-charcoal'
                  : 'h-[48px] font-medium text-[#D4DAD5] hover:text-white'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4',
                  isActive ? 'text-tw-olive-accent' : 'text-[#A5ADA6]'
                )}
              />
              <span className="mt-1 text-[10px] tracking-tight">{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
