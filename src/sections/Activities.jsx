import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Cpu, Sparkles, Award, Play, Rocket, X, Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { activities } from '../data/activities'

/* ============================================================
   ANIMATION EASE & CONSTANTS
   ============================================================ */
const EASE = [0.16, 1, 0.3, 1]

// Group activities by year (dynamic)
const groupedActivities = activities.reduce((acc, activity) => {
  const { year } = activity
  if (!acc[year]) {
    acc[year] = []
  }
  acc[year].push(activity)
  return acc
}, {})

// Get years in chronological order
const sortedYears = Object.keys(groupedActivities).sort((a, b) => Number(a) - Number(b))

// Map of year/activity names to corresponding tech-themed icons
const getIconForActivity = (title) => {
  const lowerTitle = title.toLowerCase()
  if (lowerTitle.includes('hack')) return Award
  if (lowerTitle.includes('verse') || lowerTitle.includes('summit')) return Sparkles
  if (lowerTitle.includes('pitch') || lowerTitle.includes('autonomix')) return Cpu
  if (lowerTitle.includes('automata')) return Rocket
  if (lowerTitle.includes('global') || lowerTitle.includes('stage') || lowerTitle.includes('champion')) return Award
  if (lowerTitle.includes('inauguration') || lowerTitle.includes('launchpad')) return Rocket
  if (lowerTitle.includes('ctrl') || lowerTitle.includes('agent')) return Cpu
  return Play
}

