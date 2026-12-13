import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Cpu,
  Sparkles,
  Award,
  Play,
  Rocket,
  X,
  Calendar,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  AlertCircle,
} from 'lucide-react'
import { activities as staticActivities } from '../data/activities'
import { getPublishedActivities, isUpcomingActivity } from '../services/activitiesService'
import SectionHeader from '../components/SectionHeader'
import MediaFrame from '../components/MediaFrame'
import { EASE_OUT, revealUp, staggerDelay } from '../components/motion'

const ICON_MAP = {
  award: Award,
  sparkles: Sparkles,
  cpu: Cpu,
  rocket: Rocket,
  play: Play,
}

const getIconForActivity = (activity) => {
  if (activity?.icon && ICON_MAP[activity.icon]) {
    return ICON_MAP[activity.icon]
  }
  const lowerTitle = (activity?.title || '').toLowerCase()
  if (lowerTitle.includes('hack')) return Award
  if (lowerTitle.includes('verse') || lowerTitle.includes('summit')) return Sparkles
  if (lowerTitle.includes('pitch') || lowerTitle.includes('autonomix')) return Cpu
  if (lowerTitle.includes('automata')) return Rocket
  if (lowerTitle.includes('global') || lowerTitle.includes('stage') || lowerTitle.includes('champion')) return Award
  if (lowerTitle.includes('inauguration') || lowerTitle.includes('launchpad')) return Rocket
  if (lowerTitle.includes('ctrl') || lowerTitle.includes('agent')) return Cpu
  return Play
}

