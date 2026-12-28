import { useState } from 'react'

/**
 * Lightweight, responsive SVG visualizations for the Admin Dashboard.
 * Uses real Supabase-derived counts and theme-aware CSS variables.
 */

export function ActivitiesByYearChart({ data = [] }) {
  const [hoveredYear, setHoveredYear] = useState(null)

  if (!data || data.length === 0) {
    return (
      <div className="admin-well rounded-lg px-4 py-8 text-center">
        <p className="text-xs admin-text-muted">No activity year data available yet.</p>
      </div>
    )
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1)
  const activeItem = data.find((d) => d.year === hoveredYear) || null

  const chartHeight = 148
  const chartWidth = Math.max(280, data.length * 64)
  const barWidth = Math.min(34, Math.floor((chartWidth - 32) / data.length) - 14)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 min-h-[20px]">
        <span className="text-[11px] font-medium admin-text-muted uppercase tracking-[0.12em]">
          Timeline Volume ({data.length} {data.length === 1 ? 'year' : 'years'})
        </span>
        {activeItem ? (
          <span className="text-xs font-medium admin-text tabular-nums">
            {activeItem.year}: <span className="text-[#F05A42] font-semibold">{activeItem.count}</span>{' '}
            <span className="admin-text-muted">
              ({activeItem.published} pub{activeItem.draft > 0 ? ` · ${activeItem.draft} draft` : ''})
            </span>
          </span>
        ) : (
          <span className="text-[11px] admin-text-subtle">Hover a bar for breakdown</span>
        )}
      </div>

      <div className="w-full overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 28}`}
          className="w-full h-44 min-w-[260px]"
          role="img"
          aria-label="Activities published and drafted by year"
        >
          {/* Subtle horizontal guide lines */}
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = Math.round(chartHeight - ratio * (chartHeight - 18))
            return (
              <line
                key={ratio}
                x1={8}
                y1={y}
                x2={chartWidth - 8}
                y2={y}
                stroke="var(--admin-border)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            )
          })}

          {data.map((item, idx) => {
            const step = (chartWidth - 24) / data.length
            const x = Math.round(12 + idx * step + (step - barWidth) / 2)
            const totalHeight = Math.max(6, Math.round((item.count / maxCount) * (chartHeight - 24)))
            const pubHeight =
              item.count > 0 ? Math.round((item.published / item.count) * totalHeight) : 0
            const draftHeight = Math.max(0, totalHeight - pubHeight)
            const yTop = chartHeight - totalHeight
            const isHovered = hoveredYear === item.year

            return (
              <g
                key={item.year}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredYear(item.year)}
                onMouseLeave={() => setHoveredYear(null)}
                onFocus={() => setHoveredYear(item.year)}
                onBlur={() => setHoveredYear(null)}
                tabIndex={0}
                aria-label={`${item.year}: ${item.count} activities, ${item.published} published`}
              >
                {/* Draft segment on top if any */}
                {draftHeight > 0 && (
                  <rect
                    x={x}
                    y={yTop}
                    width={barWidth}
                    height={draftHeight}
                    rx={4}
                    fill="var(--admin-text-subtle)"
                    opacity={isHovered ? 0.8 : 0.45}
                  />
                )}
                {/* Published segment */}
                {pubHeight > 0 && (
                  <rect
                    x={x}
                    y={yTop + draftHeight}
                    width={barWidth}
                    height={pubHeight}
                    rx={draftHeight > 0 ? 2 : 5}
                    fill="#F05A42"
                    opacity={isHovered ? 1 : 0.88}
                  />
                )}

                {/* Value label above bar */}
                <text
                  x={x + barWidth / 2}
                  y={Math.max(11, yTop - 6)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill={isHovered ? '#F05A42' : 'var(--admin-text)'}
                >
                  {item.count}
                </text>

                {/* Year label below baseline */}
                <text
                  x={x + barWidth / 2}
                  y={chartHeight + 18}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fill={isHovered ? 'var(--admin-text)' : 'var(--admin-text-muted)'}
                >
                  {item.year}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export function CategoryBreakdownBars({ items = [], emptyLabel = 'No category data available.' }) {
  if (!items || items.length === 0) {
    return (
      <div className="admin-well rounded-lg px-4 py-6 text-center">
        <p className="text-xs admin-text-muted">{emptyLabel}</p>
      </div>
    )
  }

  const total = items.reduce((sum, item) => sum + item.count, 0) || 1
  const max = Math.max(...items.map((i) => i.count), 1)

  return (
    <div className="space-y-2.5">
      {items.slice(0, 5).map((item, idx) => {
        const widthPct = Math.max(8, Math.round((item.count / max) * 100))
        const sharePct = Math.round((item.count / total) * 100)
        return (
          <div key={item.category} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="admin-text font-medium truncate">{item.category}</span>
              <span className="admin-text-muted tabular-nums shrink-0">
                {item.count} <span className="admin-text-subtle">({sharePct}%)</span>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full overflow-hidden admin-progress-track">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: idx === 0 ? '#F05A42' : idx === 1 ? '#10B981' : 'var(--admin-text-muted)',
                  opacity: idx > 1 ? 0.65 : 1,
                }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function TeamDistributionDonut({ officeBearers = 0, magic = 0, scope = 0, total = 0 }) {
  const [hoveredKey, setHoveredKey] = useState(null)

  const segments = [
    { key: 'office', label: 'Office Bearers', count: officeBearers, color: '#F05A42' },
    { key: 'magic', label: 'MAGIC', count: magic, color: '#10B981' },
    { key: 'scope', label: 'SCOPE', count: scope, color: '#38BDF8' },
  ]

  const sum = segments.reduce((acc, s) => acc + s.count, 0)
  const radius = 38
  const circumference = 2 * Math.PI * radius
  let cumulative = 0

  const activeSeg = segments.find((s) => s.key === hoveredKey) || null

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative w-28 h-28 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" role="img" aria-label="Team distribution donut chart">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="var(--admin-border)"
            strokeWidth="10"
          />
          {sum > 0 &&
            segments.map((seg) => {
              if (seg.count <= 0) return null
              const fraction = seg.count / sum
              const dashLength = fraction * circumference
              const dashOffset = -cumulative * circumference
              cumulative += fraction
              const isHovered = hoveredKey === seg.key

              return (
                <circle
                  key={seg.key}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? '12' : '10'}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => setHoveredKey(seg.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                />
              )
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-lg font-bold admin-text tabular-nums leading-none">
            {activeSeg ? activeSeg.count : total}
          </span>
          <span className="text-[10px] admin-text-muted mt-1 leading-none">
            {activeSeg ? activeSeg.label.split(' ')[0] : 'Members'}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg) => {
          const pct = sum > 0 ? Math.round((seg.count / sum) * 100) : 0
          return (
            <div
              key={seg.key}
              onMouseEnter={() => setHoveredKey(seg.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg admin-well transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-xs font-medium admin-text truncate">{seg.label}</span>
              </div>
              <span className="text-xs admin-text-muted tabular-nums shrink-0">
                <strong className="admin-text">{seg.count}</strong> ({pct}%)
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function DashboardCharts({ activities, achievements }) {
  const actTotal = activities?.total || 0
  const actPublished = activities?.published || 0
  const actDraft = activities?.draft || 0
  const actPubPct = actTotal > 0 ? Math.round((actPublished / actTotal) * 100) : 0

  const achTotal = achievements?.total || 0
  const achPublished = achievements?.published || 0
  const achDraft = Math.max(0, achTotal - achPublished)
  const achPubPct = achTotal > 0 ? Math.round((achPublished / achTotal) * 100) : 0

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Activities by Year */}
      <div className="xl:col-span-6 admin-card rounded-xl p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F05A42]">
              Activity Analytics
            </p>
            <h3 className="text-base font-bold admin-text mt-0.5 font-heading">
              Programs by Year
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] admin-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F05A42]" />
              Published
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--admin-text-muted)] opacity-60" />
              Draft
            </span>
          </div>
        </div>
        <ActivitiesByYearChart data={activities?.byYear || []} />
      </div>

      {/* Category & Publication Distribution */}
      <div className="xl:col-span-6 admin-card rounded-xl p-5 space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F05A42]">
            Content Mix
          </p>
          <h3 className="text-base font-bold admin-text mt-0.5 font-heading">
            Publication &amp; Categories
          </h3>
        </div>

        {/* Published vs Draft split */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="admin-well rounded-lg p-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium admin-text">Activities Live</span>
              <span className="tabular-nums font-semibold text-emerald-500">{actPubPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full overflow-hidden admin-progress-track">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${actPubPct}%` }}
              />
            </div>
            <p className="text-[11px] admin-text-muted mt-1.5 tabular-nums">
              {actPublished} published · {actDraft} draft
            </p>
          </div>

          <div className="admin-well rounded-lg p-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium admin-text">Achievements Live</span>
              <span className="tabular-nums font-semibold text-[#F05A42]">{achPubPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full overflow-hidden admin-progress-track">
              <div
                className="h-full rounded-full bg-[#F05A42] transition-all duration-300"
                style={{ width: `${achPubPct}%` }}
              />
            </div>
            <p className="text-[11px] admin-text-muted mt-1.5 tabular-nums">
              {achPublished} published · {achDraft} draft
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] admin-text-muted mb-2.5">
              Activities by Category
            </p>
            <CategoryBreakdownBars
              items={activities?.byCategory || []}
              emptyLabel="No activity categories recorded."
            />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] admin-text-muted mb-2.5">
              Achievements by Category
            </p>
            <CategoryBreakdownBars
              items={achievements?.byCategory || []}
              emptyLabel="No achievement categories recorded."
            />
          </div>
        </div>
      </div>
    </div>
  )
}
