import { api, ensureCsrf } from '@/services/api'

export const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/heic',
  'image/heif',
  'image/tiff',
  'image/webp'
]

export const ALLOWED_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.heic',
  '.heif',
  '.tif',
  '.tiff',
  '.webp'
]

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

export const REJECT_MESSAGE =
  'Use JPEG, PNG, HEIC, TIFF or WebP, up to 50 MB each.'

function extensionOf(name) {
  const match = String(name || '')
    .toLowerCase()
    .match(/\.[a-z0-9]+$/)
  return match ? match[0] : ''
}

export function validateUploadFile(file) {
  const type = String(file?.type || '').toLowerCase()
  const ext = extensionOf(file?.name)
  const typeOk = !type || ALLOWED_TYPES.includes(type)
  const extOk = ALLOWED_EXTENSIONS.includes(ext)
  if (!typeOk && !extOk) {
    return { ok: false, message: REJECT_MESSAGE }
  }
  if (type && !ALLOWED_TYPES.includes(type) && !extOk) {
    return { ok: false, message: REJECT_MESSAGE }
  }
  if (!type && !extOk) {
    return { ok: false, message: REJECT_MESSAGE }
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: REJECT_MESSAGE }
  }
  return { ok: true, message: '' }
}

export function canPreviewFile(file) {
  const type = String(file?.type || '').toLowerCase()
  return ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(type)
}

function resultRows(payload) {
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.results)) return payload.results
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === 'object') return [payload]
  return []
}

export function normalizeUploadResult(row, fileName) {
  const status = String(row?.status || row?.result || '').toLowerCase()
  const photoId =
    row?.photo_id ||
    row?.photoId ||
    row?.photo?.uuid ||
    row?.photo?.id ||
    row?.duplicate_of ||
    row?.existing_photo_id ||
    ''
  const known = ['created', 'duplicate', 'rejected']
  return {
    status: known.includes(status) ? status : 'created',
    photoId: photoId ? String(photoId) : '',
    message: row?.message || '',
    fileName: row?.original_name || row?.file_name || fileName || ''
  }
}

export async function uploadPhotoFile(
  file,
  fields,
  { onProgress, signal } = {}
) {
  await ensureCsrf()
  const body = new FormData()
  body.append('files[]', file)
  body.append('visibility', 'private')
  if (fields?.album) body.append('album', fields.album)
  if (fields?.people) body.append('people', fields.people)
  if (fields?.place) body.append('place', fields.place)
  if (fields?.takenStart) body.append('taken_start', fields.takenStart)

  const { data } = await api.post('/api/uploads', body, {
    signal,
    onUploadProgress: event => {
      if (!event.total) return
      onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
  })

  const rows = resultRows(data).map(row =>
    normalizeUploadResult(row, file.name)
  )
  return rows[0] || normalizeUploadResult({ status: 'created' }, file.name)
}
