import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCheck,
  CreditCard,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Ticket,
  Users,
} from 'lucide-react'
import { ServiceUnavailableState } from '@/components/shared/ServiceUnavailableState'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAppSession } from '@/context/AppSessionContext'
import type { NotificationCategory } from '@/types/ticketwale'

const CATEGORY_ICONS: Record<NotificationCategory, typeof Bell> = {
  EVENT: CalendarDays,
  TICKET: Ticket,
  BOOKING: Receipt,
  PAYMENT: CreditCard,
  STAFF: Users,
  SCANNER: QrCode,
  SECURITY: ShieldAlert,
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/**
 * Page 12 — In-App Notifications (/notifications).
 * Groups notifications into Today and Earlier sections across all 7 operational categories.
 */
export function NotificationsPage() {
  const {
    currentUser,
    notifications,
    backendConfigured,
    isOnline,
    retryFetch,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppSession()
  const navigate = useNavigate()

  const scoped = useMemo(() => {
    if (!currentUser) return []
    return notifications.filter(
      (n) => !n.targetRoles || n.targetRoles.includes(currentUser.role)
    )
  }, [notifications, currentUser])

  if (!currentUser) return null

  const today = new Date()
  const todayItems = scoped.filter((n) => isSameCalendarDay(new Date(n.createdAt), today))
  const earlierItems = scoped.filter((n) => !isSameCalendarDay(new Date(n.createdAt), today))
  const unreadCount = scoped.filter((n) => !n.read).length

  const renderSection = (heading: string, items: typeof scoped) => {
    if (items.length === 0) return null
    return (
      <section className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-tw-ink-muted">
          {heading} ({items.length})
        </p>
        <div className="space-y-3">
          {items.map((item) => {
            const Icon = CATEGORY_ICONS[item.category] ?? Bell
            return (
              <Card
                key={item.id}
                className={item.read ? 'opacity-85' : 'border-tw-lime-border bg-white'}
              >
                <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-tw-border bg-tw-canvas text-tw-ink">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={item.read ? 'neutral' : 'lime'}>{item.category}</Badge>
                        {!item.read && (
                          <span
                            className="h-2 w-2 rounded-full bg-[#3FB950]"
                            aria-label="Unread notification"
                          />
                        )}
                        <span className="text-[11px] font-mono text-tw-ink-muted">
                          {new Date(item.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-tw-ink">{item.title}</p>
                      <p className="text-xs text-tw-ink-muted">{item.message}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!item.read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void markNotificationRead(item.id)}
                      >
                        Mark read
                      </Button>
                    )}
                    {item.actionTo && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          if (!item.read) void markNotificationRead(item.id)
                          navigate(item.actionTo!)
                        }}
                      >
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              Notifications
            </h1>
            {unreadCount > 0 && <Badge variant="lime">{unreadCount} unread</Badge>}
          </div>
          <p className="mt-1 text-sm text-tw-ink-muted">
            Operational updates, staff assignments, ticket alerts, and security notices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => void retryFetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button variant="secondary" size="sm" onClick={() => void markAllNotificationsRead()}>
              <CheckCheck className="h-4 w-4" />
              Mark All as Read
            </Button>
          )}
        </div>
      </div>

      {!isOnline && (
        <StateBanner
          tone="offline"
          title="Device Offline"
          description="Showing cached workspace alerts until connectivity is restored."
        />
      )}

      {scoped.length === 0 ? (
        backendConfigured ? (
          <ServiceUnavailableState
            variant="notifications"
            onRetry={() => void retryFetch()}
          />
        ) : (
          <Card>
            <CardContent className="py-12 text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tw-canvas text-tw-ink-muted">
                <Bell className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-tw-ink">You are all caught up</p>
              <p className="text-xs text-tw-ink-muted">
                No active notifications for your current role workspace.
              </p>
            </CardContent>
          </Card>
        )
      ) : (
        <div className="space-y-6">
          {renderSection('Today', todayItems)}
          {renderSection('Earlier', earlierItems)}
        </div>
      )}
    </div>
  )
}
