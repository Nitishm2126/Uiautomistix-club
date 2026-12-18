import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trophy,
  Award,
  X,
  Calendar,
  Tag,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ExternalLink,
  AlertCircle,
  Maximize2,
} from 'lucide-react'
import {
  getPublishedAchievements,
  isAchievementsSchemaMissing,
  validateOptionalSocialUrl,
} from '../services/achievementsService'
import SectionHeader from '../components/SectionHeader'
import MediaFrame from '../components/MediaFrame'
import { EASE_OUT, revealUp, staggerDelay } from '../components/motion'

function InstagramIcon({ size = 14 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

function LinkedinIcon({ size = 14 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  )
}

function formatAchievementDate(dateStr) {
  if (!dateStr) return ''
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return String(dateStr)
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function resolveAchievementYear(item) {
  if (item?.achievement_year) return Number(item.achievement_year)
  if (item?.achievement_date) {
    const parsed = Number.parseInt(String(item.achievement_date).slice(0, 4), 10)
    if (Number.isFinite(parsed)) return parsed
  }
  if (item?.created_at) {
    const d = new Date(item.created_at)
    if (!Number.isNaN(d.getTime())) return d.getFullYear()
  }
  return new Date().getFullYear()
}

function AchievementPopup({ achievement, onClose }) {
  const images = useMemo(
    () => (Array.isArray(achievement?.image_urls) ? achievement.image_urls.filter(Boolean) : []),
    [achievement]
  )
  const [currentImageIdx, setCurrentImageIdx] = useState(0)

  const handlePrevImage = useCallback(
    (e) => {
      e?.stopPropagation()
      if (images.length <= 1) return
      setCurrentImageIdx((prev) => (prev - 1 + images.length) % images.length)
    },
    [images.length]
  )

  const handleNextImage = useCallback(
    (e) => {
      e?.stopPropagation()
      if (images.length <= 1) return
      setCurrentImageIdx((prev) => (prev + 1) % images.length)
    },
    [images.length]
  )

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') onClose()
      if (images.length > 1) {
        if (e.key === 'ArrowLeft') {
          setCurrentImageIdx((prev) => (prev - 1 + images.length) % images.length)
        }
        if (e.key === 'ArrowRight') {
          setCurrentImageIdx((prev) => (prev + 1) % images.length)
        }
      }
    },
    [onClose, images.length]
  )

  useEffect(() => {
    if (!achievement) return
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [handleKeyDown, achievement])

  if (!achievement) return null

  const safeIdx = images.length > 0 ? currentImageIdx % images.length : 0
  const activeUrl = images[safeIdx] || ''
  const year = resolveAchievementYear(achievement)
  const dateDisplay = formatAchievementDate(achievement.achievement_date)

  const instagramCheck = validateOptionalSocialUrl(achievement.instagram_url)
  const linkedinCheck = validateOptionalSocialUrl(achievement.linkedin_url)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-5 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievement-modal-title"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="relative w-full max-w-[820px] max-h-[92dvh] bg-[#131313] border border-white/[0.12] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 bg-[#161616] border-b border-white/[0.08] flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#F05A42]/15 border border-[#F05A42]/30 text-xs font-semibold uppercase tracking-[0.06em] text-[#F05A42] tabular-nums flex-shrink-0">
              {year}
            </span>
            {images.length > 1 && (
              <span className="text-xs font-medium text-white/60 tabular-nums truncate">
                Photo {safeIdx + 1} of {images.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {activeUrl && (
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open full-resolution image in new tab"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg bg-[#F05A42]/15 border border-[#F05A42]/30 text-xs font-semibold text-[#F05A42] hover:bg-[#F05A42]/25 transition-colors focus-ring whitespace-nowrap"
              >
                <Maximize2 size={12} aria-hidden="true" />
                <span className="hidden min-[380px]:inline">Full Size</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close achievement details"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-white/[0.06] border border-white/[0.12] text-white hover:bg-[#F05A42]/25 flex items-center justify-center transition-colors focus-ring flex-shrink-0"
            >
              <X size={17} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Full Aspect-Ratio Image Gallery Stage (no cropping/stretching) */}
        {images.length > 0 && (
          <div className="flex-shrink-0 flex flex-col bg-[#090909] border-b border-white/[0.08] select-none touch-pan-y">
            <a
              href={activeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open full image for ${achievement.title}`}
              className="group relative w-full h-[clamp(210px,45dvh,470px)] p-2 sm:p-3 flex items-center justify-center focus-ring"
            >
              <MediaFrame
                src={activeUrl}
                alt={`${achievement.title} — Image ${safeIdx + 1}`}
                fit="contain"
                loading="eager"
                className="w-full h-full"
                imgClassName="rounded-md !w-full !h-full"
              />
            </a>

            {images.length > 1 && (
              <div className="flex items-center justify-between gap-3 px-4 py-2 bg-[#111111] border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={handlePrevImage}
                  aria-label="Previous photo"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.12] text-white hover:bg-[#F05A42]/20 hover:border-[#F05A42]/45 transition-colors focus-ring flex-shrink-0"
                >
                  <ChevronLeft size={18} strokeWidth={2.2} />
                </button>

                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setCurrentImageIdx(idx)
                      }}
                      aria-label={`View photo ${idx + 1}`}
                      className="h-2 rounded-full transition-[width,background-color] duration-200 focus-ring"
                      style={{
                        width: idx === safeIdx ? '20px' : '8px',
                        backgroundColor: idx === safeIdx ? '#F05A42' : 'rgba(255,255,255,0.32)',
                      }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="Next photo"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.12] text-white hover:bg-[#F05A42]/20 hover:border-[#F05A42]/45 transition-colors focus-ring flex-shrink-0"
                >
                  <ChevronRight size={18} strokeWidth={2.2} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Independently Scrollable Details Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 text-left">
          <h3
            id="achievement-modal-title"
            className="text-white font-bold mb-3 break-words"
            style={{ fontSize: 'clamp(1.08rem, 2.3vw, 1.375rem)', lineHeight: 1.3 }}
          >
            {achievement.title}
          </h3>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F05A42]/10 border border-[#F05A42]/25 text-xs sm:text-[0.8125rem] font-semibold text-[#F05A42]">
              <Calendar size={13} strokeWidth={2} aria-hidden="true" />
              <span>{dateDisplay || `Year ${year}`}</span>
            </div>

            {achievement.category && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.1] text-xs sm:text-[0.8125rem] text-white/85">
                <Tag size={12} className="text-[#F05A42]" strokeWidth={2} aria-hidden="true" />
                <span>{achievement.category}</span>
              </div>
            )}
          </div>

          {achievement.description && (
            <p className="text-sm sm:text-[0.9375rem] leading-[1.7] text-white/[0.76] whitespace-pre-line break-words">
              {achievement.description}
            </p>
          )}

          {(instagramCheck.url || linkedinCheck.url) && (
            <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-2.5 sm:gap-3">
              {instagramCheck.url && (
                <a
                  href={instagramCheck.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand focus-ring inline-flex"
                >
                  <InstagramIcon size={14} />
                  <span>Instagram</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}

              {linkedinCheck.url && (
                <a
                  href={linkedinCheck.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost focus-ring inline-flex"
                >
                  <LinkedinIcon size={14} />
                  <span>LinkedIn</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function AchievementsSection() {
  const [achievements, setAchievements] = useState([])
  const [activeYearFilter, setActiveYearFilter] = useState('all')
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedAchievement, setSelectedAchievement] = useState(null)

  useEffect(() => {
    let active = true

    async function loadAchievements() {
      const { data, error } = await getPublishedAchievements()
      if (!active) return

      if (error) {
        if (isAchievementsSchemaMissing(error)) {
          setAchievements([])
          setStatus('ready')
          return
        }
        setErrorMessage(error.message || 'Unable to load achievements right now.')
        setStatus('error')
        return
      }

      setAchievements(data || [])
      setStatus('ready')
    }

    loadAchievements()
    return () => {
      active = false
    }
  }, [reloadKey])

  const { allYears, groupedAchievements, sortedYears } = useMemo(() => {
    const yearSet = new Set()
    achievements.forEach((item) => {
      yearSet.add(resolveAchievementYear(item))
    })

    const filtered = achievements.filter((item) => {
      if (activeYearFilter === 'all') return true
      return resolveAchievementYear(item) === Number(activeYearFilter)
    })

    const grouped = filtered.reduce((acc, item) => {
      const yr = resolveAchievementYear(item)
      if (!acc[yr]) acc[yr] = []
      acc[yr].push(item)
      return acc
    }, {})

    const sortedAll = [...yearSet].sort((a, b) => b - a)
    const years = Object.keys(grouped)
      .map(Number)
      .sort((a, b) => b - a)

    return {
      allYears: sortedAll,
      groupedAchievements: grouped,
      sortedYears: years,
    }
  }, [achievements, activeYearFilter])

  return (
    <section
      id="achievements"
      aria-labelledby="achievements-heading"
      className="section-shell bg-[#0E0E0E] border-t border-white/[0.06]"
    >
      <div className="container-site">
        <SectionHeader
          eyebrow="OUR ACHIEVEMENTS"
          title="Achievements"
          subtitle="Celebrating our milestones, recognitions, and accomplishments."
          headingId="achievements-heading"
        />

        {status === 'ready' && allYears.length > 1 && (
          <div
            role="tablist"
            aria-label="Filter achievements by year"
            className="flex flex-wrap items-center gap-2 mb-6 sm:mb-8"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeYearFilter === 'all'}
              onClick={() => setActiveYearFilter('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-150 focus-ring border ${
                activeYearFilter === 'all'
                  ? 'bg-[#F05A42] border-[#F05A42] text-white'
                  : 'bg-[#131313] border-white/[0.1] text-white/70 hover:text-white hover:border-white/25'
              }`}
            >
              All ({achievements.length})
            </button>

            {allYears.map((yr) => {
              const active = String(activeYearFilter) === String(yr)
              return (
                <button
                  key={yr}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveYearFilter(String(yr))}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-colors duration-150 focus-ring border ${
                    active
                      ? 'bg-[#F05A42] border-[#F05A42] text-white'
                      : 'bg-[#131313] border-white/[0.1] text-white/70 hover:text-white hover:border-white/25'
                  }`}
                >
                  {yr}
                </button>
              )
            })}
          </div>
        )}

        {status === 'loading' ? (
          <div className="space-y-4" aria-busy="true">
            {[0, 1].map((slot) => (
              <div
                key={slot}
                className="surface-card h-20 animate-pulse bg-[#131313] border border-white/[0.06]"
              />
            ))}
          </div>
        ) : status === 'error' ? (
          <div
            role="alert"
            className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-red-500/25"
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-[#F05A42] flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">Unable to load achievements</p>
                <p className="text-xs text-white/60 mt-0.5">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatus('loading')
                setErrorMessage('')
                setReloadKey((k) => k + 1)
              }}
              className="btn-ghost text-xs px-4 py-2 min-h-[36px] self-start sm:self-auto"
            >
              Retry
            </button>
          </div>
        ) : sortedYears.length === 0 ? (
          <div className="surface-card p-8 text-center">
            <Trophy size={24} className="mx-auto text-[#F05A42]/80 mb-2.5" aria-hidden="true" />
            <p className="text-sm font-medium text-white/80">
              No achievements published at the moment.
            </p>
            <p className="text-xs text-white/50 mt-1">
              Check back soon as we showcase our competition wins and milestones.
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Desktop vertical timeline rail */}
            <div
              className="hidden sm:block absolute left-[88px] md:left-[104px] top-3 bottom-3 w-px bg-white/[0.1]"
              aria-hidden="true"
            />

            <div className="flex flex-col gap-6 sm:gap-8">
              {sortedYears.map((year) => {
                const yearItems = groupedAchievements[year] || []

                return (
                  <div key={year} className="flex flex-col sm:flex-row relative gap-3 sm:gap-7">
                    {/* Year column */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-start sm:w-[76px] md:w-[92px] flex-shrink-0 relative z-10 gap-2.5">
                      <div
                        className="hidden sm:block absolute right-[-17px] top-[9px] w-2.5 h-2.5 rounded-full bg-[#0E0E0E] border-2 border-[#F05A42]"
                        aria-hidden="true"
                      />
                      <span
                        className="sm:hidden w-2 h-2 rounded-full bg-[#F05A42] flex-shrink-0"
                        aria-hidden="true"
                      />
                      <h3
                        className="text-white font-bold tabular-nums"
                        style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.5rem)', lineHeight: 1 }}
                      >
                        {year}
                      </h3>
                      <div className="sm:hidden flex-1 h-px bg-white/[0.08]" aria-hidden="true" />
                    </div>

                    {/* Achievement cards list */}
                    <div className="flex-1 flex flex-col gap-2.5 sm:gap-3 sm:pl-4 min-w-0">
                      {yearItems.map((item, itemIdx) => {
                        const dateLabel = formatAchievementDate(item.achievement_date)
                        const secondaryParts = [
                          item.category || 'Recognition & Milestone',
                          dateLabel || String(year),
                        ]

                        return (
                          <motion.button
                            key={item.id}
                            type="button"
                            {...revealUp(staggerDelay(itemIdx, 0.03))}
                            onClick={() => setSelectedAchievement(item)}
                            aria-label={`More details for ${item.title}`}
                            className="group surface-card-interactive w-full text-left p-3.5 sm:px-5 sm:py-4 focus-ring"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 w-full min-w-0">
                              <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center flex-shrink-0 mt-0.5 sm:mt-0">
                                  <Award
                                    size={17}
                                    color="#F05A42"
                                    strokeWidth={1.85}
                                    aria-hidden="true"
                                  />
                                </div>

                                <div className="flex-1 min-w-0">
                                  <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-white/50 truncate">
                                    {secondaryParts.join(' · ')}
                                  </span>
                                  <h4 className="text-[0.9375rem] sm:text-base font-semibold text-white leading-snug mt-0.5 break-words group-hover:text-white">
                                    {item.title}
                                  </h4>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 flex-shrink-0 self-end sm:self-center text-xs font-semibold text-[#F05A42] whitespace-nowrap">
                                <span>More Details</span>
                                <ArrowRight
                                  size={14}
                                  strokeWidth={2.1}
                                  className="transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
                                  aria-hidden="true"
                                />
                              </div>
                            </div>
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedAchievement && (
          <AchievementPopup
            key={selectedAchievement.id}
            achievement={selectedAchievement}
            onClose={() => setSelectedAchievement(null)}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
