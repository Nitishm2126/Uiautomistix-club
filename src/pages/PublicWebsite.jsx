import { lazy, Suspense, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Hero from '../sections/Hero'
import AnnouncementSection from '../sections/Announcement'

const AboutSection = lazy(() => import('../sections/About'))
const ActivitiesSection = lazy(() => import('../sections/Activities'))
const AchievementsSection = lazy(() => import('../sections/Achievements'))
const TeamSection = lazy(() => import('../sections/Team'))
const JoinUsSection = lazy(() => import('../sections/JoinUs'))
const ContactSection = lazy(() => import('../sections/Contact'))
const Footer = lazy(() => import('../sections/Footer'))

function SectionSkeleton({ height = 'min-h-[320px]' }) {
  return (
    <div
      className={`section-shell bg-[#0A0A0A] border-t border-white/[0.06] ${height}`}
      aria-hidden="true"
    />
  )
}

/**
 * PublicWebsite.jsx — Public-facing landing page for Sairam UiAutomistix Club
 * Keeps Hero & Announcements eager for fast LCP; lazy-loads below-the-fold sections.
 */
export default function PublicWebsite() {
  const location = useLocation()

  useEffect(() => {
    if (!location.hash) return undefined
    const id = location.hash.replace('#', '')
    if (!id) return undefined

    let attempts = 0
    let timerId = null

    const tryScroll = () => {
      const el = document.getElementById(id)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      if (attempts < 15) {
        attempts += 1
        timerId = setTimeout(tryScroll, 80)
      }
    }

    const frame = requestAnimationFrame(tryScroll)
    return () => {
      cancelAnimationFrame(frame)
      if (timerId) clearTimeout(timerId)
    }
  }, [location.hash])

  return (
    <div className="bg-[#0A0A0A] min-h-[100svh]">
      <Navbar />
      <main id="main-content">
        <Hero />
        <AnnouncementSection />
        <Suspense fallback={<SectionSkeleton height="min-h-[420px]" />}>
          <AboutSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton height="min-h-[380px]" />}>
          <ActivitiesSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton height="min-h-[320px]" />}>
          <AchievementsSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton height="min-h-[460px]" />}>
          <TeamSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton height="min-h-[360px]" />}>
          <JoinUsSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton height="min-h-[280px]" />}>
          <ContactSection />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  )
}
