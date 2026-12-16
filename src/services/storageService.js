import { supabase } from '../lib/supabase'

export const TEAM_PHOTOS_BUCKET = 'team-photos'
export const ACTIVITY_IMAGES_BUCKET = 'activity-images'
export const RECOGNITION_IMAGES_BUCKET = 'recognition-images'
export const ACHIEVEMENT_IMAGES_BUCKET = 'achievement-images'

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp'])
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

function getFileExtension(name = '') {
  const parts = String(name).toLowerCase().split('.')
  return parts.length > 1 ? parts.pop() : ''
}

function inferMimeType(file) {
  if (file?.type && ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return file.type.toLowerCase() === 'image/jpg' ? 'image/jpeg' : file.type.toLowerCase()
  }
  const ext = getFileExtension(file?.name)
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  return ''
}

export function validateImageFile(file) {
  if (!file) {
    return { valid: false, contentType: '', error: new Error('No image file selected.') }
  }

  const ext = getFileExtension(file.name)
  const mime = (file.type || '').toLowerCase()
  const mimeAllowed = mime ? ALLOWED_MIME_TYPES.has(mime) : false
  const extAllowed = ALLOWED_EXTENSIONS.has(ext)

  if (!mimeAllowed && !extAllowed) {
    return {
      valid: false,
      contentType: '',
      error: new Error('Unsupported image type. Please upload JPG, JPEG, PNG, or WebP files.'),
    }
  }

  if (file.size <= 0) {
    return {
      valid: false,
      contentType: '',
      error: new Error('Selected image file is empty.'),
    }
  }

  if (file.size > MAX_BYTES) {
    return {
      valid: false,
      contentType: '',
      error: new Error('Image size must be 5 MB or smaller.'),
    }
  }

  return { valid: true, contentType: inferMimeType(file) || 'image/jpeg', error: null }
}

export function extractStoragePathFromPublicUrl(url, bucket) {
  if (!url || !bucket) return null
  const marker = `/storage/v1/object/public/${bucket}/`
  const idx = url.indexOf(marker)
  if (idx === -1) return null
  const rawPath = url.slice(idx + marker.length).split('?')[0]
  if (!rawPath) return null
  try {
    return decodeURIComponent(rawPath)
  } catch {
    return rawPath
  }
}

export function isSupabaseStorageUrl(url, bucket) {
  return Boolean(extractStoragePathFromPublicUrl(url, bucket))
}

export async function removeStorageImageByUrl(url, bucket) {
  const objectPath = extractStoragePathFromPublicUrl(url, bucket)
  if (!objectPath) {
    return { removed: false, error: null }
  }

  const { error } = await supabase.storage.from(bucket).remove([objectPath])
  if (error) {
    return { removed: false, error }
  }
  return { removed: true, error: null }
}

/**
 * Validate and upload an image file into a Supabase Storage bucket,
 * returning its public URL and object path.
 */
async function uploadImageToBucket({ bucket, folder, file, defaultBaseName, onProgress }) {
  onProgress?.(10)
  const validation = validateImageFile(file)
  if (!validation.valid) {
    onProgress?.(0)
    return { url: '', path: '', error: validation.error }
  }

  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const filePath = `${folder}/${Date.now()}-${safeName || `${defaultBaseName}.jpg`}`

  onProgress?.(40)
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      contentType: validation.contentType,
      upsert: true,
    })

  if (uploadError) {
    onProgress?.(0)
    return { url: '', path: '', error: uploadError }
  }

  onProgress?.(85)
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath)
  onProgress?.(100)

  return {
    url: data?.publicUrl || '',
    path: filePath,
    error: null,
  }
}

/**
 * Upload a team member profile photo to Supabase Storage (`team-photos` bucket).
 */
export async function uploadTeamPhoto(file, section = 'general', options = {}) {
  const normalizedSection =
    section === 'office_bearers'
      ? 'office-bearers'
      : (section || 'general').replace(/[^a-z0-9_-]+/gi, '-').toLowerCase()

  return uploadImageToBucket({
    bucket: TEAM_PHOTOS_BUCKET,
    folder: normalizedSection,
    file,
    defaultBaseName: 'avatar',
    onProgress: options.onProgress,
  })
}

/**
 * Upload an activity poster/image to Supabase Storage (`activity-images` bucket).
 */
export async function uploadActivityImage(file, options = {}) {
  return uploadImageToBucket({
    bucket: ACTIVITY_IMAGES_BUCKET,
    folder: 'activities',
    file,
    defaultBaseName: 'activity',
    onProgress: options.onProgress,
  })
}

/**
 * Upload a Global Recognition poster image to Supabase Storage (`recognition-images` bucket).
 */
export async function uploadRecognitionImage(file, options = {}) {
  return uploadImageToBucket({
    bucket: RECOGNITION_IMAGES_BUCKET,
    folder: 'global-recognition',
    file,
    defaultBaseName: 'recognition-poster',
    onProgress: options.onProgress,
  })
}

/**
 * Upload an Achievement image to Supabase Storage (`achievement-images` bucket),
 * organized cleanly under an achievement-specific folder.
 */
export async function uploadAchievementImage(file, options = {}) {
  const safeFolder = String(options.folder || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/g, '-')
    .replace(/^\/+|\/+$/g, '')

  return uploadImageToBucket({
    bucket: ACHIEVEMENT_IMAGES_BUCKET,
    folder: safeFolder || 'general',
    file,
    defaultBaseName: 'achievement',
    onProgress: options.onProgress,
  })
}

/**
 * Fetch a local /assets/... file from the app origin, upload it to Supabase Storage,
 * verify that the resulting public URL responds HTTP 200, and return the public URL.
 */
export async function migrateLocalAssetToStorage({ localUrl, bucket, objectPath }) {
  if (!localUrl || !bucket || !objectPath) {
    return { url: '', error: new Error('Missing migration asset parameters.') }
  }

  const response = await fetch(localUrl)
  if (!response.ok) {
    return {
      url: '',
      error: new Error(`Unable to fetch local asset "${localUrl}" (HTTP ${response.status}).`),
    }
  }

  const blob = await response.blob()
  if (!blob || blob.size === 0) {
    return { url: '', error: new Error(`Local asset "${localUrl}" is empty.`) }
  }

  const contentType =
    blob.type && ALLOWED_MIME_TYPES.has(blob.type.toLowerCase())
      ? blob.type.toLowerCase()
      : getFileExtension(objectPath) === 'png'
      ? 'image/png'
      : getFileExtension(objectPath) === 'webp'
      ? 'image/webp'
      : 'image/jpeg'

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(objectPath, blob, {
      cacheControl: '3600',
      contentType,
      upsert: true,
    })

  if (uploadError) {
    return { url: '', error: uploadError }
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath)
  const publicUrl = data?.publicUrl || ''
  if (!publicUrl) {
    return { url: '', error: new Error(`Failed to generate public URL for "${objectPath}".`) }
  }

  const verifyRes = await fetch(publicUrl, { method: 'HEAD' })
  if (!verifyRes.ok) {
    return {
      url: '',
      error: new Error(`Uploaded image URL failed verification (HTTP ${verifyRes.status}).`),
    }
  }

  return { url: publicUrl, error: null }
}
