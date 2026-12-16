import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trophy,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  AlertCircle,
  Maximize2,
  ArrowLeft,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../sections/Footer'
import MediaFrame from '../components/MediaFrame'
import {
  getPublishedAchievements,
  isAchievementsSchemaMissing,
  validateOptionalSocialUrl,
} from '../services/achievementsService'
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

function formatDisplayDate(dateStr) {
  if (!dateStr) return ''
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return String(dateStr)
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function AchievementCard({ item, index, onOpenLightbox }) {
  const images = Array.isArray(item.image_urls) ? item.image_urls.filter(Boolean) : []
  const [imgIdx, setImgIdx] = useState(0)

  const safeIdx = images.length > 0 ? imgIdx % images.length : 0
  const activeImage = images[safeIdx] || ''

  const instagramCheck = validateOptionalSocialUrl(item.instagram_url, 'Instagram URL')
  const linkedinCheck = validateOptionalSocialUrl(item.linkedin_url, 'LinkedIn URL')
  const hasInstagram = Boolean(instagramCheck.url)
  const hasLinkedin = Boolean(linkedinCheck.url)

  const dateLabel = formatDisplayDate(item.achievement_date)

  const handlePrev = (e) => {
    e.stopPropagation()
    if (images.length <= 1) return
    setImgIdx((prev) => (prev - 1 + images.length) % images.length)
  }

  const handleNext = (e) => {
    e.stopPropagation()
    if (images.length <= 1) return
    setImgIdx((prev) => (prev + 1) % images.length)
  }

  return (
    <motion.article
      {...revealUp(staggerDelay(index, 0.04))}
      className="surface-card flex flex-col h-full overflow-hidden rounded-2xl border border-white/[0.08]"
    >
      {/* Preserved aspect-ratio image gallery stage */}
      {images.length > 0 ? (
        <div className="relative bg-[#090909] border-b border-white/[0.08] select-none touch-pan-y">
          <button
            type="button"
            onClick={() => onOpenLightbox(item, safeIdx)}
            aria-label={`Open full preview for ${item.title}`}
            className="group relative block w-full aspect-[4/3] p-2.5 sm:p-3 focus-ring"
          >
            <MediaFrame
              src={activeImage}
              alt={`${item.title} — Image ${safeIdx + 1}`}
              fit="contain"
              loading={index < 3 ? 'eager' : 'lazy'}
              className="w-full h-full"
              imgClassName="rounded-lg !w-full !h-full transition-opacity duration-200"
            />
            <span
              className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-black/70 border border-white/[0.14] text-[11px] font-medium text-white/85 opacity-85 group-hover:opacity-100 group-hover:border-[#F64124]/50 transition-all"
              aria-hidden="true"
            >
              <Maximize2 size={11} />
              <span>View</span>
            </span>
          </button>

          {images.length > 1 && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0F0F0F] border-t border-white/[0.07]">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous image"
                className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white/85 hover:text-white hover:bg-[#F64124]/20 hover:border-[#F64124]/40 flex items-center justify-center transition-colors focus-ring"
              >
                <ChevronLeft size={16} />
              </button>

              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                {images.map((_, dotIdx) => (
                  <button
                    key={dotIdx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setImgIdx(dotIdx)
                    }}
                    aria-label={`Show image ${dotIdx + 1}`}
                    className="h-1.5 rounded-full transition-[width,background-color] duration-200 focus-ring"
                    style={{
                      width: dotIdx === safeIdx ? '18px' : '6px',
                      backgroundColor:
                        dotIdx === safeIdx ? '#F64124' : 'rgba(255,255,255,0.32)',
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next image"
                className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.1] text-white/85 hover:text-white hover:bg-[#F64124]/20 hover:border-[#F64124]/40 flex items-center justify-center transition-colors focus-ring"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="aspect-[4/3] bg-[#090909] border-b border-white/[0.08] flex flex-col items-center justify-center gap-2 text-white/30">
          <Trophy size={28} strokeWidth={1.5} aria-hidden="true" />
          <span className="text-[11px] font-medium uppercase tracking-wider">
            Achievement Milestone
          </span>
        </div>
      )}

      {/* Card Body */}
      <div className="flex-1 flex flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {item.achievement_year && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#F64124]/15 border border-[#F64124]/30 text-xs font-semibold text-[#F64124] tabular-nums">
              {item.achievement_year}
            </span>
          )}
          {dateLabel && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-xs text-white/70">
              <Calendar size={12} className="text-[#F64124]" aria-hidden="true" />
              <span>{dateLabel}</span>
            </span>
          )}
          {item.category && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-[11px] font-medium text-white/75">
              {item.category}
            </span>
          )}
        </div>

        <h2
          className="text-white font-bold mb-2.5"
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'clamp(1.05rem, 1.8vw, 1.2rem)',
            lineHeight: 1.3,
          }}
        >
          {item.title}
        </h2>

        <p className="text-sm leading-[1.65] text-white/[0.72] line-clamp-4 mb-4">
          {item.description}
        </p>

        {/* Actions Footer */}
        {(hasInstagram || hasLinkedin || item.description?.length > 160) && (
          <div className="mt-auto pt-3.5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {hasInstagram && (
                <a
                  href={instagramCheck.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View ${item.title} on Instagram`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F64124]/12 border border-[#F64124]/30 text-xs font-semibold text-white hover:bg-[#F64124] hover:border-[#F64124] transition-colors duration-150 focus-ring"
                >
                  <InstagramIcon size={13} />
                  <span>Instagram</span>
                </a>
              )}

              {hasLinkedin && (
                <a
                  href={linkedinCheck.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View ${item.title} on LinkedIn`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/[0.14] text-xs font-semibold text-white hover:border-[#F64124]/50 hover:bg-white/[0.12] transition-colors duration-150 focus-ring"
                >
                  <LinkedinIcon size={13} />
                  <span>LinkedIn</span>
                </a>
              )}
            </div>

            {images.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenLightbox(item, safeIdx)}
                className="text-xs font-medium text-[#F64124] hover:underline focus-ring rounded px-1 py-0.5 ml-auto"
              >
                Details &rarr;
              </button>
            )}
          </div>
        )}
      </div>
    </motion.article>
  )
}

