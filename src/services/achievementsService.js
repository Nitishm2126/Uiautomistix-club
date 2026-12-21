import { supabase } from '../lib/supabase'
import { cachedPublicQuery, invalidatePublicCache } from '../lib/queryCache'
import {
  ACHIEVEMENT_IMAGES_BUCKET,
  uploadAchievementImage as uploadAchievementImageToStorage,
} from './storageService'

export const ACHIEVEMENT_CATEGORIES = [
  'Competition Win',
  'Recognition',
  'Hackathon',
  'Certification',
  'Innovation',
  'Community Milestone',
  'Award',
]

export function isAchievementsSchemaMissing(err) {
  if (!err) return false
  const code = String(err.code || '')
  const msg = String(err.message || '')
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('Could not find the table') ||
    msg.includes('does not exist')
  )
}

export function normalizeAchievementImageUrls(rawUrls) {
  if (Array.isArray(rawUrls)) {
    return rawUrls.map((item) => String(item || '').trim()).filter(Boolean)
  }
  if (typeof rawUrls === 'string' && rawUrls.trim()) {
    try {
      const parsed = JSON.parse(rawUrls)
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item || '').trim()).filter(Boolean)
      }
    } catch {
      return [rawUrls.trim()]
    }
  }
  return []
}

/**
 * Validates optional external social URLs (http/https only) to prevent
 * invalid or unsafe URL protocols.
 */
export function validateOptionalSocialUrl(rawUrl, platformLabel = 'URL') {
  const trimmed = String(rawUrl || '').trim()
  if (!trimmed) {
    return { valid: true, url: null, error: '' }
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        url: null,
        error: `${platformLabel} must begin with http:// or https://`,
      }
    }
    return { valid: true, url: parsed.toString(), error: '' }
  } catch {
    return {
      valid: false,
      url: null,
      error: `Please enter a valid ${platformLabel} (e.g., https://...).`,
    }
  }
}

export function buildAchievementStorageFolder(achievementId, title) {
  if (achievementId) {
    return `achievements/${achievementId}`
  }
  const slug = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `achievements/${slug || 'draft'}`
}

function normalizeRow(row) {
  if (!row) return row
  return {
    ...row,
    image_urls: normalizeAchievementImageUrls(row.image_urls),
  }
}

export async function getPublishedAchievements() {
  return cachedPublicQuery('public:achievements', async () => {
    const { data, error } = await supabase
      .from('achievements')
      .select(
        'id,title,description,achievement_date,achievement_year,category,image_urls,instagram_url,linkedin_url,display_order,is_published,created_at'
      )
      .eq('is_published', true)
      .order('display_order', { ascending: true })
      .order('achievement_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })

    return {
      data: Array.isArray(data) ? data.map(normalizeRow) : [],
      error,
    }
  })
}

export async function getAllAchievements() {
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .order('display_order', { ascending: true })
    .order('achievement_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  return {
    data: Array.isArray(data) ? data.map(normalizeRow) : [],
    error,
  }
}

export async function createAchievement(payload) {
  const cleanPayload = {
    ...payload,
    image_urls: normalizeAchievementImageUrls(payload.image_urls),
  }

  const { data, error } = await supabase
    .from('achievements')
    .insert([cleanPayload])
    .select()
    .maybeSingle()

  if (!error) invalidatePublicCache('public:achievements')
  return { data: normalizeRow(data), error }
}

export async function updateAchievement(id, updates) {
  const cleanUpdates = { ...updates }
  if ('image_urls' in cleanUpdates) {
    cleanUpdates.image_urls = normalizeAchievementImageUrls(cleanUpdates.image_urls)
  }

  const { data, error } = await supabase
    .from('achievements')
    .update(cleanUpdates)
    .eq('id', id)
    .select()
    .maybeSingle()

  if (!error) invalidatePublicCache('public:achievements')
  return { data: normalizeRow(data), error }
}

export async function deleteAchievement(id) {
  const { error } = await supabase.from('achievements').delete().eq('id', id)
  if (!error) invalidatePublicCache('public:achievements')
  return { error }
}

export async function uploadAchievementImage(file, options = {}) {
  return uploadAchievementImageToStorage(file, {
    folder: options.folder || 'achievements/general',
    onProgress: options.onProgress,
  })
}

/**
 * Updates `display_order` sequentially across a list of `{ id, display_order }` updates.
 */
export async function reorderAchievements(orderedPairs) {
  const tasks = (orderedPairs || []).map((item, idx) =>
    supabase
      .from('achievements')
      .update({
        display_order: Number.isFinite(Number(item.display_order))
          ? Number(item.display_order)
          : idx + 1,
      })
      .eq('id', item.id)
  )

  const results = await Promise.all(tasks)
  const failed = results.find((res) => res.error)
  if (!failed) invalidatePublicCache('public:achievements')
  return { error: failed?.error || null }
}

export { ACHIEVEMENT_IMAGES_BUCKET }
