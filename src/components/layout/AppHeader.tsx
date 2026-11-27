import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  KeyRound,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppSession } from '@/context/AppSessionContext'
import { ROLE_LABELS, ROLE_TITLES } from '@/lib/permissions'
import { getInitials } from '@/lib/utils'

interface AppHeaderProps {
  sidebarCollapsed: boolean
  onToggleDesktopSidebar: () => void
  onOpenMobileSidebar: () => void
}

const ROUTE_TITLES: Record<string, string> = {
  '/organizer': 'Dashboard',
  '/admin': 'Dashboard',
  '/sub-admin': 'Dashboard',
  '/gate-staff': 'Dashboard',
  '/dashboard': 'Dashboard',
  '/events': 'Events',
  '/analytics': 'Analytics',
  '/tickets': 'Tickets',
  '/orders': 'Orders',
  '/team': 'Team',
  '/free-tickets': 'Free Ticket Allocation',
  '/scanner': 'Ticket Scanner',
  '/scanner/manual': 'Manual Verification',
  '/scanner/history': 'Scan History',
  '/scan-history': 'Scan History',
  '/organizations/create': 'Organization Setup',
  '/organization': 'Organization Setup',
  '/notifications': 'Notifications',
  '/profile': 'Profile',
  '/access-denied': 'Access Denied',
  '/settings': 'Settings',
}

export function AppHeader({
  sidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}: AppHeaderProps) {
  const { currentUser, organization, notifications, logout } = useAppSession()
  const location = useLocation()
  const navigate = useNavigate()

  if (!currentUser) return null

  const unreadCount = notifications.filter(
    (n) => !n.read && (!n.targetRoles || n.targetRoles.includes(currentUser.role))
  ).length

  const pageTitle =
    ROUTE_TITLES[location.pathname] ??
    (location.pathname.endsWith('/zones')
      ? 'Event Zones'
      : location.pathname.includes('/zones/')
        ? 'Zone Details'
        : location.pathname.startsWith('/tickets/')
          ? 'Ticket Details'
          : location.pathname.startsWith('/orders/')
            ? 'Order Details'
            : location.pathname.startsWith('/events/')
              ? 'Event Details'
              : 'Dashboard')
  const toggleLabel = sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
  const roleDisplayTitle = ROLE_TITLES[currentUser.role]
  const workspaceLabel =
    currentUser.role === 'ORGANIZER'
      ? organization?.name || 'Organizer Workspace'
      : `${ROLE_LABELS[currentUser.role]} Workspace`

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <TooltipProvider>
      <header className="flex h-[60px] w-full shrink-0 items-center justify-between border-b border-tw-border bg-white px-4 sm:px-6 lg:px-8">
        {/* Left: ONE consistent sidebar toggle + Breadcrumb + Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="inline-flex min-[900px]:hidden h-9 w-9 items-center justify-center rounded-lg border border-tw-border bg-white text-tw-ink hover:bg-tw-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <Tooltip delayDuration={100}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleDesktopSidebar}
                className="hidden min-[900px]:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-tw-border bg-white text-tw-ink-muted hover:border-tw-border-strong hover:bg-tw-canvas hover:text-tw-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
                aria-label={toggleLabel}
                aria-expanded={!sidebarCollapsed}
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{toggleLabel}</TooltipContent>
          </Tooltip>

          <div className="h-4 w-px bg-tw-border hidden sm:block" aria-hidden="true" />

          <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-sm">
            <span className="hidden sm:inline max-w-[160px] md:max-w-[240px] truncate text-xs font-medium text-tw-ink-muted">
              {workspaceLabel}
            </span>
            <ChevronRight className="hidden sm:inline h-3.5 w-3.5 shrink-0 text-tw-border-strong" />
            <h2 className="truncate text-sm font-semibold text-tw-ink">{pageTitle}</h2>
          </nav>
        </div>

        {/* Right: Notifications & Single Authenticated Account Identity & Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <Tooltip delayDuration={100}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => navigate('/notifications')}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-tw-border bg-white text-tw-ink-muted hover:border-tw-border-strong hover:bg-tw-canvas hover:text-tw-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="tw-tabular absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-tw-lime px-1 text-[10px] font-bold text-tw-ink">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Notifications ({unreadCount} unread)</TooltipContent>
          </Tooltip>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-2.5 rounded-xl border border-tw-border bg-white px-2.5 py-1.5 text-left hover:border-tw-border-strong hover:bg-tw-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-tw-lime-soft border border-tw-lime-border text-[11px] font-bold text-tw-lime-ink">
                  {getInitials(currentUser.name)}
                </div>
                <div className="hidden sm:flex flex-col leading-none">
                  <span className="text-xs font-semibold text-tw-ink">
                    {currentUser.name}
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-tw-ink-muted">
                    {roleDisplayTitle}
                  </span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-tw-ink-muted" />
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 w-56 rounded-xl border border-tw-border bg-white p-1.5 shadow-lg"
              >
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 border-b border-tw-border mb-1">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-tw-ink truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-tw-ink-muted truncate">
                      {roleDisplayTitle}
                    </p>
                  </div>
                  <Badge variant="lime">{ROLE_LABELS[currentUser.role]}</Badge>
                </div>

                <DropdownMenu.Item
                  onSelect={() => navigate('/settings?action=change-password')}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-tw-ink outline-none hover:bg-tw-canvas focus:bg-tw-canvas"
                >
                  <KeyRound className="h-3.5 w-3.5 text-tw-ink-muted" />
                  Change password
                </DropdownMenu.Item>

                <DropdownMenu.Separator className="my-1 h-px bg-tw-border" />

                <DropdownMenu.Item
                  onSelect={() => void handleLogout()}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-700 outline-none hover:bg-red-50 focus:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </header>
    </TooltipProvider>
  )
}
