import { useState, useCallback, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Cpu, ChevronDown, Trophy, Sparkles, ArrowRight } from 'lucide-react'
import { useNavScroll } from '../hooks/useNavScroll'
import { EASE_OUT, EASE_DRAWER } from './motion'

const NAV_LINKS = [
  { label: 'Home',         href: '#home' },
  { label: 'About',        href: '#about' },
  { label: 'Activities',   href: '#activities', hasAchievementsPreview: true },
  { label: 'Achievements', to: '/achievements' },
  { label: 'Team',         href: '#team' },
  { label: 'Join Us',      href: '#join-us' },
  { label: 'Contact',      href: '#contact' },
]

function scrollToSection(href) {
  const id = href.replace('#', '')
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  } else if (id === 'home') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function Logo({ onNavigateHome }) {
  return (
    <a
      href="/"
      onClick={(e) => {
        e.preventDefault()
        onNavigateHome()
      }}
      className="flex items-center gap-2.5 min-w-0 flex-shrink-0 focus-ring rounded-lg"
      aria-label="Sairam UiAutomistix Club — Go to home"
    >
      <div
        className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg overflow-hidden flex-shrink-0 bg-white p-0.5 border border-white/20"
        aria-hidden="true"
      >
        <img
          src="/assets/logo/logo.png"
          alt="Sairam UiAutomistix Club Logo"
          className="w-full h-full object-contain"
          onError={(e) => {
            if (!e.currentTarget.dataset.fallbackTried) {
              e.currentTarget.dataset.fallbackTried = 'true'
              e.currentTarget.src = '/assets/logo/logo.jpg'
            } else {
              e.currentTarget.style.display = 'none'
              if (e.currentTarget.nextElementSibling) {
                e.currentTarget.nextElementSibling.style.display = 'flex'
              }
            }
          }}
        />
        <span
          className="absolute inset-0 items-center justify-center hidden bg-[#F64124]"
          aria-hidden="true"
        >
          <Cpu size={18} color="#ffffff" strokeWidth={1.8} />
        </span>
      </div>

      <span
        className="font-semibold leading-tight select-none whitespace-nowrap"
        style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'clamp(0.84rem, 3.6vw, 0.96rem)',
          letterSpacing: '-0.015em',
          color: '#FFFFFF',
        }}
      >
        <span className="text-[#F64124]">Sairam</span> UiAutomistix Club
      </span>
    </a>
  )
}

