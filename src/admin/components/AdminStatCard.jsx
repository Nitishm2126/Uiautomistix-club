import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

export default function AdminStatCard({
  title,
  count,
  label,
  icon: Icon,
  link,
  badge,
}) {
  const inner = (
    <div className="surface-card-interactive p-4 sm:p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-xl bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center text-[#F64124] flex-shrink-0">
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
        </div>

        {badge ? (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/60">
            {badge}
          </span>
        ) : (
          <div className="w-6 h-6 rounded-full bg-white/[0.05] flex items-center justify-center text-white/40">
            <ArrowUpRight size={13} aria-hidden="true" />
          </div>
        )}
      </div>

      <div
        className="font-bold text-white leading-none mb-1 tabular-nums"
        style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'clamp(1.625rem, 2.5vw, 1.875rem)',
        }}
      >
        {count}
      </div>

      <div className="text-sm font-semibold text-white/85 leading-tight mb-0.5">
        {title}
      </div>

      {label && (
        <p className="text-xs text-white/50 leading-tight truncate">{label}</p>
      )}
    </div>
  )

  if (link) {
    return (
      <Link to={link} className="block no-underline text-inherit focus-ring rounded-2xl">
        {inner}
      </Link>
    )
  }
  return inner
}
