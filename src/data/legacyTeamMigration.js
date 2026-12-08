import { officeBearers } from './officeBearers.js'
import { magicExisting, magicProspective, scopeMembers } from './team.js'

export const TEAM_SECTIONS = {
  OFFICE_BEARERS: 'office_bearers',
  MAGIC: 'magic',
  SCOPE: 'scope',
}

export const OFFICE_BEARER_DESIGNATIONS = [
  'President',
  'Vice President',
  'Secretary',
  'Joint Secretary',
  'Treasurer',
]

export const MAGIC_CATEGORIES = [
  { value: 'existing', label: 'Existing Members' },
  { value: 'prospective', label: 'Prospective Members' },
]

export const MAGIC_ROLES = [
  'Mastermind',
  'Advocate',
  'Guide',
  'Influencer',
  'Communicator',
]

export const SCOPE_ROLES = [
  'Strategist',
  'Caption',
  'Organiser',
  'Propagator',
  'Executer',
]

export const LEGACY_TEAM_MEMBERS = [
  ...officeBearers.map((member, index) => ({
    name: member.name,
    section: TEAM_SECTIONS.OFFICE_BEARERS,
    role: null,
    category: null,
    year: null,
    department: null,
    designation: member.designation || null,
    image_url: member.imageUrl || null,
    linkedin_url: member.linkedin || null,
    photo_position: member.photoPosition || null,
    display_order: index + 1,
    is_active: true,
  })),
  ...magicExisting.map((member, index) => ({
    name: member.name,
    section: TEAM_SECTIONS.MAGIC,
    role: member.role || null,
    category: 'existing',
    year: member.year || null,
    department: member.department || null,
    designation: null,
    image_url: member.imageUrl || null,
    linkedin_url: member.linkedin || null,
    photo_position: null,
    display_order: index + 1,
    is_active: true,
  })),
  ...magicProspective.map((member, index) => ({
    name: member.name,
    section: TEAM_SECTIONS.MAGIC,
    role: member.role || null,
    category: 'prospective',
    year: member.year || null,
    department: member.department || null,
    designation: null,
    image_url: member.imageUrl || null,
    linkedin_url: member.linkedin || null,
    photo_position: null,
    display_order: index + 1,
    is_active: true,
  })),
  ...scopeMembers.map((member, index) => ({
    name: member.name,
    section: TEAM_SECTIONS.SCOPE,
    role: member.role || null,
    category: null,
    year: null,
    department: member.department || null,
    designation: member.department || null,
    image_url: member.imageUrl || null,
    linkedin_url: member.linkedin || null,
    photo_position: null,
    display_order: index + 1,
    is_active: true,
  })),
]