function formatFallbackDate(value) {
  if (!value) return ''
  const parsed = new Date(`${value}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-GB')
}

const EVENT_DETAILS = {
  "RPA SKILL-A-THON 2021": {
    title: "RPA SKILL-A-THON 2021",
    posters: [
      "/assets/events/rpa-skill-a-thon-2021-1.png",
      "/assets/events/rpa-skill-a-thon-2021-2.png",
      "/assets/events/rpa-skill-a-thon-2021-3.png",
      "/assets/events/rpa-skill-a-thon-2021-4.png",
    ],
    date: "21/12/2021 to 31/12/2021",
    description: [
      { text: "The " },
      { text: "Sairam UiAutomistix Club", bold: true },
      { text: " promoted learning and practical exposure in " },
      { text: "Robotic Process Automation (RPA), automation, teamwork, and innovation", bold: true },
      { text: ". The club participated in the " },
      { text: "RPA Skill-A-Thon 2021", bold: true },
      { text: ", conducted in association with " },
      { text: "UiPath Academic Alliance", bold: true },
      { text: " and hosted by " },
      { text: "ICT Academy", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "In " },
      { text: "Round 2", bold: true },
      { text: ", " },
      { text: "Sri Sairam Engineering College", bold: true },
      { text: " successfully secured " },
      { text: "Second Place among the Top 3 Institutions", bold: true },
      { text: ". The achievement was officially recognized with a " },
      { text: "Certificate of Recognition", bold: true },
      { text: ", encouraging students to develop technical knowledge, problem-solving skills, teamwork, and interest in emerging automation technologies." },
    ],
  },
  "UiVerse": {
    title: "UiVerse \u2013 Hands-on Workshop on AI and UiPath Studio",
    posters: [
      "/assets/events/uiverse-2024-1.png",
      "/assets/events/uiverse-2024-2.png",
    ],
    date: "25/09/2024",
    description: [
      { text: "Organized technical learning activities focused on " },
      { text: "Artificial Intelligence, Generative AI, automation, and document understanding", bold: true },
      { text: ". A major activity was " },
      { text: "\u201CUiVerse \u2013 Hands-on Workshop on AI, GenAI and Document Understanding.\u201D", bold: true },
      { text: "\n\n" },
      { text: "The workshop provided students with practical exposure through " },
      { text: "demonstrations, hands-on sessions, and interactive discussions", bold: true },
      { text: ". Students actively participated and gained knowledge about emerging AI technologies and their real-world applications. The event encouraged interaction and knowledge sharing among " },
      { text: "students, faculty members, and resource persons", bold: true },
      { text: ", enhancing students\u2019 technical awareness, practical skills, creativity, and interest in AI and automation." },
    ],
  },
  "INTRODUCTION TO UIPATH": {
    title: "INTRODUCTION TO UIPATH",
    posterUrl: "/assets/events/introduction-to-uipath-2025.png",
    date: "10/05/2025",
    description: [
      { text: "Sairam UiAutomistix", bold: true },
      { text: " focused on creating awareness about " },
      { text: "Robotic Process Automation (RPA)", bold: true },
      { text: " and " },
      { text: "UiPath technologies", bold: true },
      { text: " among students through learning-oriented sessions introducing automation concepts and opportunities in the RPA domain." },
      { text: "\n\n" },
      { text: "One of the key activities was an " },
      { text: "Introduction to UiPath", bold: true },
      { text: " session, hosted by " },
      { text: "UiAutomistix, Sri Sairam Engineering College", bold: true },
      { text: ", with participation from students and faculty members. The session helped students understand the basics of UiPath, its applications, and the role of automation in real-world processes. " },
      { text: "Speaker: Balamurugan S \u2013 CSE (Batch 2023\u20132027).", bold: true },
    ],
  },
  "AUTOMATION4SDG PITCHFEST": {
    title: "AUTOMATION4SDG PITCHFEST",
    posters: [
      "/assets/events/automation4sdg-pitchfest-2025-1.png",
      "/assets/events/automation4sdg-pitchfest-2025-2.png",
      "/assets/events/automation4sdg-pitchfest-2025-3.png",
    ],
    date: "15/09/2025",
    description: [
      { text: "Organized " },
      { text: "Automation4SDG Pitch Fest \u2013 \u201CTransforming Automation into Sustainable Solutions\u201D", bold: true },
      { text: " in association with the " },
      { text: "IEEE Education Society Madras Section", bold: true },
      { text: " and " },
      { text: "SEC IEEE EduSoc SB", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The event provided students with a platform to present innovative ideas connecting " },
      { text: "automation with Sustainable Development Goals (SDGs)", bold: true },
      { text: ". Students participated in team-based pitching and presented their solutions to a panel, encouraging " },
      { text: "innovation, problem-solving, communication, teamwork, and sustainable thinking", bold: true },
      { text: ". Participants received certificates in recognition of their performance, promoting the practical application of automation technologies for real-world and sustainability challenges." },
    ],
  },
  "AGENT HACK\u201925": {
    title: "AGENT HACK\u201925 (BANGALORE)",
    posters: [
      "/assets/events/agent-hack-2025-1.png",
      "/assets/events/agent-hack-2025-2.png",
    ],
    date: "16/10/2025",
    venue: "Kristu Jayanti University, Bangalore",
    description: [
      { text: "Agent Hack\u201925 \u2013 Bangalore", bold: true },
      { text: ", an " },
      { text: "8-hour National Hackathon on UiPath Agentic AI", bold: true },
      { text: ", was organized on " },
      { text: "16th October 2025", bold: true },
      { text: " by the " },
      { text: "Department of CSE, Kristu Jayanti University", bold: true },
      { text: ", in collaboration with " },
      { text: "UiPath", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The hackathon focused on building intelligent automation solutions using " },
      { text: "UiPath Agentic AI technologies", bold: true },
      { text: ". A team from " },
      { text: "UiAutomistix, Sri Sairam Engineering College", bold: true },
      { text: " actively participated, comprising " },
      { text: "Balamurugan S \u2013 III CSE (UiPath Student Developer Champion), Ganesh S \u2013 III CSE, and Mohammed Thaha \u2013 III CSE", bold: true },
      { text: ", gaining valuable exposure to advanced automation concepts, collaborative problem-solving, and national-level competition experience." },
    ],
  },
  "LETTER OF RECOMMENDATION – UIPATH STUDENT CHAMPION": {
    title: "LETTER OF RECOMMENDATION \u2013 UIPATH STUDENT CHAMPION",
    posterUrl: "/assets/events/lor-uipath-student-champion-2022.png",
    date: "13/06/2022",
    description: [
      { text: "Received a " },
      { text: "Letter of Recommendation for the UiPath Student Champion Program", bold: true },
      { text: " \u2014 recognized by " },
      { text: "Dr. Swagata Sarkar, Professor & HOD, Department of Artificial Intelligence & Data Science, Sri Sairam Engineering College", bold: true },
      { text: ", for " },
      { text: "academic excellence, technical involvement, leadership, and positive contributions", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The letter enthusiastically recommends " },
      { text: "Mr. Hemanth M.", bold: true },
      { text: " for his superior academic performance, active participation in technical events, and selection for the prestigious " },
      { text: "Innovations for Defence Excellence (iDEX) Innovate 4 Defence Internship", bold: true },
      { text: "." },
    ],
  },
  "AUTOMATION IN ACTION": {
    title: "AUTOMATION IN ACTION",
    posters: [
      "/assets/events/automation-in-action-2025-1.png",
      "/assets/events/automation-in-action-2025-2.png",
    ],
    date: "15/08/2025",
    venue: "Online Session",
    description: [
      { text: "Automation in Action \u2013 A UiPath Experience", bold: true },
      { text: ", an " },
      { text: "online session", bold: true },
      { text: " organized to introduce students to the fundamentals of " },
      { text: "Automation and Robotic Process Automation (RPA)", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The session provided insights into the " },
      { text: "real-world applications of automation", bold: true },
      { text: " through engaging discussions and demonstrations, helping participants understand how automation technologies streamline tasks and improve efficiency. To reinforce learning, a " },
      { text: "quiz competition", bold: true },
      { text: " was conducted at the end of the session to assess participants\u2019 understanding of automation concepts and encourage active engagement." },
    ],
  },
  "AUTONOMIX 2026": {
    title: "AUTONOMIX 2026",
    posters: [
      "/assets/events/autonomix-2026-1.png",
      "/assets/events/autonomix-2026-2.png",
    ],
    date: "17/04/2026",
    description: [
      { text: "During the academic year " },
      { text: "2026\u20132027", bold: true },
      { text: ", the " },
      { text: "Sairam UiAutomistix Club", bold: true },
      { text: " conducted technical learning activities to enhance students\u2019 understanding of " },
      { text: "Robotic Process Automation (RPA) and UiPath technologies", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The activity included an " },
      { text: "interactive technical session", bold: true },
      { text: " with students participating through " },
      { text: "hands-on laptop-based learning", bold: true },
      { text: ", providing exposure to automation concepts, demonstrations, and practical applications of UiPath. Students actively participated and gained a better understanding of how automation can simplify and improve real-world processes, encouraging " },
      { text: "technical learning, practical skills, problem-solving, and innovation", bold: true },
      { text: "." },
    ],
  },
  "SAIRAM AUTOMATA – FUTURE IN AUTOMATION": {
    title: "SAIRAM AUTOMATA \u2013 FUTURE IN AUTOMATION",
    posterUrl: "/assets/events/event%202026-1.jpg",
    date: "22/08/2026",
    description: [
      { text: "Sairam UiAutomistix Club", bold: true },
      { text: " organized " },
      { text: "\u201CSairam AUTOMATA \u2013 Future in Automation,\u201D", bold: true },
      { text: " an online technical session held via " },
      { text: "Google Meet on 22 August 2026", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The session featured " },
      { text: "Mr. H. Sallavudeen, Senior RPA Developer at BMW", bold: true },
      { text: ", who shared valuable insights into " },
      { text: "Robotic Process Automation, industry practices, emerging automation trends, and career opportunities", bold: true },
      { text: ". The interaction gave students direct exposure to industry perspectives and encouraged them to strengthen their " },
      { text: "technical skills, industry awareness, and interest in automation", bold: true },
      { text: "." },
    ],
  },
  "CLUB INAUGURATION & LAUNCHPAD": {
    title: "CLUB INAUGURATION & LAUNCHPAD",
    posterUrl: "/assets/events/club-inauguration-launchpad.jpg",
    date: "07/10/2026",
    venue: "SSR Hall, Sri Sairam Engineering College",
    description: [
      { text: "The " },
      { text: "Sairam UiAutomistix Club", bold: true },
      { text: " proudly inaugurated its journey with the " },
      { text: "Club Inauguration & Launchpad", bold: true },
      { text: ", marking a new chapter in " },
      { text: "learning, innovation, and automation", bold: true },
      { text: " at " },
      { text: "Sri Sairam Engineering College", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The event officially launched the club and introduced students to the exciting world of " },
      { text: "Artificial Intelligence and Robotic Process Automation", bold: true },
      { text: ". As part of the Launchpad initiative, a hands-on workshop titled " },
      { text: "\u201CYour First AI Agent\u201D", bold: true },
      { text: " was conducted to introduce students to " },
      { text: "Agentic AI", bold: true },
      { text: " and demonstrate how intelligent agents can automate tasks and solve real-world problems." },
      { text: "\n\n" },
      { text: "The initiative encouraged students to " },
      { text: "explore emerging technologies, develop practical skills, and begin their journey towards building innovative AI-powered solutions", bold: true },
      { text: "." },
    ],
  },
  "CTRL + AI 1.0 — UNLEASH YOUR AGENTS": {
    title: "CTRL + AI 1.0 \u2014 UNLEASH YOUR AGENTS",
    posterUrl: "/assets/events/ctrl-ai-unleash-your-agents.jpg",
    date: "09/10/2026",
    venue: "Alpha Hall, Sri Sairam Engineering College",
    description: [
      { text: "The " },
      { text: "Sairam UiAutomistix Club", bold: true },
      { text: " organized " },
      { text: "CTRL + AI 1.0 \u2014 Unleash Your Agents", bold: true },
      { text: ", an intensive " },
      { text: "six-hour Agentic AI challenge", bold: true },
      { text: " designed to encourage innovation, creativity, and hands-on learning among students." },
      { text: "\n\n" },
      { text: "Held on " },
      { text: "9 October 2026 at Alpha Hall, Sri Sairam Engineering College", bold: true },
      { text: ", the event provided participants with an opportunity to explore the power of " },
      { text: "Artificial Intelligence", bold: true },
      { text: " and develop " },
      { text: "intelligent AI agents through practical challenges", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The six-hour challenge encouraged students to apply their technical knowledge, experiment with AI-driven solutions, strengthen their problem-solving abilities, and gain practical exposure to the emerging field of " },
      { text: "Agentic AI", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The event fostered collaboration, technical exploration, and innovation, inspiring students to move beyond traditional AI applications and discover the potential of " },
      { text: "autonomous intelligent agents", bold: true },
      { text: "." },
    ],
  },
  "5th Consecutive Year on the Global Stage!": {
    title: "5th Consecutive Year on the Global Stage!",
    posterUrl: "/assets/events/global-stage-champions.jpg",
    date: "Academic Year 2026 - 2027",
    description: [
      { text: "Our " },
      { text: "Student Developer Champions", bold: true },
      { text: " continue to shine on the global stage through the " },
      { text: "UiPath Community", bold: true },
      { text: ", showcasing excellence in " },
      { text: "automation, innovation, and technology", bold: true },
      { text: " for the " },
      { text: "fifth consecutive year", bold: true },
      { text: "." },
    ],
  },
}

const normalizeKey = (str) =>
  (str || '')
    .toLowerCase()
    .replace(/[—–-]/g, '-')
    .replace(/[^a-z0-9]/g, '')

const getEventDetail = (title) => {
  if (!title) return null
  if (EVENT_DETAILS[title]) return EVENT_DETAILS[title]
  const target = normalizeKey(title)
  for (const [key, val] of Object.entries(EVENT_DETAILS)) {
    if (normalizeKey(key) === target) return val
  }
  return null
}

const resolveActivityDetail = (activity) => {
  if (!activity) return null
  if (activity.fromSupabase) {
    const posters = Array.isArray(activity.image_urls) ? activity.image_urls.filter(Boolean) : []
    const segments =
      Array.isArray(activity.description_segments) && activity.description_segments.length > 0
        ? activity.description_segments
        : activity.description
        ? [{ text: activity.description }]
        : []
    const dateText = activity.date_label || formatFallbackDate(activity.activity_date)
    const hasContent =
      posters.length > 0 ||
      segments.length > 0 ||
      Boolean(dateText) ||
      Boolean(activity.venue) ||
      Boolean(activity.external_url) ||
      Boolean(activity.registration_url)
    if (!hasContent) return null
    return {
      title: activity.detail_title || activity.title,
      posters,
      date: dateText,
      venue: activity.venue || '',
      description: segments,
      externalUrl: activity.external_url || '',
      registrationUrl: activity.registration_url || '',
      isUpcoming: isUpcomingActivity(activity),
    }
  }
  return getEventDetail(activity.title)
}

function EventPopup({ activity, onClose }) {
  const detail = resolveActivityDetail(activity)
  const images = detail?.posters?.length
    ? detail.posters
    : detail?.posterUrl
      ? [detail.posterUrl]
      : []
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
        if (e.key === 'ArrowLeft') setCurrentImageIdx((prev) => (prev - 1 + images.length) % images.length)
        if (e.key === 'ArrowRight') setCurrentImageIdx((prev) => (prev + 1) % images.length)
      }
    },
    [onClose, images.length]
  )

  useEffect(() => {
    if (!detail) return
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [handleKeyDown, detail])

  if (!detail) return null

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
        aria-labelledby="activity-modal-title"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="relative w-full max-w-[820px] max-h-[92dvh] bg-[#131313] border border-white/[0.12] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Header — Year, Counter & Close Button */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#161616] border-b border-white/[0.08] flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#F64124]/15 border border-[#F64124]/30 text-xs font-semibold uppercase tracking-[0.06em] text-[#F64124] tabular-nums flex-shrink-0">
              {activity.year}
            </span>
            {detail.isUpcoming && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F64124]/15 border border-[#F64124]/35 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#F64124] flex-shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F64124] status-dot-pulse" aria-hidden="true" />
                <span>Upcoming</span>
              </span>
            )}
            {images.length > 1 && (
              <span className="text-xs font-medium text-white/60 tabular-nums truncate">
                Photo {currentImageIdx + 1} of {images.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="w-10 h-10 rounded-lg bg-white/[0.06] border border-white/[0.12] text-white hover:bg-[#F64124]/25 flex items-center justify-center transition-colors focus-ring flex-shrink-0"
          >
            <X size={17} strokeWidth={2.2} />
          </button>
        </div>

        {/* Full-poster Image Viewer Stage (object-fit: contain preserves complete poster without cropping) */}
        {images.length > 0 && (
          <div className="flex-shrink-0 flex flex-col bg-[#090909] border-b border-white/[0.08] select-none">
            <div className="w-full h-[clamp(240px,48dvh,500px)] p-2 sm:p-3 flex items-center justify-center">
              <MediaFrame
                src={images[currentImageIdx]}
                alt={`Poster ${currentImageIdx + 1} for ${activity.title}`}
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
                  onClick={handlePrevImage}
                  aria-label="Previous photo"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.12] text-white hover:bg-[#F64124]/20 hover:border-[#F64124]/45 transition-colors focus-ring flex-shrink-0"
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
                        width: idx === currentImageIdx ? '20px' : '8px',
                        backgroundColor: idx === currentImageIdx ? '#F64124' : 'rgba(255,255,255,0.32)',
                      }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="Next photo"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.12] text-white hover:bg-[#F64124]/20 hover:border-[#F64124]/45 transition-colors focus-ring flex-shrink-0"
                >
                  <ChevronRight size={18} strokeWidth={2.2} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Independently Scrollable Description Area */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <h3
            id="activity-modal-title"
            className="text-white font-bold mb-3"
            style={{ fontSize: 'clamp(1.1rem, 2.4vw, 1.375rem)', lineHeight: 1.3 }}
          >
            {detail.title || activity.title}
          </h3>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            {detail.date && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F64124]/10 border border-[#F64124]/25 text-xs sm:text-[0.8125rem] font-semibold text-[#F64124]">
                <Calendar size={13} strokeWidth={2} aria-hidden="true" />
                <span>{detail.date}</span>
              </div>
            )}
            {detail.venue && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.1] text-xs sm:text-[0.8125rem] text-white/85">
                <MapPin size={13} color="#F64124" strokeWidth={2} aria-hidden="true" />
                <span>{detail.venue}</span>
              </div>
            )}
          </div>

          {detail.description?.length > 0 && (
            <p className="text-sm sm:text-[0.9375rem] leading-[1.7] text-white/[0.74] whitespace-pre-line">
              {detail.description.map((segment, i) =>
                segment.bold ? (
                  <strong key={i} className="text-white/95 font-semibold">
                    {segment.text}
                  </strong>
                ) : (
                  <span key={i}>{segment.text}</span>
                )
              )}
            </p>
          )}

          {(detail.registrationUrl || detail.externalUrl) && (
            <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-3">
              {detail.registrationUrl && (
                <a
                  href={detail.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand focus-ring inline-flex"
                >
                  <span>Register Now</span>
                  <ExternalLink size={13} strokeWidth={2.2} aria-hidden="true" />
                </a>
              )}
              {detail.externalUrl && (
                <a
                  href={detail.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-pill focus-ring inline-flex"
                >
                  <span>View Reference</span>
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

export default function ActivitiesSection() {
  const [selectedActivity, setSelectedActivity] = useState(null)
  const [activityItems, setActivityItems] = useState([])
  const [activeFilter, setActiveFilter] = useState('all')
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'fallback' | 'error'
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    async function loadActivities() {
      setStatus('loading')
      setErrorMessage('')

      const { data, error } = await getPublishedActivities()
      if (!active) return

      if (error) {
        if (error.code === 'PGRST205') {
          setActivityItems(staticActivities)
          setStatus('fallback')
          return
        }
        setErrorMessage(error.message || 'Unable to load activities right now.')
        setStatus('error')
        return
      }

      setActivityItems(
        (data || []).map((row) => ({
          ...row,
          fromSupabase: true,
        }))
      )
      setStatus('ready')
    }

    loadActivities()
    return () => {
      active = false
    }
  }, [reloadKey])

  const { allYears, upcomingCount, groupedActivities, sortedYears } = useMemo(() => {
    const yearsSet = new Set()
    let upCount = 0

    activityItems.forEach((item) => {
      if (item.year) yearsSet.add(Number(item.year))
      if (isUpcomingActivity(item)) upCount += 1
    })

    const filtered = activityItems.filter((item) => {
      if (activeFilter === 'upcoming') return isUpcomingActivity(item)
      if (activeFilter !== 'all') return Number(item.year) === Number(activeFilter)
      return true
    })

    const grouped = filtered.reduce((acc, activity) => {
      const { year } = activity
      if (!acc[year]) acc[year] = []
      acc[year].push(activity)
      return acc
    }, {})

    const years = Object.keys(grouped).sort((a, b) => Number(a) - Number(b))
    const allSortedYears = [...yearsSet].sort((a, b) => a - b)

    return {
      allYears: allSortedYears,
      upcomingCount: upCount,
      groupedActivities: grouped,
      sortedYears: years,
    }
  }, [activityItems, activeFilter])

  const hasDetail = (activity) => Boolean(resolveActivityDetail(activity))

  return (
    <section
      id="activities"
      aria-labelledby="activities-heading"
      className="section-shell bg-[#0A0A0A] border-t border-white/[0.06]"
    >
      <div className="container-site">
        <SectionHeader
          eyebrow="Milestones & Initiatives"
          title="Activities"
          subtitle="A chronological archive of our workshops, events, hackathons, technical sessions, and community milestones."
          headingId="activities-heading"
        />

        {(allYears.length > 1 || upcomingCount > 0) && status !== 'loading' && status !== 'error' && (
          <div
            role="tablist"
            aria-label="Filter activities by year or status"
            className="flex flex-wrap items-center gap-2 mb-6 sm:mb-8"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'all'}
              onClick={() => setActiveFilter('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-150 focus-ring border ${
                activeFilter === 'all'
                  ? 'bg-[#F64124] border-[#F64124] text-white'
                  : 'bg-[#121212] border-white/[0.1] text-white/70 hover:text-white hover:border-white/25'
              }`}
            >
              All ({activityItems.length})
            </button>

            {upcomingCount > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'upcoming'}
                onClick={() => setActiveFilter('upcoming')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-150 focus-ring border ${
                  activeFilter === 'upcoming'
                    ? 'bg-[#F64124] border-[#F64124] text-white'
                    : 'bg-[#F64124]/10 border-[#F64124]/30 text-[#F64124] hover:bg-[#F64124]/20'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current status-dot-pulse" aria-hidden="true" />
                <span>Upcoming ({upcomingCount})</span>
              </button>
            )}

            {allYears.map((yr) => {
              const active = String(activeFilter) === String(yr)
              return (
                <button
                  key={yr}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(String(yr))}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-colors duration-150 focus-ring border ${
                    active
                      ? 'bg-[#F64124] border-[#F64124] text-white'
                      : 'bg-[#121212] border-white/[0.1] text-white/70 hover:text-white hover:border-white/25'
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
            {[0, 1, 2].map((slot) => (
              <div
                key={slot}
                className="surface-card h-16 animate-pulse bg-[#121212] border border-white/[0.06]"
              />
            ))}
          </div>
        ) : status === 'error' ? (
          <div
            role="alert"
            className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-red-500/25"
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-[#F64124] flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">Unable to load activities</p>
                <p className="text-xs text-white/60 mt-0.5">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="btn-ghost text-xs px-4 py-2 min-h-[36px] self-start sm:self-auto"
            >
              Retry
            </button>
          </div>
        ) : sortedYears.length === 0 ? (
          <div className="surface-card p-6 text-center">
            <p className="text-sm font-medium text-white/75">
              No activities to display at the moment.
            </p>
            <p className="text-xs text-white/50 mt-1">
              Check back soon for club milestones and updates.
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Desktop timeline rail */}
            <div
              className="hidden sm:block absolute left-[88px] md:left-[104px] top-3 bottom-3 w-px bg-white/[0.1]"
              aria-hidden="true"
            />

            <div className="flex flex-col gap-6 sm:gap-8">
              {sortedYears.map((year) => {
                const yearItems = groupedActivities[year]

                return (
                  <div
                    key={year}
                    className="flex flex-col sm:flex-row relative gap-3 sm:gap-7"
                  >
                    {/* Year column */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-start sm:w-[76px] md:w-[92px] flex-shrink-0 relative z-10 gap-2.5">
                      <div
                        className="hidden sm:block absolute right-[-17px] top-[9px] w-2.5 h-2.5 rounded-full bg-[#0A0A0A] border-2 border-[#F64124]"
                        aria-hidden="true"
                      />
                      <span
                        className="sm:hidden w-2 h-2 rounded-full bg-[#F64124] flex-shrink-0"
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

                    {/* Activity cards */}
                    <div className="flex-1 flex flex-col gap-2.5 sm:gap-3 sm:pl-4 min-w-0">
                      {yearItems.map((activity, itemIdx) => {
                        const Icon = getIconForActivity(activity)
                        const clickable = hasDetail(activity)
                        const upcoming = isUpcomingActivity(activity)
                        const hasReg = Boolean(activity.registration_url)
                        const itemKey = activity.id || `${year}-${activity.title}`

                        const cardInner = (
                          <div className="flex items-center gap-3 sm:gap-4 w-full min-w-0">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center flex-shrink-0">
                              <Icon size={17} color="#F64124" strokeWidth={1.85} aria-hidden="true" />
                            </div>

                            <div className="flex-1 min-w-0 text-left">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-white/45">
                                  {activity.category || `${year} Activity`}
                                </span>
                                {upcoming && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F64124]/15 border border-[#F64124]/30 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#F64124]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#F64124] status-dot-pulse" aria-hidden="true" />
                                    <span>Upcoming</span>
                                  </span>
                                )}
                                {hasReg && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-semibold uppercase tracking-[0.06em] text-emerald-400">
                                    Registration Open
                                  </span>
                                )}
                              </div>
                              <h4 className="text-[0.9375rem] sm:text-base font-semibold text-white leading-snug mt-0.5 break-words">
                                {activity.title}
                              </h4>
                            </div>

                            {clickable && (
                              <div className="flex items-center gap-1 flex-shrink-0 text-xs font-medium text-[#F64124]">
                                <span className="hidden sm:inline">Details</span>
                                <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
                              </div>
                            )}
                          </div>
                        )

                        if (clickable) {
                          return (
                            <motion.button
                              key={itemKey}
                              type="button"
                              {...revealUp(staggerDelay(itemIdx, 0.03))}
                              onClick={() => setSelectedActivity(activity)}
                              aria-label={`View details for ${activity.title}`}
                              className="surface-card-interactive w-full text-left p-3.5 sm:px-5 sm:py-4 focus-ring"
                            >
                              {cardInner}
                            </motion.button>
                          )
                        }

                        return (
                          <motion.div
                            key={itemKey}
                            {...revealUp(staggerDelay(itemIdx, 0.03))}
                            className="surface-card w-full p-3.5 sm:px-5 sm:py-4"
                          >
                            {cardInner}
                          </motion.div>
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
        {selectedActivity && (
          <EventPopup
            key={selectedActivity.id || selectedActivity.title}
            activity={selectedActivity}
            onClose={() => setSelectedActivity(null)}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
