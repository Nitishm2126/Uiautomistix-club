import Navbar from '../components/Navbar'
import Hero from '../sections/Hero'
import AnnouncementSection from '../sections/Announcement'
import AboutSection from '../sections/About'
import ActivitiesSection from '../sections/Activities'
import EventsSection from '../sections/Events'
import TeamSection from '../sections/Team'
import JoinUsSection from '../sections/JoinUs'
import ContactSection from '../sections/Contact'
import Footer from '../sections/Footer'

/**
 * PublicWebsite.jsx — Public-facing landing page for Sairam UiAutomistix Club
 */
export default function PublicWebsite() {
  return (
    <div className="bg-[#0A0A0A] min-h-[100svh]">
      <Navbar />
      <main id="main-content">
        <Hero />
        <AnnouncementSection />
        <AboutSection />
        <ActivitiesSection />
        <EventsSection />
        <TeamSection />
        <JoinUsSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  )
}
