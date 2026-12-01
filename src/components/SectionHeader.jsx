import { motion } from 'framer-motion'
import { revealUp } from './motion'

/**
 * SectionHeader — Shared section heading system across the public website
 * Ensures consistent eyebrow, title scale, weight, and spacing.
 */
export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  headingId,
  align = 'left',
  className = '',
}) {
  const isCenter = align === 'center'

  return (
    <motion.div
      {...revealUp(0)}
      className={`${isCenter ? 'text-center mx-auto' : 'text-left'} mb-8 sm:mb-10 ${className}`}
    >
      <div
        className={`flex items-center gap-2.5 mb-2.5 ${
          isCenter ? 'justify-center' : 'justify-start'
        }`}
      >
        <span
          className="inline-block w-6 h-[2px] rounded-full bg-[#F64124] flex-shrink-0"
          aria-hidden="true"
        />
        <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-[#F64124]">
          {eyebrow}
        </span>
      </div>

      <h2
        id={headingId}
        className="text-white font-bold tracking-[-0.025em]"
      >
        {title}
      </h2>

      {subtitle && (
        <p
          className={`mt-2.5 text-[0.9375rem] sm:text-base text-white/[0.66] leading-relaxed max-w-[560px] ${
            isCenter ? 'mx-auto' : ''
          }`}
        >
          {subtitle}
        </p>
      )}
    </motion.div>
  )
}
