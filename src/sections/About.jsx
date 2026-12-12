import { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useInView, useReducedMotion } from 'framer-motion'
import {
  Eye,
  Target,
  CheckCircle2,
  Bot,
  Layers,
  Zap,
  Trophy,
  ExternalLink,
  X,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react'
import SectionHeader from '../components/SectionHeader'
import MediaFrame from '../components/MediaFrame'
import { EASE_OUT, VIEWPORT_ONCE, revealUp, staggerDelay } from '../components/motion'
import { getPublicRecognition } from '../services/recognitionService'
import {
  DEFAULT_RECOGNITION_SETTINGS,
  LEGACY_RECOGNITION_ENTRIES,
} from '../data/legacyRecognitionMigration'

const VISION_TEXT =
  'To empower students to explore and master automation technologies through UiPath, fostering innovative thinking and practical problem-solving in real-world processes. We aim to create a community where automation drives efficiency, creativity, and positive impact across industries and society.'

const MISSION_POINTS = [
  {
    icon: Bot,
    text: 'To provide students with hands-on experience in RPA and UiPath, enabling them to design and implement intelligent automation solutions.',
  },
  {
    icon: Layers,
    text: 'To develop teamwork, technical skills, and leadership through mentor-led workshops and projects.',
  },
  {
    icon: Zap,
    text: 'To inspire innovation and a passion for automation by organizing events, hackathons, and training programs.',
  },
  {
    icon: Target,
    text: 'To create solutions that enhance productivity, optimize workflows, and contribute to societal and industrial growth.',
  },
]

const OBJECTIVES = [
  'To equip students with industry-ready skills in UiPath and automation technologies.',
  'To encourage participation in automation challenges, competitions, and Techfest\u2019s to foster excellence.',
  'To promote awareness of RPA among young minds and inspire them to leverage automation for positive change.',
  'To support the development of innovative automation projects addressing business and societal challenges.',
]

const TIMELINE_STAGGER = 0.08

/**
 * ChampionsTimeline — Sequential scroll-triggered reveal for the Global Champions.
 * Uses a single IntersectionObserver (once: true) on the timeline container so all
 * entries, markers, and connecting line segments cascade cleanly without layout shifts.
 */
function ChampionsTimeline({ champions = [] }) {
  const timelineRef = useRef(null)
  const isInView = useInView(timelineRef, { once: true, amount: 0.2 })
  const shouldReduceMotion = useReducedMotion()
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const offsetY = shouldReduceMotion ? 0 : isMobile ? 10 : 14

  if (champions.length === 0) {
    return (
      <p className="text-sm text-white/50 py-3">
        No champion entries available yet.
      </p>
    )
  }

  return (
    <ol
      ref={timelineRef}
      aria-label="Student Developer Champions Timeline"
      className="flex flex-col"
    >
      {champions.map((champ, idx) => {
        const isFirst = idx === 0
        const isLast = idx === champions.length - 1
        const nextChamp = champions[idx + 1]
        const showSeparator = idx < champions.length - 1 && !champ.current && !nextChamp?.current
        const entryDelay = shouldReduceMotion
          ? 0
          : idx * TIMELINE_STAGGER + (champ.current ? 0.03 : 0)
        const entryDuration = shouldReduceMotion ? 0.2 : champ.current ? 0.44 : 0.38

        return (
          <li
            key={champ.id || `${champ.year}-${champ.name}`}
            className={`relative flex items-center gap-2.5 sm:gap-3 px-2.5 sm:px-3 min-h-[58px] sm:h-12 ${
              showSeparator ? 'border-b border-white/[0.07]' : ''
            }`}
          >
            {/* Restrained highlight background for the 5th (current) champion */}
            {champ.current && (
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-[#F64124]/[0.09] border border-[#F64124]/35 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                transition={{
                  duration: entryDuration,
                  delay: entryDelay,
                  ease: EASE_OUT,
                }}
              />
            )}

            {/* Vertical connecting line + circular marker */}
            <span
              className="relative w-5 flex-shrink-0 self-stretch flex items-center justify-center"
              aria-hidden="true"
            >
              {!isFirst && (
                <motion.span
                  className="absolute top-0 bottom-1/2 left-1/2 w-[1.5px] bg-[#F64124]/45"
                  style={{ transformOrigin: 'top center' }}
                  initial={{
                    transform: shouldReduceMotion
                      ? 'translateX(-50%) scaleY(1)'
                      : 'translateX(-50%) scaleY(0)',
                    opacity: shouldReduceMotion ? 0 : 1,
                  }}
                  animate={
                    isInView
                      ? { transform: 'translateX(-50%) scaleY(1)', opacity: 1 }
                      : {
                          transform: shouldReduceMotion
                            ? 'translateX(-50%) scaleY(1)'
                            : 'translateX(-50%) scaleY(0)',
                          opacity: shouldReduceMotion ? 0 : 1,
                        }
                  }
                  transition={{
                    duration: shouldReduceMotion ? 0.2 : 0.16,
                    delay: shouldReduceMotion ? 0 : Math.max(0, entryDelay - 0.03),
                    ease: EASE_OUT,
                  }}
                />
              )}

              {!isLast && (
                <motion.span
                  className="absolute top-1/2 bottom-0 left-1/2 w-[1.5px] bg-[#F64124]/45"
                  style={{ transformOrigin: 'top center' }}
                  initial={{
                    transform: shouldReduceMotion
                      ? 'translateX(-50%) scaleY(1)'
                      : 'translateX(-50%) scaleY(0)',
                    opacity: shouldReduceMotion ? 0 : 1,
                  }}
                  animate={
                    isInView
                      ? { transform: 'translateX(-50%) scaleY(1)', opacity: 1 }
                      : {
                          transform: shouldReduceMotion
                            ? 'translateX(-50%) scaleY(1)'
                            : 'translateX(-50%) scaleY(0)',
                          opacity: shouldReduceMotion ? 0 : 1,
                        }
                  }
                  transition={{
                    duration: shouldReduceMotion ? 0.2 : 0.16,
                    delay: shouldReduceMotion ? 0 : entryDelay + 0.04,
                    ease: EASE_OUT,
                  }}
                />
              )}

              <motion.span
                className={
                  champ.current
                    ? 'relative z-10 w-3 h-3 rounded-full bg-[#F64124] ring-4 ring-[#F64124]/20'
                    : 'relative z-10 w-2.5 h-2.5 rounded-full bg-[#0B0B0B] border-2 border-[#F64124]'
                }
                initial={{
                  opacity: 0,
                  transform: shouldReduceMotion ? 'scale(1)' : 'scale(0.65)',
                }}
                animate={
                  isInView
                    ? { opacity: 1, transform: 'scale(1)' }
                    : {
                        opacity: 0,
                        transform: shouldReduceMotion ? 'scale(1)' : 'scale(0.65)',
                      }
                }
                transition={{
                  duration: shouldReduceMotion ? 0.2 : champ.current ? 0.42 : 0.35,
                  delay: entryDelay,
                  ease: EASE_OUT,
                }}
              />
            </span>

            {/* Year & Name reveal */}
            <motion.div
              className="relative z-10 flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-5"
              initial={{
                opacity: 0,
                transform: `translateY(${offsetY}px)`,
              }}
              animate={
                isInView
                  ? { opacity: 1, transform: 'translateY(0px)' }
                  : { opacity: 0, transform: `translateY(${offsetY}px)` }
              }
              transition={{
                duration: entryDuration,
                delay: entryDelay,
                ease: EASE_OUT,
              }}
            >
              <span
                className={`text-[11px] sm:text-[0.8125rem] font-medium tabular-nums whitespace-nowrap sm:w-[104px] flex-shrink-0 ${
                  champ.current ? 'text-[#F64124]' : 'text-white/[0.58]'
                }`}
              >
                {champ.year}
              </span>

              <span
                className={`text-[0.9rem] sm:text-[0.95rem] font-semibold truncate ${
                  champ.current ? 'text-white' : 'text-white/90'
                }`}
              >
                {champ.name}
              </span>
            </motion.div>

            {/* CURRENT label on fifth entry */}
            {champ.current && (
              <motion.span
                className="relative z-10 flex-shrink-0 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-[0.09em] text-[#F64124] bg-[#F64124]/15 border border-[#F64124]/30"
                initial={{
                  opacity: 0,
                  transform: shouldReduceMotion ? 'translateY(0px)' : 'translateY(6px)',
                }}
                animate={
                  isInView
                    ? { opacity: 1, transform: 'translateY(0px)' }
                    : {
                        opacity: 0,
                        transform: shouldReduceMotion ? 'translateY(0px)' : 'translateY(6px)',
                      }
                }
                transition={{
                  duration: shouldReduceMotion ? 0.2 : 0.36,
                  delay: shouldReduceMotion ? 0 : entryDelay + 0.07,
                  ease: EASE_OUT,
                }}
              >
                CURRENT
              </motion.span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export default function AboutSection() {
  const [isPosterModalOpen, setIsPosterModalOpen] = useState(false)
  const [recognitionLoading, setRecognitionLoading] = useState(true)
  const [recognitionStatus, setRecognitionStatus] = useState('loading')
  const [recognitionSettings, setRecognitionSettings] = useState(DEFAULT_RECOGNITION_SETTINGS)
  const [recognitionEntries, setRecognitionEntries] = useState(LEGACY_RECOGNITION_ENTRIES)

  useEffect(() => {
    let active = true

    async function fetchRecognition() {
      setRecognitionLoading(true)
      const res = await getPublicRecognition()
      if (!active) return

      setRecognitionStatus(res.status)
      if (res.status === 'published' || res.status === 'fallback') {
        setRecognitionSettings(res.settings || DEFAULT_RECOGNITION_SETTINGS)
        setRecognitionEntries(res.entries || [])
      } else {
        setRecognitionSettings(null)
        setRecognitionEntries([])
      }
      setRecognitionLoading(false)
    }

    fetchRecognition()
    return () => {
      active = false
    }
  }, [])

  const mappedChampions = (recognitionEntries || []).map((item) => ({
    id: item.id,
    name: item.student_name,
    year: item.academic_year,
    current: Boolean(item.is_current),
  }))

  const activeHeading = recognitionSettings?.heading || DEFAULT_RECOGNITION_SETTINGS.heading
  const activeEyebrow =
    (recognitionSettings?.eyebrow || DEFAULT_RECOGNITION_SETTINGS.eyebrow).toUpperCase()
  const activeDescription =
    recognitionSettings?.description ?? DEFAULT_RECOGNITION_SETTINGS.description
  const activePosterUrl = recognitionSettings?.poster_url || ''
  const showGlobalRecognition = recognitionStatus !== 'unpublished'

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') setIsPosterModalOpen(false)
  }, [])

  useEffect(() => {
    if (!isPosterModalOpen) return
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [isPosterModalOpen, handleKeyDown])

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="section-shell bg-[#0E0E0E] border-t border-white/[0.06]"
    >
      <div className="container-site">
        <SectionHeader
          eyebrow="Discover Our Purpose"
          title="About The Club"
          headingId="about-heading"
        />

        <div className="flex flex-col gap-5 sm:gap-6">
          {/* ── VISION ──────────────────────────────────── */}
          <motion.div
            {...revealUp(0)}
            className="surface-card relative overflow-hidden p-5 sm:p-7"
          >
            <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-start">
              <div className="flex items-center gap-3.5 md:w-52 flex-shrink-0">
                <div className="w-11 h-11 rounded-xl bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
                  <Eye size={22} color="#F64124" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="text-white font-semibold">Vision</h3>
              </div>

              <p className="text-[0.9375rem] sm:text-base leading-[1.7] text-white/[0.74] flex-1 min-w-0">
                {VISION_TEXT}
              </p>
            </div>
          </motion.div>

          {/* ── MISSION & OBJECTIVES ROW ────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-stretch">
            {/* Mission */}
            <motion.div
              {...revealUp(0.04)}
              className="surface-card p-5 sm:p-7 flex flex-col"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
                  <Target size={19} color="#F64124" strokeWidth={1.85} aria-hidden="true" />
                </div>
                <h3 className="text-white font-semibold">Mission</h3>
              </div>

              <ul className="flex flex-col gap-2.5 flex-1">
                {MISSION_POINTS.map((item, index) => {
                  const Icon = item.icon
                  return (
                    <motion.li
                      key={index}
                      {...revealUp(staggerDelay(index, 0.03))}
                      className="flex items-start gap-3 rounded-xl bg-white/[0.02] border border-white/[0.06] p-3.5 sm:p-4"
                    >
                      <Icon
                        size={17}
                        color="#F64124"
                        strokeWidth={1.8}
                        className="flex-shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="text-sm leading-relaxed text-white/[0.72] flex-1 min-w-0">
                        {item.text}
                      </p>
                    </motion.li>
                  )
                })}
              </ul>
            </motion.div>

            {/* Objectives */}
            <motion.div
              {...revealUp(0.08)}
              className="surface-card p-5 sm:p-7 flex flex-col"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 size={19} color="#F64124" strokeWidth={1.85} aria-hidden="true" />
                </div>
                <h3 className="text-white font-semibold">Objectives</h3>
              </div>

              <ol className="flex flex-col gap-2.5 flex-1">
                {OBJECTIVES.map((text, index) => (
                  <motion.li
                    key={index}
                    {...revealUp(staggerDelay(index, 0.03))}
                    className="flex items-start gap-3 rounded-xl bg-white/[0.02] border border-white/[0.06] p-3.5 sm:p-4"
                  >
                    <span
                      className="w-6 h-6 rounded-md bg-[#F64124]/12 border border-[#F64124]/25 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold text-[#F64124] tabular-nums"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {index + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-white/[0.72] flex-1 min-w-0">
                      {text}
                    </p>
                  </motion.li>
                ))}
              </ol>
            </motion.div>
          </div>

          {/* ── 5TH CONSECUTIVE YEAR ON THE GLOBAL STAGE ── */}
          {showGlobalRecognition && (
            <motion.article
              {...revealUp(0.06)}
              aria-labelledby="global-recognition-heading"
              className="relative overflow-hidden rounded-2xl border border-[#F64124]/30 p-4 sm:p-8 lg:p-10"
              style={{
                background:
                  'radial-gradient(ellipse 75% 65% at 12% 10%, rgba(246, 65, 36, 0.08) 0%, transparent 65%), #0B0B0B',
              }}
            >
              {recognitionLoading ? (
                <div className="min-h-[280px] flex flex-col items-center justify-center gap-3 text-white/60">
                  <Loader2 size={24} className="animate-spin text-[#F64124]" aria-hidden="true" />
                  <span className="text-xs tracking-wide uppercase">
                    Loading Global Recognition...
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_1px_minmax(300px,380px)] xl:grid-cols-[minmax(0,1fr)_1px_400px] gap-7 lg:gap-9 xl:gap-11 items-center">
                  {/* Left Column: Eyebrow, Heading, Description & Champions Timeline */}
                  <div className="min-w-0">
                    <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#F64124] mb-2.5">
                      {activeEyebrow}
                    </p>

                    <h3
                      id="global-recognition-heading"
                      className="text-white font-bold mb-3.5"
                      style={{
                        fontSize: 'clamp(1.45rem, 2.8vw, 2.15rem)',
                        lineHeight: 1.18,
                        letterSpacing: '-0.025em',
                      }}
                    >
                      {activeHeading}
                    </h3>

                    {activeDescription && (
                      <p className="text-sm sm:text-[0.95rem] leading-[1.7] text-white/[0.72] mb-6 max-w-[58ch]">
                        {activeDescription}
                      </p>
                    )}

                    {/* Champions Timeline */}
                    <ChampionsTimeline champions={mappedChampions} />
                  </div>

                  {/* Subtle Vertical Divider (Desktop) / Horizontal Divider (Mobile & Tablet) */}
                  <div
                    className="hidden lg:block w-px h-full min-h-[340px] bg-white/[0.08]"
                    aria-hidden="true"
                  />
                  <div className="lg:hidden h-px w-full bg-white/[0.08]" aria-hidden="true" />

                  {/* Right Column: Framed Global Stage Poster */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ duration: 0.35, delay: 0.08, ease: EASE_OUT }}
                    className="w-full max-w-[360px] lg:max-w-none mx-auto"
                  >
                    {activePosterUrl ? (
                      <button
                        type="button"
                        onClick={() => setIsPosterModalOpen(true)}
                        aria-label="Open UiPath Global Stage Poster in lightbox"
                        className="block w-full rounded-xl overflow-hidden border border-white/[0.12] bg-[#090909] p-2 sm:p-2.5 transition-colors duration-200 hover:border-[#F64124]/45 focus-ring active:scale-[0.99]"
                      >
                        <MediaFrame
                          src={activePosterUrl}
                          alt={`Student Developer Champions - ${activeHeading}`}
                          fit="contain"
                          className="w-full aspect-[724/1024]"
                          imgClassName="rounded-lg !w-full !h-full"
                        />
                      </button>
                    ) : (
                      <div className="w-full aspect-[724/1024] rounded-xl border border-white/[0.1] bg-[#090909] flex flex-col items-center justify-center gap-2 text-white/35 p-6 text-center">
                        <ImageIcon size={28} aria-hidden="true" />
                        <span className="text-xs">Recognition poster unavailable</span>
                      </div>
                    )}
                  </motion.div>
                </div>
              )}
            </motion.article>
          )}
        </div>
      </div>

      {/* ── Poster Lightbox Modal ── */}
      <AnimatePresence>
        {isPosterModalOpen && showGlobalRecognition && activePosterUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
            onClick={() => setIsPosterModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="poster-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="relative w-full max-w-[680px] max-h-[92dvh] bg-[#131313] border border-white/[0.12] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#161616] border-b border-white/[0.08] flex-shrink-0">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Trophy size={15} color="#F64124" className="flex-shrink-0" aria-hidden="true" />
                  <span
                    id="poster-modal-title"
                    className="text-xs sm:text-sm font-semibold text-white truncate"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    UiPath Global Stage Poster
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <a
                    href={activePosterUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open full resolution poster in new browser tab"
                    className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg bg-[#F64124]/15 border border-[#F64124]/30 text-xs font-semibold text-[#F64124] hover:bg-[#F64124]/25 transition-colors focus-ring whitespace-nowrap"
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    <span>Full Size</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setIsPosterModalOpen(false)}
                    aria-label="Close poster modal"
                    className="w-10 h-10 rounded-lg bg-white/[0.06] border border-white/[0.12] text-white hover:bg-[#F64124]/25 flex items-center justify-center transition-colors focus-ring"
                  >
                    <X size={17} strokeWidth={2.2} />
                  </button>
                </div>
              </div>

              {/* Stable Image Stage */}
              <div className="flex-shrink-0 w-full h-[clamp(260px,52dvh,500px)] bg-[#090909] p-2 sm:p-3 border-b border-white/[0.08] flex items-center justify-center">
                <MediaFrame
                  src={activePosterUrl}
                  alt={`Student Developer Champions - ${activeHeading}`}
                  fit="contain"
                  loading="eager"
                  className="w-full h-full"
                  imgClassName="rounded-lg !w-full !h-full"
                />
              </div>

              {/* Scrollable Description Area */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 text-left">
                <h4 className="text-white font-semibold mb-1.5">{activeHeading}</h4>
                {activeDescription && (
                  <p className="text-sm leading-relaxed text-white/[0.72]">{activeDescription}</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
