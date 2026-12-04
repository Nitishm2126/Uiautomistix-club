import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Cpu,
  BookOpen,
  Layers,
  Users,
  TrendingUp,
  Trophy,
  Info,
  FileText,
  Send,
  Mail,
  CheckCircle,
  ArrowRight,
  ExternalLink,
  ClipboardList,
} from 'lucide-react'
import { membershipData } from '../data/membership'
import { getRegistrationLink } from '../services/siteSettingsService'
import SectionHeader from '../components/SectionHeader'
import { revealUp, staggerDelay } from '../components/motion'

const ICON_MAP = {
  Cpu,
  BookOpen,
  Layers,
  Users,
  TrendingUp,
  Trophy,
  Info,
  FileText,
  Send,
  Mail,
}

function DynamicIcon({ name, size = 20, color = '#F64124' }) {
  const Icon = ICON_MAP[name]
  if (!Icon) return null
  return <Icon size={size} color={color} strokeWidth={1.75} aria-hidden="true" />
}

function BenefitCard({ benefit, index }) {
  return (
    <motion.div
      {...revealUp(staggerDelay(index, 0.03))}
      className="surface-card-interactive p-4 sm:p-5 flex flex-col gap-2.5"
    >
      <div className="w-10 h-10 rounded-lg bg-[#F64124]/10 border border-[#F64124]/20 flex items-center justify-center flex-shrink-0">
        <DynamicIcon name={benefit.icon} size={19} />
      </div>

      <h4 className="text-white font-semibold">{benefit.title}</h4>

      <p className="text-sm text-white/[0.66] leading-relaxed">
        {benefit.description}
      </p>
    </motion.div>
  )
}

function StepCard({ step, stepNumber, index, isLast }) {
  return (
    <motion.div
      {...revealUp(staggerDelay(index, 0.04))}
      className="flex flex-row md:flex-col items-start gap-3.5 md:gap-0 relative"
    >
      <div className="flex items-center md:w-full md:mb-3.5 flex-shrink-0">
        <div
          className="w-9 h-9 rounded-full bg-[#F64124] flex items-center justify-center flex-shrink-0 text-sm font-bold text-white tabular-nums"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          {stepNumber}
        </div>

        {!isLast && (
          <div
            className="hidden md:block flex-1 h-px bg-white/[0.12] ml-3"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 mb-1">
          <DynamicIcon name={step.icon} size={15} color="#F64124" />
          <h4 className="text-white font-semibold">{step.title}</h4>
        </div>

        <p className="text-sm text-white/[0.64] leading-relaxed">
          {step.description}
        </p>
      </div>
    </motion.div>
  )
}

export default function JoinUsSection() {
  const { eligibility, benefits, steps, registrationUrl, ctaHeading, ctaSubtext } =
    membershipData

  const [liveRegistrationUrl, setLiveRegistrationUrl] = useState(registrationUrl || '')

  useEffect(() => {
    let active = true
    async function loadRegistrationLink() {
      const { url, error } = await getRegistrationLink()
      if (!active) return
      if (!error) {
        setLiveRegistrationUrl(url || '')
      }
    }
    loadRegistrationLink()
    return () => {
      active = false
    }
  }, [])

  const activeUrl = liveRegistrationUrl.trim()
  const hasRegistrationUrl = activeUrl !== ''

  return (
    <section
      id="join-us"
      aria-labelledby="joinus-heading"
      className="section-shell bg-[#0E0E0E] border-t border-white/[0.06]"
    >
      <div className="container-site">
        <SectionHeader
          eyebrow="Membership"
          title="Join Us"
          subtitle={membershipData.subtext}
          headingId="joinus-heading"
        />

        <div className="space-y-8 sm:space-y-10">
          {/* 1. Eligibility */}
          <motion.div {...revealUp(0)}>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-[3px] h-4 rounded-full bg-[#F64124] flex-shrink-0" aria-hidden="true" />
              <h3 className="text-white font-semibold">Who Can Join?</h3>
            </div>

            <div className="surface-card border-[#F64124]/20 p-4 sm:p-5 flex items-start gap-3.5">
              <CheckCircle
                size={20}
                color="#F64124"
                strokeWidth={1.8}
                className="flex-shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm sm:text-[0.9375rem] text-white/[0.74] leading-relaxed">
                {eligibility}
              </p>
            </div>
          </motion.div>

          {/* 2. Benefits */}
          <div>
            <div className="flex items-center gap-2.5 mb-3.5">
              <span className="w-[3px] h-4 rounded-full bg-[#F64124] flex-shrink-0" aria-hidden="true" />
              <h3 className="text-white font-semibold">Membership Benefits</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {benefits.map((benefit, i) => (
                <BenefitCard key={benefit.id} benefit={benefit} index={i} />
              ))}
            </div>
          </div>

          {/* 3. How to Join */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <span className="w-[3px] h-4 rounded-full bg-[#F64124] flex-shrink-0" aria-hidden="true" />
              <h3 className="text-white font-semibold">How to Join</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-5 sm:gap-6">
              {steps.map((step, i) => (
                <StepCard
                  key={step.id}
                  step={step}
                  stepNumber={i + 1}
                  index={i}
                  isLast={i === steps.length - 1}
                />
              ))}
            </div>
          </div>

          {/* 4. CTA */}
          <motion.div
            {...revealUp(0.05)}
            className="surface-card border-[#F64124]/25 p-5 sm:p-7 lg:p-8 text-center"
          >
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#F64124]/10 border border-[#F64124]/25 mb-3.5">
              <ClipboardList size={20} color="#F64124" strokeWidth={1.75} aria-hidden="true" />
            </div>

            <h3
              className="text-white font-bold mb-2"
              style={{
                fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)',
                letterSpacing: '-0.02em',
              }}
            >
              {ctaHeading}
            </h3>

            <p className="text-sm sm:text-[0.9375rem] text-white/[0.66] max-w-[460px] mx-auto mb-5 leading-relaxed">
              {ctaSubtext}
            </p>

            {hasRegistrationUrl ? (
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                id="join-registration-btn"
                aria-label="Join the club — opens registration form in a new tab"
                className="btn-brand focus-ring"
              >
                <span>Join the Club</span>
                <ExternalLink size={15} strokeWidth={2} aria-hidden="true" />
              </a>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-dashed border-[#F64124]/35 bg-white/[0.03] px-4 py-2.5 max-w-full">
                <ArrowRight size={15} color="#F64124" strokeWidth={2} className="flex-shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm text-white/60 italic">
                  Registration form will be available soon.
                </span>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