function DesktopActivitiesDropdown({ isActive, onSectionClick, onCloseAll }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const closeTimeoutRef = useRef(null)

  const handleOpen = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current)
    setOpen(true)
  }

  const handleScheduleClose = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current)
    closeTimeoutRef.current = setTimeout(() => setOpen(false), 120)
  }

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleOpen}
      onMouseLeave={handleScheduleClose}
      onFocus={handleOpen}
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget)) {
          setOpen(false)
        }
      }}
    >
      <div className="flex items-center gap-0.5">
        <a
          href="#activities"
          onClick={(e) => {
            e.preventDefault()
            setOpen(false)
            onSectionClick('#activities')
          }}
          data-active={isActive ? 'true' : 'false'}
          className="nav-link-item focus-ring rounded"
          aria-current={isActive ? 'page' : undefined}
          style={{
            color: isActive ? '#F64124' : 'rgba(255, 255, 255, 0.78)',
          }}
        >
          Activities
        </a>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Toggle Activities and Achievements preview menu"
          className="p-1 rounded text-white/60 hover:text-[#F64124] transition-colors focus-ring"
        >
          <ChevronDown
            size={13}
            className={`transition-transform duration-150 ${open ? 'rotate-180 text-[#F64124]' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            style={{ transformOrigin: 'top left' }}
            className="absolute left-0 top-full mt-2 w-72 rounded-xl bg-[#111111]/95 backdrop-blur-md border border-white/[0.12] p-2 shadow-2xl z-50"
          >
            <a
              href="#activities"
              onClick={(e) => {
                e.preventDefault()
                setOpen(false)
                onSectionClick('#activities')
              }}
              className="group flex items-start gap-3 p-2.5 rounded-lg hover:bg-white/[0.06] transition-colors focus-ring"
            >
              <span className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.1] flex items-center justify-center flex-shrink-0 text-[#F64124]">
                <Sparkles size={15} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white group-hover:text-[#F64124] transition-colors">
                  Activities Timeline
                </p>
                <p className="text-[11px] text-white/55 mt-0.5">
                  Workshops, hackathons &amp; technical sessions
                </p>
              </div>
            </a>

            <div className="my-1.5 h-px bg-white/[0.08]" aria-hidden="true" />

            <Link
              to="/achievements"
              onClick={() => {
                setOpen(false)
                onCloseAll?.()
              }}
              className="group flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#F64124]/[0.08] border border-[#F64124]/25 hover:bg-[#F64124]/[0.15] hover:border-[#F64124]/45 transition-all focus-ring"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#F64124]/15 border border-[#F64124]/30 flex items-center justify-center flex-shrink-0 text-[#F64124]">
                  <Trophy size={15} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">Achievements</p>
                  <p className="text-[11px] text-[#F64124] font-medium mt-0.5">
                    View Our Achievements
                  </p>
                </div>
              </div>
              <ArrowRight
                size={14}
                className="text-[#F64124] flex-shrink-0 group-hover:translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function DesktopNavLink({ link, isActive, onSectionClick }) {
  if (link.to) {
    return (
      <Link
        to={link.to}
        data-active={isActive ? 'true' : 'false'}
        className="nav-link-item focus-ring rounded"
        aria-current={isActive ? 'page' : undefined}
        style={{
          color: isActive ? '#F64124' : 'rgba(255, 255, 255, 0.78)',
        }}
      >
        {link.label}
      </Link>
    )
  }

  return (
    <a
      href={link.href}
      onClick={(e) => {
        e.preventDefault()
        onSectionClick(link.href)
      }}
      data-active={isActive ? 'true' : 'false'}
      className="nav-link-item focus-ring rounded"
      aria-current={isActive ? 'page' : undefined}
      style={{
        color: isActive ? '#F64124' : 'rgba(255, 255, 255, 0.78)',
      }}
    >
      {link.label}
    </a>
  )
}

function MobileNavLink({ link, isActive, index, onClose, onSectionClick }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -6 }}
      transition={{ delay: Math.min(index * 0.02, 0.1), duration: 0.18, ease: EASE_OUT }}
      className="w-full"
    >
      {link.to ? (
        <Link
          to={link.to}
          onClick={onClose}
          className="focus-ring flex items-center min-h-[44px] w-full px-3.5 py-2.5 rounded-lg text-[0.9375rem] transition-colors duration-150"
          aria-current={isActive ? 'page' : undefined}
          style={{
            fontWeight: isActive ? 600 : 500,
            color: isActive ? '#F64124' : 'rgba(255, 255, 255, 0.88)',
            backgroundColor: isActive ? 'rgba(246, 65, 36, 0.1)' : 'transparent',
            borderLeft: isActive ? '2.5px solid #F64124' : '2.5px solid transparent',
          }}
        >
          {link.label}
        </Link>
      ) : (
        <a
          href={link.href}
          onClick={(e) => {
            e.preventDefault()
            onClose()
            requestAnimationFrame(() => onSectionClick(link.href))
          }}
          className="focus-ring flex items-center min-h-[44px] w-full px-3.5 py-2.5 rounded-lg text-[0.9375rem] transition-colors duration-150"
          aria-current={isActive ? 'page' : undefined}
          style={{
            fontWeight: isActive ? 600 : 500,
            color: isActive ? '#F64124' : 'rgba(255, 255, 255, 0.88)',
            backgroundColor: isActive ? 'rgba(246, 65, 36, 0.1)' : 'transparent',
            borderLeft: isActive ? '2.5px solid #F64124' : '2.5px solid transparent',
          }}
        >
          {link.label}
        </a>
      )}

      {link.hasAchievementsPreview && (
        <Link
          to="/achievements"
          onClick={onClose}
          className="mt-1 ml-3 mr-1 mb-1 flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg bg-[#F64124]/[0.08] border border-[#F64124]/25 hover:bg-[#F64124]/[0.15] transition-colors focus-ring"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Trophy size={14} className="text-[#F64124] flex-shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-white">Achievements</span>
              <span className="block text-[11px] text-[#F64124]">View Our Achievements</span>
            </span>
          </span>
          <ArrowRight size={13} className="text-[#F64124] flex-shrink-0" aria-hidden="true" />
        </Link>
      )}
    </motion.div>
  )
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { scrolled, activeSection } = useNavScroll(48)
  const location = useLocation()
  const navigate = useNavigate()

  const isHomeRoute = location.pathname === '/'
  const isAchievementsRoute = location.pathname === '/achievements'

  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const toggleMenu = useCallback(() => setMenuOpen((prev) => !prev), [])

  const handleSectionNavigate = useCallback(
    (href) => {
      if (!isHomeRoute) {
        navigate(href === '#home' ? '/' : `/${href}`)
        return
      }
      scrollToSection(href)
    },
    [isHomeRoute, navigate]
  )

  useEffect(() => {
    if (!menuOpen) return
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [menuOpen])

  return (
    <>
      <nav
        role="navigation"
        aria-label="Main navigation"
        className="fixed top-0 left-0 right-0 w-full transition-[background-color,border-color,backdrop-filter] duration-200"
        style={{
          zIndex: 1001,
          paddingTop: 'env(safe-area-inset-top, 0px)',
          backgroundColor:
            scrolled || menuOpen ? 'rgba(10, 10, 10, 0.9)' : 'rgba(10, 10, 10, 0.35)',
          backdropFilter: scrolled || menuOpen ? 'blur(16px)' : 'blur(8px)',
          WebkitBackdropFilter: scrolled || menuOpen ? 'blur(16px)' : 'blur(8px)',
          borderBottom:
            scrolled || menuOpen
              ? '1px solid rgba(255, 255, 255, 0.08)'
              : '1px solid rgba(255, 255, 255, 0.03)',
        }}
      >
        <div
          className="w-full mx-auto flex items-center justify-between gap-3 px-4 sm:px-6"
          style={{ maxWidth: 'var(--container-max)', height: '64px' }}
        >
          <Logo onNavigateHome={() => handleSectionNavigate('#home')} />

          <div className="hidden lg:flex items-center gap-6 xl:gap-7" role="menubar">
            {NAV_LINKS.map((link) => {
              const linkActive = link.to
                ? isAchievementsRoute && location.pathname === link.to
                : isHomeRoute && activeSection === link.href.replace('#', '')

              if (link.hasAchievementsPreview) {
                return (
                  <DesktopActivitiesDropdown
                    key={link.href}
                    isActive={linkActive}
                    onSectionClick={handleSectionNavigate}
                    onCloseAll={closeMenu}
                  />
                )
              }

              return (
                <DesktopNavLink
                  key={link.to || link.href}
                  link={link}
                  isActive={linkActive}
                  onSectionClick={handleSectionNavigate}
                />
              )
            })}
          </div>

          <button
            type="button"
            onClick={toggleMenu}
            className="lg:hidden flex items-center justify-center w-11 h-11 rounded-lg focus-ring flex-shrink-0 transition-colors duration-150 active:scale-[0.96]"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            style={{
              backgroundColor: menuOpen
                ? 'rgba(246, 65, 36, 0.14)'
                : 'rgba(255, 255, 255, 0.05)',
              border: menuOpen
                ? '1px solid rgba(246, 65, 36, 0.38)'
                : '1px solid rgba(255, 255, 255, 0.12)',
              color: '#FFFFFF',
            }}
          >
            {menuOpen ? <X size={19} strokeWidth={2} /> : <Menu size={19} strokeWidth={2} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              className="fixed inset-x-0 bottom-0 lg:hidden"
              style={{
                top: 'calc(64px + env(safe-area-inset-top, 0px))',
                zIndex: 998,
                backgroundColor: 'rgba(0, 0, 0, 0.65)',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={closeMenu}
              aria-hidden="true"
            />

            <motion.div
              id="mobile-menu"
              key="mobile-menu"
              role="menu"
              className="fixed left-3 right-3 lg:hidden rounded-xl overflow-y-auto overscroll-contain"
              style={{
                top: 'calc(70px + env(safe-area-inset-top, 0px))',
                zIndex: 1000,
                backgroundColor: '#111111',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: '0 16px 40px rgba(0, 0, 0, 0.6)',
                maxHeight: 'calc(100dvh - 86px)',
              }}
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.2, ease: EASE_DRAWER }}
            >
              <div className="p-2 flex flex-col gap-0.5" role="none">
                {NAV_LINKS.map((link, i) => {
                  const linkActive = link.to
                    ? isAchievementsRoute && location.pathname === link.to
                    : isHomeRoute && activeSection === link.href.replace('#', '')

                  return (
                    <MobileNavLink
                      key={link.to || link.href}
                      link={link}
                      index={i}
                      isActive={linkActive}
                      onClose={closeMenu}
                      onSectionClick={handleSectionNavigate}
                    />
                  )
                })}
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-2.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-white/45">
                  Sairam UiAutomistix Club
                </span>
                <span
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#F64124] flex-shrink-0"
                  aria-hidden="true"
                >
                  <Cpu size={13} color="#fff" strokeWidth={2} />
                </span>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
