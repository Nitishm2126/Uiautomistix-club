import { motion } from 'framer-motion'
import { ExternalLink } from 'lucide-react'
import { officeBearers } from '../data/officeBearers'
import { revealUp, staggerDelay } from '../components/motion'

function LinkedinIcon({ size = 15, color = '#0077B5' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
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

function OfficeBearerCard({ member, index }) {
  return (
    <motion.article
      {...revealUp(staggerDelay(index, 0.04))}
      aria-label={`${member.name}, ${member.designation}`}
      className="surface-card-interactive flex flex-col items-center text-center p-4 sm:p-5 h-full"
    >
      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-0.5 bg-[#F64124]/40 mb-3.5 flex-shrink-0">
        <div className="w-full h-full rounded-full overflow-hidden bg-[#141414]">
          <img
            src={member.imageUrl}
            alt={`Photo of ${member.name}, ${member.designation}`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover block"
            style={{ objectPosition: member.photoPosition || 'center top' }}
            onError={(e) => {
              e.currentTarget.onerror = null
              e.currentTarget.src = '/assets/team/magic-avatar.svg'
            }}
          />
        </div>
      </div>

      <span className="inline-block text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.09em] text-[#F64124] bg-[#F64124]/10 border border-[#F64124]/25 rounded-full px-2.5 py-0.5 mb-2">
        {member.designation}
      </span>

      <h4 className="text-white font-semibold mb-3 leading-snug">
        {member.name}
      </h4>

      <a
        href={member.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${member.name} on LinkedIn`}
        className="link-pill mt-auto focus-ring"
      >
        <LinkedinIcon size={14} color="#38bdf8" />
        <span>LinkedIn</span>
        <ExternalLink size={11} className="opacity-60" aria-hidden="true" />
      </a>
    </motion.article>
  )
}

export default function OfficeBearers() {
  return (
    <div id="office-bearers" aria-labelledby="office-bearers-heading">
      <motion.div {...revealUp(0)} className="mb-5">
        <div className="flex items-center gap-2.5 mb-1.5">
          <span className="w-1 h-4 rounded-full bg-[#F64124] flex-shrink-0" aria-hidden="true" />
          <h3 id="office-bearers-heading" className="text-white font-semibold">
            Office Bearers
          </h3>
        </div>
        <p className="text-sm text-white/60 max-w-[560px]">
          Executive leaders directing strategic vision, operations, and initiatives.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {officeBearers.map((member, i) => (
          <OfficeBearerCard key={member.id} member={member} index={i} />
        ))}
      </div>
    </div>
  )
}
