import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, CheckCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAppSession } from '@/context/AppSessionContext'

export function NotificationsPage() {
  const { currentUser, notifications, markNotificationRead, markAllNotificationsRead } =
    useAppSession()
  const navigate = useNavigate()

  const scoped = useMemo(() => {
    if (!currentUser) return []
    return notifications.filter(
      (n) => !n.targetRoles || n.targetRoles.includes(currentUser.role)
    )
  }, [notifications, currentUser])

  if (!currentUser) return null

  const unreadCount = scoped.filter((n) => !n.read).length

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
            Operational alerts, event publishing reminders, and gate integration notices.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={() => void markAllNotificationsRead()}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        )}
      </div>

      {scoped.length === 0 ? (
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
      ) : (
        <div className="space-y-3">
          {scoped.map((item) => (
            <Card
              key={item.id}
              className={item.read ? 'opacity-85' : 'border-tw-lime-border bg-white'}
            >
              <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={item.read ? 'neutral' : 'lime'}>{item.category}</Badge>
                    {!item.read && (
                      <span className="h-2 w-2 rounded-full bg-[#84CC16]" aria-label="Unread" />
                    )}
                    <span className="text-[11px] text-tw-ink-muted">
                      {new Date(item.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-tw-ink">{item.title}</p>
                  <p className="text-xs text-tw-ink-muted">{item.message}</p>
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
          ))}
        </div>
      )}
    </div>
  )
}
