import { motion } from 'framer-motion'
import { Mail, MapPin, ArrowUpRight } from 'lucide-react'
import contactData from '../data/contact'
import SectionHeader from '../components/SectionHeader'
import { revealUp } from '../components/motion'

function InstagramIcon({ size = 19, color = '#F64124' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.75"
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

function LinkedinIcon({ size = 19, color = '#F64124' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.75"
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

export default function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="section-shell bg-[#0A0A0A] border-t border-white/[0.06]"
    >
      <div className="container-site">
        <SectionHeader
          eyebrow="Get In Touch"
          title="Let's Connect & Automate"
          subtitle="Have a question, idea, collaboration opportunity, or want to know more about Sairam UiAutomistix Club? We'd love to hear from you."
          headingId="contact-heading"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 max-w-3xl">
          {/* Email Card */}
          <motion.a
            {...revealUp(0)}
            href={`mailto:${contactData.email}`}
            className="surface-card-interactive p-4 sm:p-5 flex flex-col gap-3 focus-ring"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
                <Mail size={19} color="#F64124" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <ArrowUpRight size={16} className="text-white/40" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-white font-semibold mb-1">Email</h4>
              <p
                className="text-sm text-white/[0.68] leading-relaxed"
                style={{ overflowWrap: 'anywhere' }}
              >
                {contactData.email}
              </p>
            </div>
          </motion.a>

          {/* Address Card */}
          <motion.div
            {...revealUp(0.03)}
            className="surface-card p-4 sm:p-5 flex flex-col gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
              <MapPin size={19} color="#F64124" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-white font-semibold mb-1">Address</h4>
              <div className="text-sm text-white/[0.68] leading-relaxed space-y-0.5">
                {contactData.address.map((line, i) => (
                  <p key={i} className="m-0">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Instagram Card */}
          <motion.a
            {...revealUp(0.06)}
            href={contactData.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="surface-card-interactive p-4 sm:p-5 flex flex-col gap-3 focus-ring"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
                <InstagramIcon size={19} />
              </div>
              <ArrowUpRight size={16} className="text-white/40" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-white font-semibold mb-1">Instagram</h4>
              <p className="text-sm text-white/[0.68] leading-relaxed">
                @sairam_uiautomistix_club
              </p>
            </div>
          </motion.a>

          {/* LinkedIn Card */}
          <motion.a
            {...revealUp(0.09)}
            href={contactData.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="surface-card-interactive p-4 sm:p-5 flex flex-col gap-3 focus-ring"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
                <LinkedinIcon size={19} />
              </div>
              <ArrowUpRight size={16} className="text-white/40" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-white font-semibold mb-1">LinkedIn</h4>
              <p className="text-sm text-white/[0.68] leading-relaxed">
                Sairam UiAutomistix Club
              </p>
            </div>
          </motion.a>
        </div>
      </div>
    </section>
  )
}
