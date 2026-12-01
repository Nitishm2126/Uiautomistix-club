import { motion } from 'framer-motion'
import { Calendar, Clock, MapPin, ExternalLink, CalendarDays, Bot } from 'lucide-react'
import { events } from '../data/events'
import SectionHeader from '../components/SectionHeader'
import { revealUp, staggerDelay } from '../components/motion'

function EmptyEvents() {
  return (
    <motion.div
      {...revealUp(0)}
      className="surface-card flex flex-col sm:flex-row items-center gap-4 p-5 sm:p-6 text-center sm:text-left max-w-[640px]"
    >
      <div className="w-11 h-11 rounded-xl bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
        <CalendarDays size={20} color="#F64124" strokeWidth={1.8} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <h3 className="text-white font-semibold text-base sm:text-[1.0625rem]">
          Stay tuned for upcoming events, workshops, hackathons and activities.
        </h3>
        <p className="text-sm text-white/55 mt-1">
          No events to display at the moment.
        </p>
      </div>
    </motion.div>
  )
}

function PosterPlaceholder() {
  return (
    <div
      className="w-full flex flex-col items-center justify-center bg-[#0A0A0A] border-b border-white/[0.06]"
      style={{ aspectRatio: '16/10' }}
    >
      <Bot size={32} color="#F64124" strokeWidth={1.3} className="mb-1.5 opacity-70" aria-hidden="true" />
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40">
        Sairam UiAutomistix Club
      </span>
    </div>
  )
}

function EventCard({ event, index }) {
  const isUpcoming = event.status === 'upcoming'
  const hasPoster = Boolean(event.posterUrl)
  const hasRegUrl = Boolean(event.registrationUrl)

  return (
    <motion.article
      {...revealUp(staggerDelay(index, 0.04))}
      className="surface-card-interactive flex flex-col h-full overflow-hidden"
      style={{ opacity: isUpcoming ? 1 : 0.8 }}
    >
      <div className="relative overflow-hidden flex-shrink-0">
        {hasPoster ? (
          <div className="relative overflow-hidden bg-[#0A0A0A]" style={{ aspectRatio: '16/10' }}>
            <img
              src={event.posterUrl}
              alt={`Poster for ${event.title}`}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
                const fallback = e.currentTarget.parentElement?.querySelector('.fallback-placeholder')
                if (fallback) fallback.style.display = 'flex'
              }}
            />
            <div className="fallback-placeholder hidden absolute inset-0">
              <PosterPlaceholder />
            </div>
          </div>
        ) : (
          <PosterPlaceholder />
        )}

        <div className="absolute top-3 right-3 z-10">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.06em]"
            style={{
              backgroundColor: isUpcoming ? 'rgba(246, 65, 36, 0.16)' : 'rgba(10, 10, 10, 0.8)',
              border: isUpcoming
                ? '1px solid rgba(246, 65, 36, 0.35)'
                : '1px solid rgba(255, 255, 255, 0.14)',
              color: isUpcoming ? '#F64124' : 'rgba(255, 255, 255, 0.72)',
            }}
          >
            {isUpcoming && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#F64124] status-dot-pulse" aria-hidden="true" />
            )}
            {event.status}
          </span>
        </div>
      </div>

      <div className="flex-1 p-5 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-2.5">
          <h4 className="text-white font-semibold">{event.title}</h4>

          <div className="flex flex-col gap-1.5 text-xs text-white/60">
            {event.date && (
              <div className="flex items-center gap-2">
                <Calendar size={13} className="text-[#F64124] flex-shrink-0" aria-hidden="true" />
                <span>{event.date}</span>
              </div>
            )}
            {event.time && (
              <div className="flex items-center gap-2">
                <Clock size={13} className="text-[#F64124] flex-shrink-0" aria-hidden="true" />
                <span>{event.time}</span>
              </div>
            )}
            {event.venue && (
              <div className="flex items-center gap-2">
                <MapPin size={13} className="text-[#F64124] flex-shrink-0" aria-hidden="true" />
                <span>{event.venue}</span>
              </div>
            )}
          </div>

          {event.description && (
            <p className="text-sm text-white/[0.66] leading-relaxed mt-1">
              {event.description}
            </p>
          )}
        </div>

        {isUpcoming && hasRegUrl && (
          <a
            href={event.registrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-brand w-full focus-ring"
          >
            <span>Register Now</span>
            <ExternalLink size={13} strokeWidth={2.2} aria-hidden="true" />
          </a>
        )}
      </div>
    </motion.article>
  )
}

export default function EventsSection() {
  const hasEvents = events.length > 0

  return (
    <section
      id="events"
      aria-labelledby="events-heading"
      className="section-shell bg-[#0E0E0E] border-t border-white/[0.06]"
    >
      <div className="container-site">
        <SectionHeader
          eyebrow="Get Involved"
          title="Events"
          subtitle="Workshops, hackathons, and technical sessions hosted by the club."
          headingId="events-heading"
        />

        {hasEvents ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {events.map((event, idx) => (
              <EventCard key={event.id || idx} event={event} index={idx} />
            ))}
          </div>
        ) : (
          <EmptyEvents />
        )}
      </div>
    </section>
  )
}