function AchievementLightbox({ modalState, onClose }) {
  const item = modalState?.item
  const images = useMemo(
    () => (Array.isArray(item?.image_urls) ? item.image_urls.filter(Boolean) : []),
    [item]
  )
  const [idx, setIdx] = useState(modalState?.initialIndex || 0)

  const handlePrev = useCallback(() => {
    if (images.length <= 1) return
    setIdx((prev) => (prev - 1 + images.length) % images.length)
  }, [images.length])

  const handleNext = useCallback(() => {
    if (images.length <= 1) return
    setIdx((prev) => (prev + 1) % images.length)
  }, [images.length])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') handlePrev()
      if (e.key === 'ArrowRight') handleNext()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [onClose, handlePrev, handleNext])

  if (!item) return null

  const activeUrl = images[idx % images.length] || ''
  const instagramCheck = validateOptionalSocialUrl(item.instagram_url)
  const linkedinCheck = validateOptionalSocialUrl(item.linkedin_url)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievement-lightbox-title"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="relative w-full max-w-[840px] max-h-[92dvh] bg-[#131313] border border-white/[0.12] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#161616] border-b border-white/[0.08] flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {item.achievement_year && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#F64124]/15 border border-[#F64124]/30 text-xs font-semibold text-[#F64124] tabular-nums flex-shrink-0">
                {item.achievement_year}
              </span>
            )}
            {images.length > 1 && (
              <span className="text-xs font-medium text-white/60 tabular-nums truncate">
                Photo {(idx % images.length) + 1} of {images.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {activeUrl && (
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#F64124]/15 border border-[#F64124]/30 text-xs font-semibold text-[#F64124] hover:bg-[#F64124]/25 transition-colors focus-ring whitespace-nowrap"
              >
                <ExternalLink size={13} aria-hidden="true" />
                <span>Full Size</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview modal"
              className="w-9 h-9 rounded-lg bg-white/[0.06] border border-white/[0.12] text-white hover:bg-[#F64124]/25 flex items-center justify-center transition-colors focus-ring"
            >
              <X size={17} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Full Aspect-Ratio Image Viewer */}
        {activeUrl && (
          <div className="flex-shrink-0 flex flex-col bg-[#090909] border-b border-white/[0.08] select-none">
            <div className="w-full h-[clamp(250px,50dvh,510px)] p-2 sm:p-3 flex items-center justify-center">
              <MediaFrame
                src={activeUrl}
                alt={`${item.title} — Image ${(idx % images.length) + 1}`}
                fit="contain"
                loading="eager"
                className="w-full h-full"
                imgClassName="rounded-md !w-full !h-full"
              />
            </div>

            {images.length > 1 && (
              <div className="flex items-center justify-between gap-3 px-4 py-2 bg-[#111111] border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous photo"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.12] text-white hover:bg-[#F64124]/20 hover:border-[#F64124]/45 transition-colors focus-ring"
                >
                  <ChevronLeft size={18} strokeWidth={2.2} />
                </button>

                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  {images.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={() => setIdx(dotIdx)}
                      aria-label={`View photo ${dotIdx + 1}`}
                      className="h-2 rounded-full transition-[width,background-color] duration-200 focus-ring"
                      style={{
                        width: dotIdx === idx % images.length ? '20px' : '8px',
                        backgroundColor:
                          dotIdx === idx % images.length ? '#F64124' : 'rgba(255,255,255,0.32)',
                      }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next photo"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.12] text-white hover:bg-[#F64124]/20 hover:border-[#F64124]/45 transition-colors focus-ring"
                >
                  <ChevronRight size={18} strokeWidth={2.2} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Scrollable Details Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <h3 id="achievement-lightbox-title" className="text-white font-bold text-lg sm:text-xl mb-2.5">
            {item.title}
          </h3>

          <div className="flex flex-wrap items-center gap-2 mb-3.5">
            {item.achievement_date && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F64124]/10 border border-[#F64124]/25 text-xs font-semibold text-[#F64124]">
                <Calendar size={12} aria-hidden="true" />
                {formatDisplayDate(item.achievement_date)}
              </span>
            )}
            {item.category && (
              <span className="inline-flex items-center px-3 py-1 rounded-lg bg-white/[0.05] border border-white/[0.1] text-xs text-white/85">
                {item.category}
              </span>
            )}
          </div>

          <p className="text-sm sm:text-[0.9375rem] leading-[1.7] text-white/[0.76] whitespace-pre-line">
            {item.description}
          </p>

          {(instagramCheck.url || linkedinCheck.url) && (
            <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-3">
              {instagramCheck.url && (
                <a
                  href={instagramCheck.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand focus-ring inline-flex"
                >
                  <InstagramIcon size={14} />
                  <span>Instagram</span>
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
                </a>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState([])
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState('')
  const [activeYear, setActiveYear] = useState('all')
  const [activeCategory, setActiveCategory] = useState('all')
  const [reloadKey, setReloadKey] = useState(0)
  const [lightboxState, setLightboxState] = useState(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    let active = true

    async function fetchAchievements() {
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

    fetchAchievements()
    return () => {
      active = false
    }
  }, [reloadKey])

  const { years, categories, filtered } = useMemo(() => {
    const yearSet = new Set()
    const catSet = new Set()

    achievements.forEach((item) => {
      if (item.achievement_year) yearSet.add(Number(item.achievement_year))
      if (item.category) catSet.add(item.category.trim())
    })

    const nextFiltered = achievements.filter((item) => {
      const matchesYear =
        activeYear === 'all' || Number(item.achievement_year) === Number(activeYear)
      const matchesCat =
        activeCategory === 'all' ||
        (item.category || '').trim().toLowerCase() === activeCategory.toLowerCase()
      return matchesYear && matchesCat
    })

    return {
      years: [...yearSet].sort((a, b) => b - a),
      categories: [...catSet].sort((a, b) => a.localeCompare(b)),
      filtered: nextFiltered,
    }
  }, [achievements, activeYear, activeCategory])

  return (
    <div className="bg-[#0A0A0A] min-h-[100dvh] flex flex-col">
      <Navbar />

      <main id="main-content" className="flex-1 pt-24 sm:pt-28 pb-16 sm:pb-24 px-4 sm:px-6">
        <div className="container-site">
          {/* Page Header */}
          <div className="mb-8 sm:mb-10">
            <Link
              to="/#activities"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60 hover:text-[#F64124] transition-colors mb-5 focus-ring rounded"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to Activities</span>
            </Link>

            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F64124]/10 border border-[#F64124]/25 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F64124]">
                <Trophy size={12} aria-hidden="true" />
                <span>Achievements</span>
              </span>
            </div>

            <h1
              id="achievements-heading"
              className="text-white font-bold mb-3"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.85rem, 4vw, 2.9rem)',
                lineHeight: 1.12,
                letterSpacing: '-0.028em',
              }}
            >
              View Our Achievements
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-white/[0.68] max-w-[66ch]">
              Celebrating our milestones, recognitions, competition wins, innovations, and
              achievements throughout our journey.
            </p>
          </div>

          {/* Filter Pills (shown cleanly when multiple years/categories exist) */}
          {status === 'ready' && (years.length > 1 || categories.length > 1) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7 pb-5 border-b border-white/[0.08]">
              {years.length > 0 && (
                <div role="tablist" aria-label="Filter by year" className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeYear === 'all'}
                    onClick={() => setActiveYear('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors focus-ring ${
                      activeYear === 'all'
                        ? 'bg-[#F64124] border-[#F64124] text-white'
                        : 'bg-[#121212] border-white/[0.1] text-white/70 hover:text-white hover:border-white/25'
                    }`}
                  >
                    All ({achievements.length})
                  </button>
                  {years.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      role="tab"
                      aria-selected={String(activeYear) === String(yr)}
                      onClick={() => setActiveYear(String(yr))}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tabular-nums border transition-colors focus-ring ${
                        String(activeYear) === String(yr)
                          ? 'bg-[#F64124] border-[#F64124] text-white'
                          : 'bg-[#121212] border-white/[0.1] text-white/70 hover:text-white hover:border-white/25'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              )}

              {categories.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-ring ${
                      activeCategory === 'all'
                        ? 'bg-white/[0.12] border-white/25 text-white'
                        : 'bg-transparent border-white/[0.08] text-white/60 hover:text-white'
                    }`}
                  >
                    All Categories
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-ring ${
                        activeCategory === cat
                          ? 'bg-white/[0.12] border-white/25 text-white'
                          : 'bg-transparent border-white/[0.08] text-white/60 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* States: Loading / Error / Empty / Grid */}
          {status === 'loading' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className="surface-card rounded-2xl h-[420px] animate-pulse bg-[#121212] border border-white/[0.06]"
                />
              ))}
            </div>
          ) : status === 'error' ? (
            <div
              role="alert"
              className="surface-card p-6 rounded-2xl border-red-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="text-[#F64124] flex-shrink-0 mt-0.5" />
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
                className="btn-ghost text-xs px-4 py-2 min-h-[38px] self-start sm:self-auto"
              >
                Retry
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="surface-card rounded-2xl p-10 sm:p-14 text-center max-w-xl mx-auto border border-white/[0.08] space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#F64124]/10 border border-[#F64124]/25 flex items-center justify-center mx-auto">
                <Trophy size={22} className="text-[#F64124]" aria-hidden="true" />
              </div>
              <h2 className="text-base sm:text-lg font-semibold text-white">
                {achievements.length === 0
                  ? 'No Achievements Published Yet'
                  : 'No Matching Achievements'}
              </h2>
              <p className="text-sm text-white/60 leading-relaxed">
                {achievements.length === 0
                  ? 'Check back soon as we showcase our competition wins, awards, and milestones.'
                  : 'Try clearing the selected year or category filter to see all published achievements.'}
              </p>
              {achievements.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveYear('all')
                    setActiveCategory('all')
                  }}
                  className="btn-ghost text-xs px-4 py-2 mt-2"
                >
                  Show All Achievements
                </button>
              ) : (
                <Link to="/#activities" className="btn-ghost text-xs px-4 py-2 mt-2 inline-flex">
                  Explore Activities
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item, idx) => (
                <AchievementCard
                  key={item.id}
                  item={item}
                  index={idx}
                  onOpenLightbox={(entry, initialIndex) =>
                    setLightboxState({ item: entry, initialIndex })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />

      <AnimatePresence>
        {lightboxState?.item && (
          <AchievementLightbox
            key={lightboxState.item.id}
            modalState={lightboxState}
            onClose={() => setLightboxState(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
