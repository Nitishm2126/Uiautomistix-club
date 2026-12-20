import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ExternalLink } from 'lucide-react'
import { officeBearers as staticOfficeBearers } from '../data/officeBearers'
import {
  magicExisting as staticMagicExisting,
  magicProspective as staticMagicProspective,
  scopeMembers as staticScopeMembers,
} from '../data/team'
import { TEAM_SECTIONS } from '../data/legacyTeamMigration'
import { getActiveTeamMembers } from '../services/teamService'
import OfficeBearers from './OfficeBearers'
import SectionHeader from '../components/SectionHeader'
import MediaFrame from '../components/MediaFrame'
import { revealUp, staggerDelay } from '../components/motion'

function mapMemberRow(row) {
  const normalizedRole =
    row.section === TEAM_SECTIONS.SCOPE &&
    String(row.role || '').trim().toLowerCase() === 'caption'
      ? 'Captain'
      : row.role || ''

  return {
    id: row.id,
    name: row.name,
    section: row.section,
    category: row.category,
    designation: row.designation || normalizedRole || '',
    role: normalizedRole,
    year: row.year || '',
    department: row.department || row.designation || '',
    imageUrl: row.image_url || '',
    linkedin: row.linkedin_url || '',
    photoPosition: row.photo_position || 'center 20%',
  }
}

