import { api, ensureCsrf, unwrapList, unwrapRecord } from '@/services/api'
import { isVideo, mimeOf } from '@/utils/media'

let cachedLimits = null

function extensionOf(name) {
  const match = String(name || '')
    .toLowerCase()
    .match(/\.([a-z0-9]+)$/)
  return match ? match[1] : ''
}

const IMAGE_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'heif',
  'tif',
  'tiff',
  'gif'
]
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'm4v', 'webm', 'mkv']

export function limitsMessage(limits) {
  return (
    limits?.message ||
    'Allowed types and size come from the archive upload limits.'
  )
}

export async function fetchUploadLimits() {
  if (cachedLimits) return cachedLimits
  const { data } = await api.get('/api/uploads/limits')
  const raw = unwrapRecord(data) || {}
  const allowedExtensions = Array.isArray(raw.allowed_extensions)
    ? raw.allowed_extensions.map(ext =>
        String(ext).replace(/^\./, '').toLowerCase()
      )
    : []
  cachedLimits = {
    allowedTypes: Array.isArray(raw.allowed_types) ? raw.allowed_types : [],
    allowedExtensions,
    maxBytes: Number(raw.max_bytes) || 0,
    maxKilobytes: Number(raw.max_kilobytes) || 0,
    message: raw.message || ''
  }
  return cachedLimits
}

export function acceptFromLimits(limits, { chunked = false } = {}) {
  const extensions = new Set(limits?.allowedExtensions || [])
  for (const ext of IMAGE_EXTENSIONS) extensions.add(ext)
  if (chunked) {
    for (const ext of VIDEO_EXTENSIONS) extensions.add(ext)
  }
  const list = [...extensions]
  if (!list.length) {
    return chunked
      ? 'image/*,video/*,.heic,.heif,.tif,.tiff,.mp4,.mov,.webm'
      : 'image/*,.heic,.heif,.tif,.tiff'
  }
  return list.map(ext => `.${ext}`).join(',')
}

export function validateUploadFile(file, limits, { chunked = false } = {}) {
  const message = limitsMessage(limits)
  const ext = extensionOf(file?.name)
  const video = isVideo(file)

  if (video && !chunked) {
    return {
      ok: false,
      message:
        'Video uploads need the new chunked upload API. Deploy the engine update, then try again.'
    }
  }

  const allowed = new Set(limits?.allowedExtensions || IMAGE_EXTENSIONS)
  if (chunked) {
    for (const item of VIDEO_EXTENSIONS) allowed.add(item)
  }

  if (ext && !allowed.has(ext) && limits?.allowedExtensions?.length) {
    // When limits omit videos but chunked is on, still allow common video types.
    if (!(chunked && VIDEO_EXTENSIONS.includes(ext))) {
      return { ok: false, message }
    }
  }

  if (!chunked && limits?.maxBytes && file.size > limits.maxBytes) {
    return { ok: false, message }
  }

  if (!ext && !mimeOf(file)) {
    return { ok: false, message: 'This file type is not supported.' }
  }

  return { ok: true, message: '' }
}

export function canPreviewFile(file) {
  const type = String(file?.type || '').toLowerCase()
  if (['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(type)) {
    return true
  }
  if (type.startsWith('video/')) return true
  return false
}

export function normalizeUploadResult(row, fileName) {
  const status = String(row?.status || '').toLowerCase()
  const known = ['created', 'duplicate', 'rejected']
  const photo =
    row?.photo || row?.media
      ? row.photo || row.media
      : row?.photo_id
        ? { id: row.photo_id, uuid: row.photo_id }
        : null
  return {
    status: known.includes(status) ? status : 'rejected',
    photoId: row?.photo_id
      ? String(row.photo_id)
      : photo?.uuid || photo?.id
        ? String(photo.uuid || photo.id)
        : '',
    message: row?.message || '',
    processingStatus:
      row?.processing_status || photo?.processing_status || null,
    originalName: row?.original_name || fileName || '',
    trashed: Boolean(row?.trashed),
    restore: Boolean(row?.restore),
    photo
  }
}

function peopleList(value) {
  if (Array.isArray(value)) {
    return value.map(name => String(name || '').trim()).filter(Boolean)
  }
  return String(value || '')
    .split(',')
    .map(name => name.trim())
    .filter(Boolean)
}

async function resolveAlbumId(value) {
  const trimmed = String(value || '').trim()
  if (!trimmed) return null
  if (/^\d+$/.test(trimmed)) return Number(trimmed)
  try {
    const { data } = await api.get('/api/albums')
    const match = unwrapList(data).find(
      album => String(album.name || '').toLowerCase() === trimmed.toLowerCase()
    )
    return match?.id ?? null
  } catch {
    return null
  }
}

export async function createUploadBatch(fields) {
  await ensureCsrf()
  const date =
    fields?.dateDraft && typeof fields.dateDraft === 'object'
      ? fields.dateDraft
      : null
  const albumId = fields?.albumId
    ? Number(fields.albumId) || fields.albumId
    : await resolveAlbumId(fields?.album)
  const dateFields = date?.date_precision
    ? {
        date_precision: date.date_precision,
        date_approximate: Boolean(date.date_approximate),
        year: date.year,
        month: date.month,
        day: date.day,
        date: date.date,
        decade: date.decade
      }
    : {}
  const { data } = await api.post('/api/upload-batches', {
    album_id: albumId || null,
    people: peopleList(fields?.people),
    place: fields?.place || null,
    ...dateFields
  })
  const batch = unwrapRecord(data)
  return batch?.id ? String(batch.id) : ''
}

export async function uploadPhotoFile(
  file,
  batchId,
  { onProgress, signal } = {}
) {
  await ensureCsrf()
  const body = new FormData()
  body.append('file', file)
  if (batchId) body.append('batch_id', batchId)

  try {
    const { data } = await api.post('/api/uploads', body, {
      signal,
      onUploadProgress: event => {
        if (!event.total) return
        onProgress?.(Math.round((event.loaded / event.total) * 100))
      }
    })
    const row = Array.isArray(data?.results) ? data.results[0] : null
    return normalizeUploadResult(row || { status: 'rejected' }, file.name)
  } catch (error) {
    const row = error?.response?.data?.results?.[0]
    if (error?.response?.status === 422 && row) {
      return normalizeUploadResult(row, file.name)
    }
    throw error
  }
}
