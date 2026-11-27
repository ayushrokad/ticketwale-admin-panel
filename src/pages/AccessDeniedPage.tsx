import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ShieldX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAppSession } from '@/context/AppSessionContext'
import { getRoleHomeRoute, ROLE_LABELS } from '@/lib/permissions'

/**
 * Page 16 — Access Denied (/access-denied).
 * Displayed for unauthorized deep links without exposing protected module details.
 */
export function AccessDeniedPage({ message }: { message?: string }) {
  const navigate = useNavigate()
  const { currentUser } = useAppSession()

  const homeRoute = currentUser ? getRoleHomeRoute(currentUser.role) : '/login'
  const roleName = currentUser ? ROLE_LABELS[currentUser.role] : 'Your account'

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md border-tw-border">
        <CardContent className="flex flex-col items-center p-8 text-center space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 border border-red-200 text-[#E5484D]">
            <ShieldX className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-tw-ink">Access Denied</h1>
            <p className="text-xs leading-relaxed text-tw-ink-muted">
              {message ||
                `${roleName} does not have permission to open this screen. Sensitive or unauthorized content has been withheld.`}
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={() => navigate(homeRoute, { replace: true })}
          >
            <ArrowLeft className="h-4 w-4" />
            Return to {currentUser ? `${ROLE_LABELS[currentUser.role]} Dashboard` : 'Login'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
