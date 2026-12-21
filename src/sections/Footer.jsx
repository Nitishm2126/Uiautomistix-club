import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail, MapPin, ChevronRight } from 'lucide-react'
import contactData from '../data/contact'

function InstagramIcon({ size = 16 }) {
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

function LinkedinIcon({ size = 16 }) {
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

const QUICK_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Activities', href: '#activities' },
  { label: 'Achievements', href: '#achievements' },
  { label: 'Team', href: '#team' },
  { label: 'Join Us', href: '#join-us' },
  { label: 'Contact', href: '#contact' },
]

export default function Footer() {
  const location = useLocation()
  const navigate = useNavigate()

  const handleLinkClick = (e, href) => {
    e.preventDefault()
    if (location.pathname !== '/') {
      navigate(href === '#home' ? '/' : `/${href}`)
      return
    }
    const id = href.replace('#', '')
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <footer className="bg-[#050505] text-white border-t border-white/[0.08] pt-10 sm:pt-12 pb-7 px-4 sm:px-6">
      <div className="container-site">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Column 1: Brand */}
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center flex-shrink-0 p-0.5 border border-white/20">
                <img
                  src="/assets/logo/logo.png"
                  alt="Sairam UiAutomistix Club Logo"
                  width={36}
                  height={36}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    if (!e.currentTarget.dataset.fallbackTried) {
                      e.currentTarget.dataset.fallbackTried = 'true'
                      e.currentTarget.src = '/assets/logo/logo.jpg'
                    }
                  }}
                />
              </div>
              <span
                className="font-bold text-base text-white tracking-[-0.02em]"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                Sairam UiAutomistix Club
              </span>
            </div>

            <p className="text-sm font-semibold text-[#F64124] mb-2 tracking-[0.02em]">
              Innovate. Automate. Elevate.
            </p>

            <p className="text-sm text-white/[0.62] leading-relaxed max-w-[280px]">
              Sairam UiAutomistix Club is a student community focused on automation, UiPath, RPA, innovation, and practical problem-solving.
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-[0.08em] mb-3.5">
              Quick Links
            </h4>
            <ul className="flex flex-col gap-1.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.to || link.href}>
                  {link.to ? (
                    <Link
                      to={link.to}
                      className="group inline-flex items-center gap-1.5 py-1 text-sm text-white/[0.66] hover:text-[#F64124] transition-colors duration-150 focus-ring rounded"
                    >
                      <ChevronRight
                        size={13}
                        className="text-[#F64124] opacity-70 group-hover:translate-x-0.5 transition-transform duration-150"
                        aria-hidden="true"
                      />
                      <span>{link.label}</span>
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      onClick={(e) => handleLinkClick(e, link.href)}
                      className="group inline-flex items-center gap-1.5 py-1 text-sm text-white/[0.66] hover:text-[#F64124] transition-colors duration-150 focus-ring rounded"
                    >
                      <ChevronRight
                        size={13}
                        className="text-[#F64124] opacity-70 group-hover:translate-x-0.5 transition-transform duration-150"
                        aria-hidden="true"
                      />
                      <span>{link.label}</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Connect */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-[0.08em] mb-3.5">
              Connect
            </h4>
            <div className="flex flex-col gap-2.5">
              <a
                href={contactData.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 text-sm text-white/[0.66] hover:text-[#F64124] transition-colors duration-150 focus-ring rounded py-0.5"
              >
                <span className="w-8 h-8 rounded-full bg-white/[0.05] group-hover:bg-[#F64124]/15 flex items-center justify-center flex-shrink-0 transition-colors duration-150">
                  <InstagramIcon size={15} />
                </span>
                <span className="truncate">@sairam_uiautomistix_club</span>
              </a>

              <a
                href={contactData.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 text-sm text-white/[0.66] hover:text-[#F64124] transition-colors duration-150 focus-ring rounded py-0.5"
              >
                <span className="w-8 h-8 rounded-full bg-white/[0.05] group-hover:bg-[#F64124]/15 flex items-center justify-center flex-shrink-0 transition-colors duration-150">
                  <LinkedinIcon size={15} />
                </span>
                <span className="truncate">Sairam UiAutomistix Club</span>
              </a>

              <a
                href={`mailto:${contactData.email}`}
                className="group inline-flex items-center gap-2.5 text-sm text-white/[0.66] hover:text-[#F64124] transition-colors duration-150 focus-ring rounded py-0.5 min-w-0"
              >
                <span className="w-8 h-8 rounded-full bg-white/[0.05] group-hover:bg-[#F64124]/15 flex items-center justify-center flex-shrink-0 transition-colors duration-150">
                  <Mail size={15} aria-hidden="true" />
                </span>
                <span className="min-w-0" style={{ overflowWrap: 'anywhere' }}>
                  {contactData.email}
                </span>
              </a>
            </div>
          </div>

          {/* Column 4: College */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-[0.08em] mb-3.5">
              College
            </h4>
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#F64124]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin size={15} color="#F64124" aria-hidden="true" />
              </div>
              <div className="text-sm text-white/[0.62] leading-relaxed space-y-0.5">
                <p className="m-0">
                  <Link
                    to="/admin/login"
                    className="text-white/85 font-medium hover:text-white transition-colors"
                  >
                    Sri Sairam Engineering College
                  </Link>
                </p>
                <p className="m-0">Sai Leo Nagar, West Tambaram Poonthandalam Village</p>
                <p className="m-0">Chennai, Tamil Nadu 600044</p>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.08] pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/50 text-center sm:text-left">
          <p className="m-0">&copy; 2026 Sairam UiAutomistix Club. All rights reserved.</p>
          <p className="m-0">
            <Link
              to="/admin/login"
              className="text-white/50 hover:text-white/75 transition-colors"
            >
              Sri Sairam Engineering College
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
