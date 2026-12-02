import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, WifiOff } from 'lucide-react'
import { TicketwaleLogo } from '@/components/TicketwaleBrand'
import { Button } from '@/components/ui/button'
import { useAppSession } from '@/context/AppSessionContext'
import { getRoleHomeRoute } from '@/lib/permissions'

/**
 * Page 1 — Splash & Session Recovery (/ & /splash).
 * Full-screen dark olive gradient that checks stored session cleanly:
 * - Signed out / expired -> /login
 * - Organizer with no organization -> /organizations/create
 * - Otherwise -> appropriate role dashboard
 */
export function SplashPage() {
  const navigate = useNavigate()
  const { verifyStoredSession } = useAppSession()
  const verifyRef = useRef(verifyStoredSession)
  verifyRef.current = verifyStoredSession
  const [slowCheck, setSlowCheck] = useState(false)
  const [offlineFailed, setOfflineFailed] = useState(false)
  const [retrySeed, setRetrySeed] = useState(0)

  useEffect(() => {
    let active = true
    const slowTimer = window.setTimeout(() => {
      if (active) setSlowCheck(true)
    }, 2200)

    const minSplashDelay = new Promise((r) => window.setTimeout(r, 450))

    void Promise.all([verifyRef.current(), minSplashDelay]).then(([res]) => {
      if (!active) return
      if (res.state === 'offline_error') {
        setOfflineFailed(true)
        return
      }
      if (res.state === 'signed_out' || res.state === 'expired' || !res.user) {
        navigate('/login', { replace: true })
        return
      }
      if (res.user.role === 'ORGANIZER' && !res.hasOrganization) {
        navigate('/organizations/create', { replace: true })
        return
      }
      navigate(getRoleHomeRoute(res.user.role), { replace: true })
    })

    return () => {
      active = false
      window.clearTimeout(slowTimer)
    }
  }, [navigate, retrySeed])

  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#141715] via-[#1C2410] to-[#2D3600] px-6 py-10 text-white">
      {/* Subtle Ambient Glow (Static when prefers-reduced-motion) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#DFFF64]/10 blur-3xl motion-safe:animate-pulse"
      />

      <div aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center text-center space-y-6">
        <TicketwaleLogo variant="light" className="scale-110" />

        {offlineFailed ? (
          <div className="max-w-sm rounded-2xl border border-white/15 bg-black/30 p-5 space-y-3 backdrop-blur-sm">
            <div className="flex items-center justify-center gap-2 text-sm font-bold text-[#F6C344]">
              <WifiOff className="h-4 w-4" />
              Unable to Validate Session Offline
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">
              Your device is currently offline. Reconnect to verify your saved workspace session or
              continue to Sign In.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button
                size="sm"
                onClick={() => {
                  setOfflineFailed(false)
                  setRetrySeed((s) => s + 1)
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Validation
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => navigate('/login', { replace: true })}
              >
                Go to Login
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="mx-auto h-1 w-28 overflow-hidden rounded-full bg-white/15">
              <div className="h-full w-1/2 rounded-full bg-[#DFFF64] motion-safe:animate-pulse" />
            </div>
            <p className="text-xs text-neutral-300">
              {slowCheck ? 'Still verifying your workspace session...' : 'Restoring workspace session...'}
            </p>
          </div>
        )}
      </div>

      <p className="relative z-10 font-mono text-[11px] text-neutral-400">
        Ticketwale Management Portal &bull; v1.0.3 (14)
      </p>
    </div>
  )
}
