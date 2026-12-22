import { api, apiBaseUrl, unwrapList, unwrapRecord } from '@/services/api'

const SCOPES = new Set(['mine', 'shared', 'all'])

export function photoRouteId(photo) {
  return String(photo?.uuid || photo?.id || '')
}

export function variantUrl(photo, variant) {
  const id = photoRouteId(photo)
  if (!id) return ''
  return `${apiBaseUrl}/api/photos/${id}/${variant}`
}

export function normalizePhoto(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = photoRouteId(raw)
  const status = String(raw.processing_status || 'ready').toLowerCase()
  return {
    ...raw,
    id: raw.id ?? id,
    uuid: raw.uuid || id,
    processing_status: status,
    thumb_url: raw.thumb_url || (id ? variantUrl({ uuid: id }, 'thumb') : ''),
    web_url: raw.web_url || (id ? variantUrl({ uuid: id }, 'web') : ''),
    original_url:
      raw.original_url || (id ? variantUrl({ uuid: id }, 'original') : ''),
    owner_id: raw.owner_id ?? null,
    date_approximate: Boolean(raw.date_approximate),
    caption: raw.caption ?? '',
    story: raw.story ?? '',
    visibility: raw.visibility || 'private',
    shared_user_ids: Array.isArray(raw.shared_user_ids)
      ? raw.shared_user_ids
      : Array.isArray(raw.user_ids)
        ? raw.user_ids
        : [],
    hidden: Boolean(raw.hidden),
    removed_by_admin: Boolean(raw.removed_by_admin)
  }
}

export function normalizePhotoPage(payload) {
  const rows = unwrapList(payload).map(normalizePhoto).filter(Boolean)
  const meta =
    payload?.meta && typeof payload.meta === 'object' ? payload.meta : payload
  const page = Number(meta?.current_page || meta?.page || 1)
  const last = Number(meta?.last_page || meta?.lastPage || 0)
  const nextUrl = meta?.next_page_url || payload?.links?.next || ''
  const hasMore = Boolean(nextUrl) || (last > 0 && page < last)
  return { photos: rows, page, hasMore }
}

export async function listPhotos({
  scope = 'all',
  page = 1,
  perPage = 50,
  q,
  fromYear,
  toYear,
  album,
  undated
} = {}) {
  const { data } = await api.get('/api/photos', {
    params: {
      scope: SCOPES.has(scope) ? scope : 'all',
      page,
      per_page: perPage,
      q: q || undefined,
      from_year: fromYear || undefined,
      to_year: toYear || undefined,
      album: album || undefined,
      undated: undated ? 1 : undefined
    }
  })
  return normalizePhotoPage(data)
}

export async function timelineSummary(scope = 'all') {
  const { data } = await api.get('/api/timeline/summary', {
    params: { scope: SCOPES.has(scope) ? scope : 'all' }
  })
  const payload = unwrapRecord(data) || data || {}
  const years = Array.isArray(payload.years) ? payload.years : []
  return {
    years: years
      .map(row => ({
        year: Number(row.year),
        count: Number(row.count) || 0
      }))
      .filter(row => Number.isFinite(row.year)),
    undated: Number(payload.undated) || 0
  }
}

export async function getPhoto(id) {
  const { data } = await api.get(`/api/photos/${id}`)
  return normalizePhoto(unwrapRecord(data))
}

export async function retryPhoto(id) {
  const { data } = await api.post(`/api/photos/${id}/processing/retry`)
  return normalizePhoto(unwrapRecord(data))
}

export async function updatePhoto(id, fields) {
  const { data } = await api.patch(`/api/photos/${id}`, fields)
  return normalizePhoto(unwrapRecord(data))
}

export function normalizeBulkResults(payload) {
  const rows = Array.isArray(payload?.results)
    ? payload.results
    : Array.isArray(payload?.data)
      ? payload.data
      : []
  return rows.map(row => {
    const status = String(row.status || '').toLowerCase()
    const known = ['updated', 'forbidden', 'not_found']
    return {
      id: String(row.photo_id || row.uuid || row.id || ''),
      status: known.includes(status) ? status : 'not_found',
      message: row.message || '',
      photo: row.photo ? normalizePhoto(row.photo) : null
    }
  })
}

export async function bulkUpdatePhotos(ids, fields) {
  const { data } = await api.post('/api/photos/bulk', {
    photo_ids: ids,
    ...fields
  })
  return normalizeBulkResults(data)
}
