import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  History,
  LayoutDashboard,
  QrCode,
  Receipt,
  Settings,
  Ticket,
  TicketCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react'
import { TicketwaleLogo, TicketwaleMark } from '@/components/TicketwaleBrand'
import { SIDEBAR_V3_TOKENS, TicketNavChipOverlay } from '@/components/layout/TicketNavChip'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, getRoleHomeRoute } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import type { AppModule } from '@/types/ticketwale'

interface AppSidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onCloseMobile: () => void
}

interface SidebarNavItem {
  label: string
  to: string
  module: AppModule
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
}

export function AppSidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const { currentUser, notifications } = useAppSession()
  const location = useLocation()

  const sidebarRef = useRef<HTMLElement>(null)
  const sidebarContentRef = useRef<HTMLDivElement>(null)
  const [activeY, setActiveY] = useState<number>(-100)
  const [sidebarWidth, setSidebarWidth] = useState<number>(
    collapsed ? SIDEBAR_V3_TOKENS.dimensions.railWidth : SIDEBAR_V3_TOKENS.dimensions.expandedWidth
  )
  const [contentHeight, setContentHeight] = useState<number>(0)
  const [isReady, setIsReady] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    onCloseMobile()
  }, [location.pathname, onCloseMobile])

  const homeRoute = currentUser ? getRoleHomeRoute(currentUser.role) : '/login'

  const allNavItems: SidebarNavItem[] = [
    { label: 'Dashboard', to: homeRoute, module: 'dashboard', icon: LayoutDashboard },
    { label: 'Events', to: '/events', module: 'events', icon: CalendarDays },
    { label: 'Analytics', to: '/analytics', module: 'analytics', icon: BarChart3 },
    { label: 'Tickets', to: '/tickets', module: 'tickets', icon: Ticket },
    { label: 'Orders', to: '/orders', module: 'orders', icon: Receipt },
    { label: 'Team', to: '/team', module: 'team', icon: Users },
    { label: 'Free Tickets', to: '/free-tickets', module: 'free_tickets', icon: TicketCheck },
    { label: 'Scanner', to: '/scanner', module: 'scanner', icon: QrCode },
    { label: 'Scan History', to: '/scanner/history', module: 'scan_history', icon: History },
  ]

  const allAccountItems: SidebarNavItem[] = [
    {
      label: 'Organization',
      to: '/organizations/create',
      module: 'organization_setup',
      icon: Building2,
    },
    { label: 'Notifications', to: '/notifications', module: 'notifications', icon: Bell },
    { label: 'Profile', to: '/profile', module: 'profile', icon: UserCircle2 },
    { label: 'Settings', to: '/settings', module: 'settings', icon: Settings },
  ]

  const unreadCount = currentUser
    ? notifications.filter(
        (n) => !n.read && (!n.targetRoles || n.targetRoles.includes(currentUser.role))
      ).length
    : 0

  const navItems = currentUser
    ? allNavItems.filter((item) => canAccessModule(currentUser.role, item.module))
    : []

  const accountItems = currentUser
    ? allAccountItems.filter((item) => canAccessModule(currentUser.role, item.module))
    : []

  const updateActivePosition = useCallback(() => {
    const container = sidebarContentRef.current
    if (!container) return

    setContentHeight(container.scrollHeight)

    const activeSlot = container.querySelector<HTMLElement>('[data-active-slot="true"]')
    if (activeSlot) {
      const containerRect = container.getBoundingClientRect()
      const slotRect = activeSlot.getBoundingClientRect()
      const nextY = slotRect.top - containerRect.top + container.scrollTop
      setActiveY(nextY)
    } else {
      setActiveY(-100)
    }
  }, [])

  useLayoutEffect(() => {
    updateActivePosition()
  }, [location.pathname, collapsed, currentUser?.role, updateActivePosition])

  useEffect(() => {
    if (activeY < 0 || isReady) return
    const raf = window.requestAnimationFrame(() => setIsReady(true))
    return () => window.cancelAnimationFrame(raf)
  }, [activeY, isReady])

  useEffect(() => {
    const timer = window.setTimeout(updateActivePosition, 30)
    return () => window.clearTimeout(timer)
  }, [location.pathname, collapsed, currentUser?.role, updateActivePosition])

  useEffect(() => {
    if (!sidebarRef.current) return
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSidebarWidth(entry.contentRect.width)
        updateActivePosition()
      }
    })
    ro.observe(sidebarRef.current)
    return () => ro.disconnect()
  }, [updateActivePosition])

  if (!currentUser) return null

  const isCollapsed = collapsed
  const currentW =
    sidebarWidth ||
    (isCollapsed ? SIDEBAR_V3_TOKENS.dimensions.railWidth : SIDEBAR_V3_TOKENS.dimensions.expandedWidth)

  const renderNavItem = (item: SidebarNavItem, isMobileDrawer: boolean) => {
    const Icon = item.icon
    const isRail = !isMobileDrawer && isCollapsed
    const isActive =
      location.pathname === item.to ||
      (item.to === '/scanner/history' && location.pathname === '/scan-history') ||
      (item.to === '/organizations/create' && location.pathname === '/organization') ||
      (item.to !== homeRoute &&
        location.pathname.startsWith(`${item.to}/`) &&
        !(item.to === '/scanner' && location.pathname.startsWith('/scanner/history')))

    const linkContent = (
      <div
        data-active-slot={isActive ? 'true' : 'false'}
        className="relative flex h-[48px] w-full items-center select-none"
      >
        <NavLink
          to={item.to}
          aria-current={isActive ? 'page' : undefined}
          className={cn(
            'group relative flex h-[48px] items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
            isRail && 'w-full justify-center',
            !isRail &&
              !isMobileDrawer &&
              (isActive
                ? 'w-full pl-[32px] pr-[34px] font-semibold text-[#141715]'
                : 'mx-3 w-[calc(100%-24px)] rounded-xl pl-[20px] pr-3 font-medium text-[#D4DAD5] hover:bg-white/[0.06] hover:text-white transition-colors duration-150'),
            isMobileDrawer &&
              (isActive
                ? 'mx-3 w-[calc(100%-24px)] pl-[20px] pr-4 font-semibold text-[#141715]'
                : 'mx-3 w-[calc(100%-24px)] rounded-xl pl-[20px] pr-3 font-medium text-[#D4DAD5] hover:bg-white/[0.06] hover:text-white transition-colors duration-150')
          )}
        >
          {isMobileDrawer && isActive && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-[2px] bottom-[2px] rounded-[16px] bg-[#F4F5F3]"
            />
          )}
          <Icon
            className={cn(
              'relative z-10 h-4 w-4 shrink-0 transition-colors duration-150',
              isActive ? 'text-[#A8C000]' : 'text-[#A5ADA6] group-hover:text-white'
            )}
          />
          {!isRail && (
            <span className="relative z-10 ml-[10px] flex flex-1 items-center justify-between gap-2 min-w-0">
              <span className="truncate text-[14px] leading-5">{item.label}</span>
              {item.to === '/notifications' && unreadCount > 0 && (
                <span className="tw-tabular shrink-0 rounded-full bg-tw-lime px-1.5 py-0.5 text-[10px] font-bold leading-none text-tw-charcoal">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </span>
          )}
        </NavLink>
      </div>
    )

    if (isRail) {
      return (
        <Tooltip key={item.to} delayDuration={60}>
          <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
          <TooltipContent
            side="right"
            className="border border-white/15 bg-[#141715] font-medium text-[#F4F5F3] shadow-lg"
          >
            {item.label}
          </TooltipContent>
        </Tooltip>
      )
    }

    return <React.Fragment key={item.to}>{linkContent}</React.Fragment>
  }

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const isRail = !isMobileDrawer && isCollapsed

    return (
      <div className="flex h-full flex-col justify-between bg-[#141715] text-[#D4DAD5] select-none">
        {/* Top: Compact Brand Header */}
        <div
          className={cn(
            'flex h-[60px] shrink-0 items-center border-b border-white/[0.08] transition-all duration-200 motion-reduce:transition-none',
            isRail ? 'justify-center px-2' : 'justify-between px-5'
          )}
        >
          <div className="flex items-center min-w-0">
            {isRail ? (
              <TicketwaleMark className="h-7.5 w-7.5 shrink-0 object-contain" />
            ) : (
              <TicketwaleLogo variant="light" className="items-start" />
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#A5ADA6] hover:bg-white/10 hover:text-white"
              aria-label="Close navigation drawer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Middle Navigation with SVG Ticket Chip Layer */}
        <div
          ref={!isMobileDrawer ? sidebarContentRef : undefined}
          className="relative flex-1 overflow-y-auto overflow-x-hidden pt-4 pb-4"
        >
          {!isMobileDrawer && (
            <TicketNavChipOverlay
              sidebarWidth={currentW}
              isCollapsed={isRail}
              activeY={activeY}
              contentHeight={contentHeight}
              animate={isReady && !prefersReducedMotion}
            />
          )}

          {/* Nav Items (Rendered cleanly on top of the active ticket chip) */}
          <div className="relative z-10 space-y-[20px]">
            {/* Workspace Group */}
            <div>
              {!isRail ? (
                <div className="px-[32px] pb-[12px] text-[10px] font-bold uppercase tracking-[0.08em] text-[#7D867F]">
                  Workspace
                </div>
              ) : (
                <div className="sr-only">Workspace</div>
              )}

              <nav className="flex flex-col" aria-label="Workspace navigation">
                {navItems.map((item) => renderNavItem(item, isMobileDrawer))}
              </nav>
            </div>

            {/* Account Group */}
            <div>
              {!isRail ? (
                <div className="px-[32px] pb-[12px] text-[10px] font-bold uppercase tracking-[0.08em] text-[#7D867F]">
                  Account
                </div>
              ) : (
                <div className="sr-only">Account</div>
              )}

              <nav className="flex flex-col" aria-label="Account navigation">
                {accountItems.map((item) => renderNavItem(item, isMobileDrawer))}
              </nav>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider>
      {/* Desktop & Tablet Sidebar (248px expanded / 76px compact rail) */}
      <aside
        ref={sidebarRef}
        className={cn(
          'hidden min-[900px]:flex h-dvh shrink-0 flex-col bg-[#141715] text-[#D4DAD5] select-none relative transition-[width] duration-[280ms] ease-in-out motion-reduce:transition-none',
          collapsed ? 'w-[76px]' : 'w-[248px]'
        )}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer (< 900px) */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
          onKeyDown={(e) => {
            if (e.key === 'Escape') onCloseMobile()
          }}
          className="fixed inset-0 z-50 flex min-[900px]:hidden"
        >
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-neutral-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-[248px] max-w-[85vw] bg-tw-charcoal shadow-xl">
            {renderSidebarBody(true)}
          </div>
        </div>
      )}
    </TooltipProvider>
  )
}
