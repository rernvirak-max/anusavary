import { api, ensureCsrf, unwrapList, unwrapRecord } from '@/services/api'

let cachedLimits = null

function extensionOf(name) {
  const match = String(name || '')
    .toLowerCase()
    .match(/\.([a-z0-9]+)$/)
  return match ? match[1] : ''
}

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
  cachedLimits = {
    allowedTypes: Array.isArray(raw.allowed_types) ? raw.allowed_types : [],
    allowedExtensions: Array.isArray(raw.allowed_extensions)
      ? raw.allowed_extensions.map(ext =>
          String(ext).replace(/^\./, '').toLowerCase()
        )
      : [],
    maxBytes: Number(raw.max_bytes) || 0,
    maxKilobytes: Number(raw.max_kilobytes) || 0,
    message: raw.message || ''
  }
  return cachedLimits
}

export function acceptFromLimits(limits) {
  const extensions = limits?.allowedExtensions || []
  return extensions.map(ext => `.${ext}`).join(',')
}

export function validateUploadFile(file, limits) {
  const message = limitsMessage(limits)
  if (!limits?.allowedExtensions?.length || !limits.maxBytes) {
    return { ok: false, message: 'Upload limits could not be loaded.' }
  }
  const ext = extensionOf(file?.name)
  if (!limits.allowedExtensions.includes(ext)) {
    return { ok: false, message }
  }
  if (file.size > limits.maxBytes) {
    return { ok: false, message }
  }
  return { ok: true, message: '' }
}

export function canPreviewFile(file) {
  const type = String(file?.type || '').toLowerCase()
  return ['image/jpeg', 'image/png', 'image/webp'].includes(type)
}

export function normalizeUploadResult(row, fileName) {
  const status = String(row?.status || '').toLowerCase()
  const known = ['created', 'duplicate', 'rejected']
  return {
    status: known.includes(status) ? status : 'rejected',
    photoId: row?.photo_id ? String(row.photo_id) : '',
    message: row?.message || '',
    processingStatus: row?.processing_status || null,
    originalName: row?.original_name || fileName || '',
    trashed: Boolean(row?.trashed),
    restore: Boolean(row?.restore)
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
