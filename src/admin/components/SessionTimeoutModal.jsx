import { Clock, LogOut, ShieldAlert } from 'lucide-react'

export default function SessionTimeoutModal({
  open,
  secondsRemaining,
  onStayLoggedIn,
  onLogoutNow,
}) {
  if (!open) return null

  const progressPct = Math.max(0, Math.min(100, Math.round((secondsRemaining / 60) * 100)))

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-timeout-title"
      aria-describedby="session-timeout-desc"
    >
      <div className="admin-modal-panel w-full max-w-md p-6 space-y-5">
        <div className="flex items-start gap-3.5">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{
              backgroundColor: 'var(--admin-warning-bg)',
              border: '1px solid var(--admin-warning-border)',
              color: 'var(--admin-warning-text)',
            }}
          >
            <ShieldAlert size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="session-timeout-title"
              className="text-base font-bold text-[var(--admin-text)]"
            >
              Session Expiring Soon
            </h2>
            <p
              id="session-timeout-desc"
              className="text-sm text-[var(--admin-text-secondary)] mt-1 leading-relaxed"
            >
              Your session is about to expire due to inactivity.
            </p>
          </div>
        </div>

        {/* Countdown Display */}
        <div className="admin-well p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--admin-text-secondary)] font-medium">
              <Clock size={13} className="text-[#F05A42]" aria-hidden="true" />
              Automatic logout in
            </span>
            <span className="text-sm font-bold text-[#F05A42] tabular-nums">
              {secondsRemaining}s
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full overflow-hidden admin-progress-track">
            <div
              className="h-full rounded-full bg-[#F05A42] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onLogoutNow}
            className="admin-btn-secondary px-4 py-2.5 text-xs font-medium cursor-pointer"
          >
            <LogOut size={14} aria-hidden="true" />
            <span>Logout Now</span>
          </button>
          <button
            type="button"
            onClick={onStayLoggedIn}
            autoFocus
            className="admin-btn-primary px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            Stay Logged In
          </button>
        </div>
      </div>
    </div>
  )
}