function LinkedinIcon({ size = 14, color = '#38bdf8' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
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

function MemberCard({ member, index, showYear = true, fallbackAvatar }) {
  const isPlaceholder = member.name === 'To be provided'

  return (
    <motion.article
      {...revealUp(staggerDelay(index, 0.03))}
      aria-label={
        isPlaceholder
          ? `${member.role} – member to be announced`
          : `${member.name}, ${member.role}`
      }
      className="surface-card-interactive flex flex-col items-center text-center p-4 h-full"
      style={{
        borderStyle: isPlaceholder ? 'dashed' : 'solid',
        borderColor: isPlaceholder ? 'rgba(246, 65, 36, 0.28)' : undefined,
      }}
    >
      <div
        className="w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full overflow-hidden flex-shrink-0 mb-3 bg-[#141414]"
        style={{
          border: isPlaceholder
            ? '2px dashed rgba(246, 65, 36, 0.35)'
            : '2px solid rgba(246, 65, 36, 0.3)',
        }}
      >
        <MediaFrame
          src={member.imageUrl}
          alt={
            isPlaceholder
              ? `${member.role} – to be provided`
              : `Photo of ${member.name}`
          }
          fit="cover"
          objectPosition="center 20%"
          fallbackSrc={fallbackAvatar}
          className="w-full h-full"
        />
      </div>

      <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.09em] text-[#F64124] bg-[#F64124]/10 border border-[#F64124]/22 rounded-full px-2.5 py-0.5 mb-2">
        {member.role}
      </span>

      <h4
        className={`font-semibold leading-snug mb-1 ${
          isPlaceholder ? 'text-white/40 italic' : 'text-white'
        }`}
      >
        {member.name}
      </h4>

      <p
        className={`text-xs leading-snug ${
          isPlaceholder ? 'text-white/30 italic' : 'text-white/55'
        } ${member.linkedin ? 'mb-3' : ''}`}
      >
        {isPlaceholder
          ? 'To be provided'
          : showYear && member.year
          ? `${member.year} · ${member.department}`
          : member.department}
      </p>

      {member.linkedin && (
        <a
          href={member.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${member.name} on LinkedIn`}
          className="link-pill mt-auto focus-ring"
        >
          <LinkedinIcon size={13} />
          <span>LinkedIn</span>
          <ExternalLink size={11} className="opacity-60" aria-hidden="true" />
        </a>
      )}
    </motion.article>
  )
}

function SubLabel({ label, accent = false }) {
  return (
    <div className="flex items-center gap-2.5 mb-3.5">
      <span
        className="w-[3px] h-4 rounded-full flex-shrink-0"
        style={{ backgroundColor: accent ? '#F64124' : 'rgba(246, 65, 36, 0.5)' }}
        aria-hidden="true"
      />
      <span
        className="text-xs font-semibold uppercase tracking-[0.12em]"
        style={{ color: accent ? '#F64124' : 'rgba(255, 255, 255, 0.72)' }}
      >
        {label}
      </span>
    </div>
  )
}

function GroupHeading({ title, acronymRows }) {
  return (
    <motion.div {...revealUp(0)} className="mb-5">
      <div className="flex items-center gap-2.5 mb-3">
        <span className="w-1 h-5 rounded-full bg-[#F64124] flex-shrink-0" aria-hidden="true" />
        <h3
          className="text-white font-bold tracking-[-0.02em]"
          style={{ fontSize: 'clamp(1.375rem, 2.8vw, 1.875rem)' }}
        >
          {title}
        </h3>
      </div>

      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {acronymRows.map(({ letter, word }) => (
          <span
            key={letter}
            className="inline-flex items-center gap-1.5 text-xs bg-white/[0.03] border border-white/[0.08] rounded-full pl-1 pr-2.5 py-0.5"
          >
            <span className="w-5 h-5 rounded-full bg-[#F64124]/15 border border-[#F64124]/30 inline-flex items-center justify-center font-bold text-[11px] text-[#F64124]">
              {letter}
            </span>
            <span className="text-white/[0.68]">{word}</span>
          </span>
        ))}
      </div>
    </motion.div>
  )
}

function MemberGrid({ members, showYear = true, fallbackAvatar }) {
  return (
    <div className="grid grid-cols-1 min-[350px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
      {members.map((member, i) => (
        <MemberCard
          key={member.id}
          member={member}
          index={i}
          showYear={showYear}
          fallbackAvatar={fallbackAvatar}
        />
      ))}
    </div>
  )
}

const MAGIC_ACRONYM = [
  { letter: 'M', word: 'Mastermind' },
  { letter: 'A', word: 'Advocate' },
  { letter: 'G', word: 'Guide' },
  { letter: 'I', word: 'Influencer' },
  { letter: 'C', word: 'Communicator' },
]

const SCOPE_ACRONYM = [
  { letter: 'S', word: 'Strategist' },
  { letter: 'C', word: 'Captain' },
  { letter: 'O', word: 'Organiser' },
  { letter: 'P', word: 'Propagator' },
  { letter: 'E', word: 'Executer' },
]

export default function TeamSection() {
  const [liveMembers, setLiveMembers] = useState(null)

  useEffect(() => {
    let active = true
    async function loadTeam() {
      const { data, error } = await getActiveTeamMembers()
      if (!active) return
      if (!error && Array.isArray(data) && data.length > 0) {
        setLiveMembers(data.map(mapMemberRow))
      }
    }
    loadTeam()
    return () => {
      active = false
    }
  }, [])

  const officeBearersList = liveMembers
    ? liveMembers.filter((m) => m.section === TEAM_SECTIONS.OFFICE_BEARERS)
    : staticOfficeBearers

  const magicExistingList = liveMembers
    ? liveMembers.filter((m) => m.section === TEAM_SECTIONS.MAGIC && m.category === 'existing')
    : staticMagicExisting

  const magicProspectiveList = liveMembers
    ? liveMembers.filter((m) => m.section === TEAM_SECTIONS.MAGIC && m.category === 'prospective')
    : staticMagicProspective

  const scopeList = liveMembers
    ? liveMembers.filter((m) => m.section === TEAM_SECTIONS.SCOPE)
    : staticScopeMembers

  return (
    <section
      id="team"
      aria-labelledby="team-heading"
      className="section-shell bg-[#0A0A0A] border-t border-white/[0.06]"
    >
      <div className="container-site">
        <SectionHeader
          eyebrow="Our People"
          title="Team"
          subtitle="The dedicated minds driving Sairam UiAutomistix Club forward."
          headingId="team-heading"
        />

        <OfficeBearers members={officeBearersList} />

        <div className="h-px bg-white/[0.08] my-8 sm:my-10" aria-hidden="true" />

        <GroupHeading title="MAGIC" acronymRows={MAGIC_ACRONYM} />

        <div className="space-y-6 sm:space-y-7">
          <div>
            <SubLabel label="Existing Members" accent />
            <MemberGrid
              members={magicExistingList}
              showYear
              fallbackAvatar="/assets/team/magic-avatar.svg"
            />
          </div>

          <div>
            <SubLabel label="Prospective Members" />
            <MemberGrid
              members={magicProspectiveList}
              showYear
              fallbackAvatar="/assets/team/magic-avatar.svg"
            />
          </div>
        </div>

        <div className="h-px bg-white/[0.08] my-8 sm:my-10" aria-hidden="true" />

        <GroupHeading title="SCOPE" acronymRows={SCOPE_ACRONYM} />
        <MemberGrid
          members={scopeList}
          showYear={false}
          fallbackAvatar="/assets/team/scope-avatar.svg"
        />
      </div>
    </section>
  )
}
