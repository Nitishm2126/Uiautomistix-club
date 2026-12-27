import { supabase } from '../lib/supabase'
import { getAllActivities, isUpcomingActivity } from './activitiesService'
import { getAllAnnouncements } from './announcementsService'
import { getAllTeamMembers } from './teamService'
import { getRegistrationLink } from './siteSettingsService'
import { getAdminRecognition } from './recognitionService'
import { getAllAchievements, isAchievementsSchemaMissing } from './achievementsService'

function toTimestamp(value) {
  if (!value) return 0
  const ms = new Date(value).getTime()
  return Number.isFinite(ms) ? ms : 0
}

function sortByRecency(rows, primaryField = 'updated_at', secondaryField = 'created_at') {
  return [...(rows || [])].sort((a, b) => {
    const tB = toTimestamp(b?.[primaryField]) || toTimestamp(b?.[secondaryField])
    const tA = toTimestamp(a?.[primaryField]) || toTimestamp(a?.[secondaryField])
    return tB - tA
  })
}

/**
 * Fetches live dashboard metrics and insights in a single parallel batch
 * across existing Supabase services without duplicate queries or synthetic records.
 */
export async function getDashboardOverview() {
  const [
    activitiesRes,
    announcementsRes,
    teamRes,
    regLinkRes,
    recognitionRes,
    achievementsRes,
    storageRes,
  ] = await Promise.all([
    getAllActivities(),
    getAllAnnouncements(),
    getAllTeamMembers(),
    getRegistrationLink(),
    getAdminRecognition(),
    getAllAchievements(),
    supabase.storage.listBuckets().catch((err) => ({ data: null, error: err })),
  ])

  const moduleErrors = []
  if (activitiesRes.error) {
    moduleErrors.push(`Activities: ${activitiesRes.error.message}`)
  }
  if (announcementsRes.error) {
    moduleErrors.push(`Announcements: ${announcementsRes.error.message}`)
  }
  if (teamRes.error) {
    moduleErrors.push(`Team: ${teamRes.error.message}`)
  }
  if (regLinkRes.error) {
    moduleErrors.push(`Registration Link: ${regLinkRes.error.message}`)
  }
  if (recognitionRes.error && !recognitionRes.schemaMissing) {
    moduleErrors.push(`Global Recognition: ${recognitionRes.error.message}`)
  }
  const achievementsSchemaMissing = isAchievementsSchemaMissing(achievementsRes.error)
  if (achievementsRes.error && !achievementsSchemaMissing) {
    moduleErrors.push(`Achievements: ${achievementsRes.error.message}`)
  }

  const achievements = achievementsRes.error ? [] : achievementsRes.data || []

  const activities = activitiesRes.error ? [] : activitiesRes.data || []
  const publishedActivities = activities.filter((item) => item.is_published !== false)
  const upcomingActivities = activities.filter((item) => isUpcomingActivity(item))
  const activitiesWithRegLink = activities.filter((item) =>
    Boolean(item.registration_url && String(item.registration_url).trim())
  )
  const years = [...new Set(activities.map((a) => Number(a.year)).filter(Boolean))].sort(
    (a, b) => a - b
  )
  const recentActivities = sortByRecency(activities, 'updated_at', 'created_at').slice(0, 4)

  const announcements = announcementsRes.error ? [] : announcementsRes.data || []
  const activeAnnouncements = announcements.filter((item) => Boolean(item.is_active))
  const recentAnnouncements = sortByRecency(announcements, 'created_at', 'created_at').slice(0, 3)

  const teamMembers = teamRes.error ? [] : teamRes.data || []
  const activeTeamMembers = teamMembers.filter((m) => m.is_active !== false)
  const officeBearersCount = teamMembers.filter((m) => m.section === 'office_bearers').length
  const magicCount = teamMembers.filter((m) => m.section === 'magic').length
  const scopeCount = teamMembers.filter((m) => m.section === 'scope').length
  const recentTeamUpdates = sortByRecency(teamMembers, 'updated_at', 'created_at').slice(0, 3)

  const recognitionEntries = recognitionRes.entries || []
  const currentChampion =
    recognitionEntries.find((entry) => Boolean(entry.is_current)) || null

  const regUrl = (regLinkRes.url || '').trim()

  // Activity analytics breakdowns (derived strictly from live rows)
  const yearMap = new Map()
  const activityCategoryMap = new Map()
  activities.forEach((item) => {
    const yr = Number(item.year)
    if (yr) {
      const current = yearMap.get(yr) || { year: yr, count: 0, published: 0, draft: 0 }
      current.count += 1
      if (item.is_published !== false) {
        current.published += 1
      } else {
        current.draft += 1
      }
      yearMap.set(yr, current)
    }

    const cat = (item.category || 'General').trim() || 'General'
    activityCategoryMap.set(cat, (activityCategoryMap.get(cat) || 0) + 1)
  })

  const activitiesByYear = [...yearMap.values()].sort((a, b) => a.year - b.year)
  const activitiesByCategory = [...activityCategoryMap.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)

  // Achievement analytics breakdowns
  const recentAchievements = sortByRecency(achievements, 'updated_at', 'created_at').slice(0, 4)
  const achievementCategoryMap = new Map()
  achievements.forEach((item) => {
    const cat = (item.category || 'General').trim() || 'General'
    achievementCategoryMap.set(cat, (achievementCategoryMap.get(cat) || 0) + 1)
  })
  const achievementsByCategory = [...achievementCategoryMap.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)

  // Unified Recent Updates feed across all modules
  const unifiedUpdates = [
    ...activities.map((item) => ({
      id: `activity-${item.id}`,
      type: 'activity',
      typeLabel: 'Activity',
      title: item.title,
      subtitle: `${item.year || '—'} · ${item.category || 'Program'}`,
      statusLabel: item.is_published !== false ? 'Published' : 'Draft',
      statusTone: item.is_published !== false ? 'success' : 'neutral',
      timestamp: item.updated_at || item.created_at || null,
      to: '/admin/activities',
    })),
    ...achievements.map((item) => ({
      id: `achievement-${item.id}`,
      type: 'achievement',
      typeLabel: 'Achievement',
      title: item.title,
      subtitle: `${item.achievement_year || '—'}${item.category ? ` · ${item.category}` : ''}`,
      statusLabel: item.is_published ? 'Published' : 'Draft',
      statusTone: item.is_published ? 'success' : 'neutral',
      timestamp: item.updated_at || item.created_at || null,
      to: '/admin/achievements',
    })),
    ...teamMembers.map((item) => ({
      id: `team-${item.id}`,
      type: 'team',
      typeLabel: 'Team',
      title: item.name,
      subtitle: `${item.designation || item.role || item.section || 'Member'}`,
      statusLabel: item.is_active !== false ? 'Active' : 'Inactive',
      statusTone: item.is_active !== false ? 'accent' : 'neutral',
      timestamp: item.updated_at || item.created_at || null,
      to: '/admin/team',
    })),
    ...announcements.map((item) => ({
      id: `announcement-${item.id}`,
      type: 'announcement',
      typeLabel: 'Announcement',
      title: item.title,
      subtitle: item.description ? item.description.slice(0, 64) : 'Club notice',
      statusLabel: item.is_active ? 'Active' : 'Inactive',
      statusTone: item.is_active ? 'success' : 'neutral',
      timestamp: item.created_at || null,
      to: '/admin/announcements',
    })),
  ]
    .sort((a, b) => toTimestamp(b.timestamp) - toTimestamp(a.timestamp))
    .slice(0, 7)

  // Real client-side Global Search index (zero extra DB calls)
  const searchItems = [
    ...activities.map((item) => ({
      id: `act-${item.id}`,
      group: 'Activities',
      title: item.title,
      subtitle: `${item.year || ''} ${item.category || ''} ${item.venue || ''}`.trim(),
      status: item.is_published !== false ? 'Published' : 'Draft',
      to: '/admin/activities',
      keywords: [item.title, item.detail_title, item.category, item.year, item.venue, item.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    })),
    ...achievements.map((item) => ({
      id: `ach-${item.id}`,
      group: 'Achievements',
      title: item.title,
      subtitle: `${item.achievement_year || ''} ${item.category || ''}`.trim(),
      status: item.is_published ? 'Published' : 'Draft',
      to: '/admin/achievements',
      keywords: [item.title, item.category, item.achievement_year, item.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    })),
    ...teamMembers.map((item) => ({
      id: `team-${item.id}`,
      group: 'Team',
      title: item.name,
      subtitle: [item.designation || item.role, item.department, item.section]
        .filter(Boolean)
        .join(' · '),
      status: item.is_active !== false ? 'Active' : 'Inactive',
      to: '/admin/team',
      keywords: [item.name, item.role, item.designation, item.department, item.section, item.category]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    })),
    ...announcements.map((item) => ({
      id: `ann-${item.id}`,
      group: 'Announcements',
      title: item.title,
      subtitle: item.description ? item.description.slice(0, 60) : 'Announcement',
      status: item.is_active ? 'Active' : 'Inactive',
      to: '/admin/announcements',
      keywords: [item.title, item.description].filter(Boolean).join(' ').toLowerCase(),
    })),
    {
      id: 'club-reg-intake',
      group: 'Registrations',
      title: 'Club Membership Registration Intake',
      subtitle: regUrl ? 'Configured & ready' : 'Destination URL missing',
      status: regUrl ? 'Open' : 'Unconfigured',
      to: '/admin/club-registrations',
      keywords: `club registration intake membership form url ${regUrl}`.toLowerCase(),
    },
  ]

  const modulesChecked = [
    activitiesRes,
    announcementsRes,
    teamRes,
    regLinkRes,
    recognitionRes,
    achievementsRes,
  ]
  const databaseModulesOk = modulesChecked.filter((res) => !res.error).length
  const databaseConnected = !activitiesRes.error || !announcementsRes.error || !teamRes.error

  const fetchedAt = new Date().toISOString()

  return {
    fetchedAt,
    error: moduleErrors.length > 0 ? moduleErrors.join(' · ') : '',
    activities: {
      total: activities.length,
      published: publishedActivities.length,
      draft: Math.max(0, activities.length - publishedActivities.length),
      upcoming: upcomingActivities.length,
      withRegistration: activitiesWithRegLink.length,
      publishRate:
        activities.length > 0
          ? Math.round((publishedActivities.length / activities.length) * 100)
          : 0,
      yearSpan:
        years.length > 1
          ? `${years[0]}–${years[years.length - 1]}`
          : years.length === 1
            ? String(years[0])
            : '—',
      recent: recentActivities,
      upcomingItems: upcomingActivities.slice(0, 4),
      byYear: activitiesByYear,
      byCategory: activitiesByCategory,
    },
    announcements: {
      total: announcements.length,
      active: activeAnnouncements.length,
      inactive: Math.max(0, announcements.length - activeAnnouncements.length),
      activeRate:
        announcements.length > 0
          ? Math.round((activeAnnouncements.length / announcements.length) * 100)
          : 0,
      recent: recentAnnouncements,
    },
    team: {
      total: teamMembers.length,
      active: activeTeamMembers.length,
      officeBearers: officeBearersCount,
      magic: magicCount,
      scope: scopeCount,
      recent: recentTeamUpdates,
    },
    registrations: {
      isOpen: Boolean(regUrl),
      url: regUrl,
      updatedAt: regLinkRes.updatedAt || null,
    },
    recognition: {
      schemaMissing: Boolean(recognitionRes.schemaMissing),
      isPublished: recognitionRes.settings
        ? recognitionRes.settings.is_published !== false
        : false,
      heading: recognitionRes.settings?.heading || 'Global Recognition',
      entryCount: recognitionEntries.length,
      currentChampion,
    },
    achievements: {
      schemaMissing: achievementsSchemaMissing,
      total: achievements.length,
      published: achievements.filter((item) => Boolean(item.is_published)).length,
      recent: recentAchievements,
      byCategory: achievementsByCategory,
    },
    recentUpdates: unifiedUpdates,
    searchItems,
    systemHealth: {
      databaseConnected,
      databaseModulesOk,
      databaseModulesTotal: modulesChecked.length,
      storageReachable: !storageRes?.error,
      storageError: storageRes?.error?.message || '',
      storageBucketCount: Array.isArray(storageRes?.data) ? storageRes.data.length : null,
      checkedAt: fetchedAt,
    },
  }
}
