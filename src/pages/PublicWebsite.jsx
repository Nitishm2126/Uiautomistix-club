import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Hero from '../sections/Hero'
import AnnouncementSection from '../sections/Announcement'
import AboutSection from '../sections/About'
import ActivitiesSection from '../sections/Activities'
import AchievementsSection from '../sections/Achievements'
import TeamSection from '../sections/Team'
import JoinUsSection from '../sections/JoinUs'
import ContactSection from '../sections/Contact'
import Footer from '../sections/Footer'

/**
 * PublicWebsite.jsx — Public-facing landing page for Sairam UiAutomistix Club
 */
export default function PublicWebsite() {
  const location = useLocation()

  useEffect(() => {
    if (!location.hash) return
    const id = location.hash.replace('#', '')
    if (!id) return
    const timer = requestAnimationFrame(() => {
      const el = document.getElementById(id)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
    return () => cancelAnimationFrame(timer)
  }, [location.hash])

  return (
    <div className="bg-[#0A0A0A] min-h-[100svh]">
      <Navbar />
      <main id="main-content">
        <Hero />
        <AnnouncementSection />
        <AboutSection />
        <ActivitiesSection />
        <AchievementsSection />
        <TeamSection />
        <JoinUsSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  )
}