/* ============================================================
   EVENT DETAIL DATA FOR POPUP
   ============================================================ */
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
  "STUDENT DEVELOPER SUMMIT (ST. JOSEPH)": {
    title: "STUDENT DEVELOPER SUMMIT (ST. JOSEPH)",
    posterUrl: "/assets/events/student-developer-summit-2025.png",
    date: "08/08/2025",
    venue: "St. Joseph\u2019s Engineering College",
    description: [
      { text: "Students from " },
      { text: "Sri Sairam Engineering College", bold: true },
      { text: " participated in the " },
      { text: "UiPath Student Developers Summit, \u201CNamma Chennai Namma Automation\u201D", bold: true },
      { text: " held at " },
      { text: "St. Joseph\u2019s Engineering College", bold: true },
      { text: "." },
      { text: "\n\n" },
      { text: "The event provided an excellent opportunity to explore the latest developments in " },
      { text: "Agentic Automation", bold: true },
      { text: ", gain valuable knowledge from " },
      { text: "industry experts", bold: true },
      { text: ", and connect with fellow automation enthusiasts. It was an enriching experience filled with " },
      { text: "learning, networking, and exciting goodies", bold: true },
      { text: ", inspiring students to further explore the possibilities of " },
      { text: "AI and automation", bold: true },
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

// Resilient key lookup for event details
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

/* ============================================================
   EVENT POPUP MODAL COMPONENT
   ============================================================ */
function EventPopup({ activity, onClose }) {
  const detail = getEventDetail(activity?.title)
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

  // Close on Escape key, navigate carousel on Left/Right arrows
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
    // Prevent background scrolling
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
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        padding: 'clamp(0.75rem, 3vw, 1.25rem)',
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ duration: 0.25, ease: EASE }}
        className="relative w-full overflow-hidden"
        style={{
          maxWidth: '680px',
          maxHeight: 'min(90vh, 760px)',
          background: '#111111',
          border: '1px solid rgba(246,65,36,0.22)',
          borderRadius: '1.25rem',
          boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 0 60px rgba(246,65,36,0.08)',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-4 right-4 z-50 flex items-center justify-center transition-all duration-200 focus-ring"
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'rgba(0,0,0,0.6)',
            border: '1px solid rgba(255,255,255,0.15)',
            cursor: 'pointer',
            color: '#fff',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(246,65,36,0.3)'
            e.currentTarget.style.borderColor = 'rgba(246,65,36,0.5)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(0,0,0,0.6)'
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'
          }}
        >
          <X size={18} strokeWidth={2.5} />
        </button>

        {/* Event Poster / Carousel */}
        {images.length > 0 && (
          <div
            className="relative select-none"
            style={{
              width: '100%',
              background: '#0A0A0A',
              borderBottom: '1px solid rgba(246,65,36,0.12)',
            }}
          >
            <img
              src={images[currentImageIdx]}
              alt={`Poster ${currentImageIdx + 1} for ${activity.title}`}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                objectFit: 'contain',
              }}
            />

            {images.length > 1 && (
              <>
                {/* Slide Counter */}
                <div
                  className="absolute top-4 left-4 z-30"
                  style={{
                    padding: '0.25rem 0.65rem',
                    borderRadius: '9999px',
                    background: 'rgba(0,0,0,0.65)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    fontFamily: 'Space Grotesk, Inter, sans-serif',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#FFFFFF',
                  }}
                >
                  {currentImageIdx + 1} / {images.length}
                </div>

                {/* Instagram-style Previous Arrow */}
                <button
                  type="button"
                  onClick={handlePrevImage}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center transition-all duration-200 focus-ring"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'rgba(0,0,0,0.65)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    cursor: 'pointer',
                    color: '#FFFFFF',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(246,65,36,0.85)'
                    e.currentTarget.style.borderColor = 'rgba(246,65,36,0.9)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(0,0,0,0.65)'
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                  }}
                >
                  <ChevronLeft size={20} strokeWidth={2.5} />
                </button>

                {/* Instagram-style Next Arrow */}
                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center transition-all duration-200 focus-ring"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'rgba(0,0,0,0.65)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    cursor: 'pointer',
                    color: '#FFFFFF',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(246,65,36,0.85)'
                    e.currentTarget.style.borderColor = 'rgba(246,65,36,0.9)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(0,0,0,0.65)'
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                  }}
                >
                  <ChevronRight size={20} strokeWidth={2.5} />
                </button>

                {/* Indicator Dots */}
                <div
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                  style={{ background: 'rgba(0,0,0,0.5)' }}
                >
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setCurrentImageIdx(idx)
                      }}
                      aria-label={`View photo ${idx + 1}`}
                      style={{
                        width: idx === currentImageIdx ? '18px' : '7px',
                        height: '7px',
                        borderRadius: '9999px',
                        background: idx === currentImageIdx ? '#F64124' : 'rgba(255,255,255,0.45)',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        transition: 'all 200ms ease',
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Content */}
        <div style={{ padding: 'clamp(1.25rem, 4vw, 2rem)' }}>
          {/* Title */}
          <h3
            style={{
              fontFamily: 'Space Grotesk, Inter, sans-serif',
              fontSize: 'clamp(1.15rem, 3vw, 1.5rem)',
              fontWeight: 700,
              color: '#FFFFFF',
              lineHeight: 1.3,
              marginBottom: '1rem',
            }}
          >
            {detail.title || activity.title}
          </h3>

          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2" style={{ marginBottom: '1.25rem' }}>
            {detail.date && (
              <div
                className="inline-flex items-center gap-2"
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '8px',
                  background: 'rgba(246,65,36,0.1)',
                  border: '1px solid rgba(246,65,36,0.2)',
                }}
              >
                <Calendar size={14} color="#F64124" strokeWidth={2} />
                <span
                  style={{
                    fontFamily: 'Space Grotesk, Inter, sans-serif',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#F64124',
                  }}
                >
                  {detail.date}
                </span>
              </div>
            )}
            {detail.venue && (
              <div
                className="inline-flex items-center gap-2"
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <span
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '0.82rem',
                    color: 'rgba(255,255,255,0.85)',
                  }}
                >
                  📍 {detail.venue}
                </span>
              </div>
            )}
          </div>

          {/* Description */}
          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 'clamp(0.875rem, 2vw, 0.95rem)',
              lineHeight: 1.75,
              color: 'rgba(255,255,255,0.7)',
              whiteSpace: 'pre-line',
            }}
          >
            {detail.description.map((segment, i) =>
              segment.bold ? (
                <strong key={i} style={{ color: 'rgba(255,255,255,0.95)', fontWeight: 600 }}>
                  {segment.text}
                </strong>
              ) : (
                <span key={i}>{segment.text}</span>
              )
            )}
          </p>

          {/* Date footer */}
          <div
            style={{
              marginTop: '1.5rem',
              paddingTop: '1rem',
              borderTop: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <span
              style={{
                fontFamily: 'Space Grotesk, Inter, sans-serif',
                fontSize: '0.9rem',
                fontWeight: 700,
                color: '#F64124',
              }}
            >
              Date: {detail.date}
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

/* ============================================================
   MAIN ACTIVITIES SECTION COMPONENT
   ============================================================ */
export default function ActivitiesSection() {
  const [selectedActivity, setSelectedActivity] = useState(null)

  // Check if an activity has popup detail
  const hasDetail = (title) => Boolean(getEventDetail(title))

  return (
    <section
      id="activities"
      aria-label="Our Activities"
      className="relative overflow-hidden"
      style={{
        background: '#0D0D0D', // Alternating background from #0A0A0A
        padding: 'clamp(4rem, 8vw, 7rem) 1.5rem',
      }}
    >
      {/* ── Background accents ────────────────────────── */}
      <div
        className="absolute top-1/2 left-1/4 pointer-events-none"
        style={{
          width: '45vw',
          height: '45vw',
          background: 'radial-gradient(circle, rgba(246,65,36,0.03) 0%, transparent 70%)',
          filter: 'blur(80px)',
          transform: 'translate(-50%, -50%)',
        }}
        aria-hidden="true"
      />

      <div className="max-w-[1280px] mx-auto relative z-10">
        {/* ── Section Header ──────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.4, ease: EASE }}
          className="text-center mb-12 sm:mb-16 lg:mb-20"
        >
          <span
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: '#F64124',
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              display: 'inline-block',
              marginBottom: '0.75rem',
            }}
          >
            Milestones & Initiatives
          </span>
          <h2
            style={{
              fontFamily: 'Space Grotesk, Inter, sans-serif',
              fontWeight: 700,
              fontSize: 'clamp(2rem, 5vw, 3.5rem)',
              color: '#FFFFFF',
              letterSpacing: '-0.02em',
            }}
          >
            Activities
          </h2>
        </motion.div>

        {/* ── Timeline Track ──────────────────────────── */}
        <div className="relative">
          {/* Vertical central-ish track line (Desktop: aligned with year column) */}
          <div
            className="absolute left-4 md:left-[120px] top-4 bottom-4 w-[1px] hidden sm:block"
            style={{
              background: 'linear-gradient(180deg, rgba(246,65,36,0.4) 0%, rgba(246,65,36,0.05) 100%)',
            }}
            aria-hidden="true"
          />

          {/* ── Timeline Years ────────────────────────── */}
          <div className="flex flex-col gap-10 sm:gap-14">
            {sortedYears.map((year) => {
              const yearItems = groupedActivities[year]

              return (
                <div
                  key={year}
                  className="flex flex-col sm:flex-row relative gap-4 sm:gap-8"
                >
                  {/* Left Column: Year Indicator */}
                  <div
                    className="flex sm:flex-col items-center sm:items-end justify-start sm:justify-start w-full sm:w-[100px] flex-shrink-0 relative z-20"
                    style={{ gap: '0.75rem' }}
                  >
                    {/* Circle icon marker on track (only shows on desktop, aligned correctly) */}
                    <div
                      className="absolute right-[-27px] top-[14px] w-3 h-3 rounded-full hidden sm:block"
                      style={{
                        background: '#0D0D0D',
                        border: '2px solid #F64124',
                        boxShadow: '0 0 8px #F64124',
                      }}
                      aria-hidden="true"
                    />

                    {/* Mobile tiny indicator dot */}
                    <div
                      className="w-2.5 h-2.5 rounded-full sm:hidden"
                      style={{
                        background: '#F64124',
                        boxShadow: '0 0 6px #F64124',
                      }}
                      aria-hidden="true"
                    />

                    {/* The Year Text */}
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={{ duration: 0.35, ease: EASE }}
                    >
                      <h3
                        style={{
                          fontFamily: 'Space Grotesk, Inter, sans-serif',
                          fontSize: '1.75rem',
                          fontWeight: 700,
                          color: '#FFFFFF',
                          lineHeight: 1,
                        }}
                      >
                        {year}
                      </h3>
                    </motion.div>
                  </div>

                  {/* Right Column: Cards Grid */}
                  <div className="flex-1 flex flex-col gap-3 sm:gap-4 pl-0 sm:pl-8">
                    {yearItems.map((activity, itemIdx) => {
                      const Icon = getIconForActivity(activity.title)
                      const clickable = hasDetail(activity.title)
                      return (
                        <motion.div
                          key={activity.title}
                          initial={{ opacity: 0, y: 12 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, margin: '-30px' }}
                          transition={{
                            duration: 0.38,
                            delay: itemIdx * 0.05,
                            ease: EASE,
                          }}
                          className="group relative overflow-hidden rounded-xl focus-ring"
                          style={{
                            background: 'rgba(255,255,255,0.02)',
                            border: '1px solid rgba(255,255,255,0.05)',
                            padding: 'clamp(1rem, 3vw, 1.35rem) clamp(1rem, 3.5vw, 1.5rem)',
                            cursor: clickable ? 'pointer' : 'default',
                            transition: 'transform 200ms ease, background 200ms ease, border-color 200ms ease, box-shadow 200ms ease',
                          }}
                          onClick={() => clickable && setSelectedActivity(activity)}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(246,65,36,0.035)'
                            e.currentTarget.style.borderColor = 'rgba(246,65,36,0.25)'
                            e.currentTarget.style.transform = 'translateY(-2px)'
                            e.currentTarget.style.boxShadow = '0 6px 20px rgba(246,65,36,0.08)'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
                            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'
                            e.currentTarget.style.transform = 'translateY(0)'
                            e.currentTarget.style.boxShadow = 'none'
                          }}
                        >
                          {/* Card left color accent strip */}
                          <div
                            className="absolute left-0 top-0 bottom-0 w-[2px] transition-transform duration-300 scale-y-0 group-hover:scale-y-100"
                            style={{ background: '#F64124' }}
                            aria-hidden="true"
                          />

                          <div className="flex items-center gap-4">
                            {/* Visual Icon Box */}
                            <div
                              className="w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-300"
                              style={{
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(255,255,255,0.08)',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = 'rgba(246,65,36,0.2)'
                                e.currentTarget.style.background = 'rgba(246,65,36,0.08)'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'
                                e.currentTarget.style.background = 'rgba(255,255,255,0.03)'
                              }}
                            >
                              <Icon
                                size={18}
                                color="#F64124"
                                strokeWidth={2}
                                className="transition-transform duration-300 group-hover:rotate-[15deg]"
                                aria-hidden="true"
                              />
                            </div>

                            {/* Card Content */}
                            <div className="flex-1">
                              <span
                                style={{
                                  fontFamily: 'Inter, sans-serif',
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  color: 'rgba(255,255,255,0.3)',
                                  letterSpacing: '0.05em',
                                  textTransform: 'uppercase',
                                }}
                              >
                                {year} Activity
                              </span>
                              <h4
                                style={{
                                  fontFamily: 'Space Grotesk, Inter, sans-serif',
                                  fontSize: '1.05rem',
                                  fontWeight: 600,
                                  color: '#FFFFFF',
                                  letterSpacing: '-0.01em',
                                  marginTop: '0.15rem',
                                }}
                              >
                                {activity.title}
                              </h4>
                            </div>

                            {/* Click hint for clickable cards */}
                            {clickable && (
                              <div
                                className="flex-shrink-0 opacity-70 sm:opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                                style={{
                                  fontFamily: 'Inter, sans-serif',
                                  fontSize: '0.75rem',
                                  color: '#F64124',
                                  fontWeight: 600,
                                }}
                              >
                                View Details →
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Event Popup Modal ─────────────────────────── */}
      <AnimatePresence>
        {selectedActivity && (
          <EventPopup
            key={selectedActivity.title}
            activity={selectedActivity}
            onClose={() => setSelectedActivity(null)}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
