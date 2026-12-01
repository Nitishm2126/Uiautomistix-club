import { motion } from 'framer-motion'
import { BellOff, Calendar, Clock, MapPin, ExternalLink, Megaphone } from 'lucide-react'
import { announcement } from '../data/announcement'
import { revealUp } from '../components/motion'

function EmptyAnnouncement() {
  return (
    <motion.div
      {...revealUp(0)}
      className="surface-card flex flex-col sm:flex-row items-center sm:items-center gap-3.5 sm:gap-4 p-4 sm:px-5 sm:py-4 text-center sm:text-left"
    >
      <div className="w-10 h-10 rounded-lg bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
        <BellOff size={18} color="#F64124" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p
          className="text-sm sm:text-[0.95rem] font-semibold text-white/90"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          No upcoming announcements at the moment.
        </p>
        <p className="text-xs sm:text-[0.8125rem] text-white/55 mt-0.5">
          Check back soon for events and updates from the club.
        </p>
      </div>
    </motion.div>
  )
}

function DetailRow({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-[#F64124]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={14} color="#F64124" strokeWidth={2} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45 leading-none mb-1">
          {label}
        </p>
        <p className="text-sm font-medium text-white/85 leading-snug">{value}</p>
      </div>
    </div>
  )
}

function AnnouncementCard({ data }) {
  const hasPoster = Boolean(data.posterUrl)
  const hasRegLink = Boolean(data.registrationUrl)

  return (
    <motion.div
      {...revealUp(0)}
      className="surface-card overflow-hidden border-[#F64124]/25"
    >
      <div className="flex flex-col lg:flex-row">
        {hasPoster && (
          <div className="w-full max-w-[300px] mx-auto lg:mx-0 lg:w-72 xl:w-80 flex-shrink-0 bg-[#0A0A0A] overflow-hidden border-b lg:border-b-0 lg:border-r border-white/[0.08]">
            <div className="aspect-[3/4] w-full overflow-hidden">
              <img
                src={data.posterUrl}
                alt={`Event poster for ${data.title}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 p-5 sm:p-7 flex flex-col justify-center gap-4 min-w-0">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F64124]/10 border border-[#F64124]/25 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#F64124]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F64124] status-dot-pulse" aria-hidden="true" />
              Upcoming Event
            </span>
          </div>

          {data.title && (
            <h3 className="text-white font-bold">{data.title}</h3>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <DetailRow icon={Calendar} label="Date" value={data.date} />
            <DetailRow icon={Clock} label="Time" value={data.time} />
            <DetailRow icon={MapPin} label="Venue" value={data.venue} />
          </div>

          {data.description && (
            <p className="text-sm text-white/[0.68] leading-relaxed border-t border-white/[0.08] pt-3.5">
              {data.description}
            </p>
          )}

          {hasRegLink && (
            <div>
              <a
                href={data.registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Register for ${data.title || 'this event'} — opens Google Form in new tab`}
                className="btn-brand focus-ring"
              >
                <span>Register Now</span>
                <ExternalLink size={14} strokeWidth={2.2} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default function AnnouncementSection() {
  const isActive = announcement.isActive === true

  return (
    <section
      id="announcement"
      aria-label="Upcoming Announcements"
      className="bg-[#0A0A0A] py-6 sm:py-8 px-4 sm:px-6 border-t border-white/[0.06]"
    >
      <div className="container-site">
        <div className="flex items-center gap-2.5 mb-3.5">
          <Megaphone size={15} color="#F64124" strokeWidth={2} aria-hidden="true" />
          <h2
            className="text-xs font-semibold uppercase tracking-[0.12em] text-white/65"
            style={{ fontFamily: 'var(--font-heading)', fontSize: '0.75rem', lineHeight: 1 }}
          >
            Announcements
          </h2>
          <div className="flex-1 h-px bg-white/[0.08]" aria-hidden="true" />
        </div>

        {isActive ? (
          <AnnouncementCard data={announcement} />
        ) : (
          <EmptyAnnouncement />
        )}
      </div>
    </section>
  )
}
