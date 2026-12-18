import { useEffect } from 'react'
import Navbar from '../components/Navbar'
import AchievementsSection from '../sections/Achievements'
import Footer from '../sections/Footer'

/**
 * Standalone /achievements route wrapper sharing the unified AchievementsSection
 * to avoid duplicate queries, modals, or UI implementations.
 */
export default function AchievementsPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return (
    <div className="bg-[#0A0A0A] min-h-[100dvh] flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1 pt-16 bg-[#0E0E0E]">
        <AchievementsSection />
      </main>
      <Footer />
    </div>
  )
}
