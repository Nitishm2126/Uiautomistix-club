import { Menu, Globe, LogOut } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { ADMIN_NAV_LINKS } from './navLinks'
import { signOut } from '../../services/authService'

export default function AdminTopbar({ onOpenSidebar }) {
  const location = useLocation()
  const currentNav = ADMIN_NAV_LINKS.find((link) => {
    if (link.end) return location.pathname === link.path
    return location.pathname.startsWith(link.path)
  })
  const currentLabel = currentNav ? currentNav.label : 'Portal'

  return (
    <header className="h-14 sticky top-0 z-50 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-white/[0.08] px-3.5 sm:px-5 flex items-center justify-between gap-2 flex-shrink-0">
      {/* Left: mobile toggle + breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="lg:hidden w-9 h-9 rounded-lg bg-white/[0.06] border border-white/10 text-white/80 hover:text-white flex items-center justify-center transition-colors flex-shrink-0 focus-ring"
          aria-label="Open navigation"
        >
          <Menu size={16} />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase truncate">
            <li className="text-white/45">Admin</li>
            <li className="text-white/25">/</li>
            <li className="text-[#F64124] truncate">{currentLabel}</li>
          </ol>
        </nav>
      </div>

      {/* Right: status + public site link + logout */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 status-dot-pulse" aria-hidden="true" />
          Local UI
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-white/75 hover:text-white transition-colors focus-ring"
          title="Go to public website"
          aria-label="Go to public website"
        >
          <Globe size={14} className="text-[#F64124]" aria-hidden="true" />
          <span className="hidden md:inline">Public Site</span>
        </Link>

        <button
          type="button"
          onClick={() => signOut()}
          className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-xs font-semibold text-red-400 hover:text-red-300 transition-colors focus-ring"
          title="Log out"
          aria-label="Log out"
        >
          <LogOut size={14} aria-hidden="true" />
          <span className="hidden md:inline">Logout</span>
        </button>
      </div>
    </header>
  )
}
