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
  const [activitiesRes, announcementsRes, teamRes, regLinkRes, recognitionRes, achievementsRes] =
    await Promise.all([
      getAllActivities(),
      getAllAnnouncements(),
      getAllTeamMembers(),
      getRegistrationLink(),
      getAdminRecognition(),
      getAllAchievements(),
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

  return {
    fetchedAt: new Date().toISOString(),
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
    },
  }
}
