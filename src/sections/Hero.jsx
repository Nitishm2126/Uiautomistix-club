import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Users } from 'lucide-react'
import { EASE_OUT } from '../components/motion'

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.34, delay, ease: EASE_OUT },
})

/* ============================================================
   CIRCUIT MARK VISUAL — Clean geometric brand graphic
   ============================================================ */
function CircuitVisual({ shouldReduceMotion }) {
  return (
    <div
      className="relative flex items-center justify-center select-none w-full max-w-[240px] sm:max-w-[310px] lg:max-w-[390px] aspect-square mx-auto"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 420 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full relative z-10"
      >
        <defs>
          <radialGradient id="center-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F64124" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#F64124" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Rings */}
        <circle cx="210" cy="210" r="188" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        <circle
          cx="210" cy="210" r="164"
          stroke="rgba(246,65,36,0.16)"
          strokeWidth="1"
          strokeDasharray="6 10"
        />
        <circle cx="210" cy="210" r="142" stroke="rgba(246,65,36,0.22)" strokeWidth="1.2" />
        <circle cx="210" cy="210" r="110" stroke="rgba(255,255,255,0.08)" strokeWidth="1.2" />
        <circle cx="210" cy="210" r="78" stroke="rgba(246,65,36,0.34)" strokeWidth="1.5" />

        {/* Center backdrop */}
        <circle cx="210" cy="210" r="58" fill="url(#center-grad)" />
        <circle cx="210" cy="210" r="58" stroke="rgba(246,65,36,0.55)" strokeWidth="1.5" />

        {/* Axis lines */}
        <line x1="210" y1="150" x2="210" y2="46" stroke="rgba(246,65,36,0.35)" strokeWidth="1.2" />
        <line x1="210" y1="270" x2="210" y2="374" stroke="rgba(246,65,36,0.22)" strokeWidth="1.2" />
        <line x1="150" y1="210" x2="46" y2="210" stroke="rgba(246,65,36,0.22)" strokeWidth="1.2" />
        <line x1="270" y1="210" x2="374" y2="210" stroke="rgba(246,65,36,0.35)" strokeWidth="1.2" />

        {/* Corner traces */}
        <path d="M 280 46 L 312 46 L 312 78" stroke="rgba(246,65,36,0.3)" strokeWidth="1.2" fill="none" />
        <path d="M 140 374 L 108 374 L 108 342" stroke="rgba(246,65,36,0.3)" strokeWidth="1.2" fill="none" />
        <path d="M 140 46 L 108 46 L 108 78" stroke="rgba(255,255,255,0.12)" strokeWidth="1" fill="none" />
        <path d="M 280 374 L 312 374 L 312 342" stroke="rgba(255,255,255,0.12)" strokeWidth="1" fill="none" />

        {/* Nodes */}
        <circle cx="210" cy="100" r="3.5" fill="#F64124" />
        <circle cx="210" cy="320" r="3.5" fill="#F64124" />
        <circle cx="100" cy="210" r="3.5" fill="#F64124" />
        <circle cx="320" cy="210" r="3.5" fill="#F64124" />

        <rect x="308" y="42" width="7" height="7" rx="1.5" fill="rgba(246,65,36,0.55)" />
        <rect x="105" y="371" width="7" height="7" rx="1.5" fill="rgba(246,65,36,0.55)" />

        {/* Single restrained scan arc */}
        {!shouldReduceMotion && (
          <circle
            cx="210" cy="210" r="142"
            stroke="#F64124"
            strokeWidth="2"
            strokeDasharray="48 850"
            strokeOpacity="0.85"
            strokeLinecap="round"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 210 210"
              to="360 210 210"
              dur="12s"
              repeatCount="indefinite"
            />
          </circle>
        )}
      </svg>

      {/* Center club badge */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[76px] h-[76px] sm:w-[92px] sm:h-[92px] rounded-full bg-white border-2 border-[#F64124] flex items-center justify-center overflow-hidden z-20 p-1.5"
        style={{ boxShadow: '0 8px 28px rgba(0, 0, 0, 0.5)' }}
      >
        <img
          src="/assets/logo/logo.png"
          alt="Sairam UiAutomistix Club official logo"
          width={92}
          height={92}
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-contain"
          onError={(e) => {
            if (!e.currentTarget.dataset.fallbackTried) {
              e.currentTarget.dataset.fallbackTried = 'true'
              e.currentTarget.src = '/assets/logo/logo.jpg'
            } else {
              e.currentTarget.style.display = 'none'
            }
          }}
        />
      </div>
    </div>
  )
}

function CTAButton({ label, href, variant = 'primary', icon: Icon }) {
  function handleClick(e) {
    e.preventDefault()
    const id = href.replace('#', '')
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <a
      href={href}
      onClick={handleClick}
      className={`${variant === 'primary' ? 'btn-brand' : 'btn-ghost'} focus-ring`}
    >
      {variant !== 'primary' && Icon && <Icon size={16} strokeWidth={2} aria-hidden="true" />}
      <span>{label}</span>
      {variant === 'primary' && Icon && <Icon size={16} strokeWidth={2} aria-hidden="true" />}
    </a>
  )
}

function FeatureChip({ label }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 bg-[#131313] border border-white/[0.08] text-xs font-medium text-white/[0.72] select-none">
      <span className="w-1.5 h-1.5 rounded-full bg-[#F64124] flex-shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}

export default function Hero() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <section
      id="home"
      aria-label="Hero — Sairam UiAutomistix Club"
      className="relative min-h-[100svh] flex items-center overflow-hidden bg-[#0A0A0A]"
    >
      {/* Subtle architectural grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)
          `,
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 45%, #000 40%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 45%, #000 40%, transparent 100%)',
        }}
      />

      <div
        className="relative z-10 w-full mx-auto px-4 sm:px-6 pt-24 pb-10 sm:pt-28 sm:pb-12 lg:py-24"
        style={{ maxWidth: 'var(--container-max)' }}
      >
        <div className="flex flex-col-reverse lg:flex-row items-center justify-between gap-8 sm:gap-10 lg:gap-12">
          {/* LEFT — Text content */}
          <div className="flex-1 w-full flex flex-col items-start text-left max-w-[600px]">
            <motion.div {...fadeUp(0)} className="mb-4">
              <div className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 bg-[#F64124]/10 border border-[#F64124]/25 select-none">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#F64124] flex-shrink-0 status-dot-pulse"
                  aria-hidden="true"
                />
                <span className="text-[#F64124] text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em]">
                  College Automation Club · Sairam
                </span>
              </div>
            </motion.div>

            <motion.h1 {...fadeUp(0.05)} className="text-white font-bold mb-3">
              Sairam{' '}
              <span className="text-[#F64124] block sm:inline">UiAutomistix</span>{' '}
              <span className="text-white/90">Club</span>
            </motion.h1>

            <motion.p
              {...fadeUp(0.09)}
              className="text-white/75 font-semibold tracking-[0.02em] mb-3.5"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1rem, 1.8vw, 1.25rem)',
              }}
            >
              Innovate. Automate. Elevate.
            </motion.p>

            <motion.p
              {...fadeUp(0.13)}
              className="text-white/[0.68] leading-relaxed max-w-[510px] mb-6"
              style={{ fontSize: 'clamp(0.92rem, 1.4vw, 1.02rem)' }}
            >
              A student-driven community at Sairam Institute, focused on robotics, RPA, and intelligent automation. We learn together, build real projects, and prepare for a technology-first future.
            </motion.p>

            <motion.div
              {...fadeUp(0.17)}
              className="flex flex-wrap items-center gap-3 w-full mb-6"
            >
              <CTAButton
                label="Explore Activities"
                href="#activities"
                variant="primary"
                icon={ArrowRight}
              />
              <CTAButton
                label="Join Us"
                href="#join-us"
                variant="outline"
                icon={Users}
              />
            </motion.div>

            <motion.div
              {...fadeUp(0.21)}
              className="flex flex-wrap items-center gap-2 w-full"
            >
              <FeatureChip label="Student-led Club" />
              <FeatureChip label="Automation & RPA" />
              <FeatureChip label="Robotics & Innovation" />
            </motion.div>
          </div>

          {/* RIGHT — Geometric circuit mark */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.36, delay: 0.06, ease: EASE_OUT }}
            className="flex-shrink-0 w-full lg:w-auto flex items-center justify-center"
          >
            <CircuitVisual shouldReduceMotion={shouldReduceMotion} />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
