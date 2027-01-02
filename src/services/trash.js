import { api, unwrapList, unwrapRecord } from '@/services/api'
import { normalizePhoto, photoRouteId } from '@/services/photos'

const RETENTION_DAYS = 30

export function daysLeft(item) {
  if (Number.isFinite(Number(item?.days_left))) return Number(item.days_left)
  const purge = item?.purge_at || item?.expires_at
  if (purge) {
    const ms = new Date(purge).getTime() - Date.now()
    return Math.max(0, Math.ceil(ms / 86400000))
  }
  const deleted = item?.deleted_at
  if (!deleted) return RETENTION_DAYS
  const elapsed = Math.floor(
    (Date.now() - new Date(deleted).getTime()) / 86400000
  )
  return Math.max(0, RETENTION_DAYS - elapsed)
}

export function normalizeTrashItem(raw) {
  const photo = normalizePhoto(raw?.photo || raw)
  if (!photo) return null
  return {
    ...photo,
    deleted_at: raw?.deleted_at || photo.deleted_at || null,
    purge_at: raw?.purge_at || photo.purge_at || null,
    days_left: daysLeft(raw?.photo ? { ...photo, ...raw } : photo),
    removed_by_admin: Boolean(raw?.removed_by_admin || photo.removed_by_admin)
  }
}

export async function listTrash() {
  const { data } = await api.get('/api/trash')
  return unwrapList(data).map(normalizeTrashItem).filter(Boolean)
}

export async function trashPhoto(photo) {
  const id = photoRouteId(photo)
  const { data } = await api.delete(`/api/photos/${id}`)
  return normalizeTrashItem(unwrapRecord(data) || photo)
}

export async function bulkTrashPhotosFallback(photos) {
  const results = []
  for (const photo of photos) {
    try {
      await trashPhoto(photo)
      results.push({ id: photoRouteId(photo), ok: true })
    } catch {
      results.push({ id: photoRouteId(photo), ok: false })
    }
  }
  return results
}

export async function restorePhoto(photo) {
  const id = photoRouteId(photo)
  const { data } = await api.post(`/api/trash/${id}/restore`)
  return normalizePhoto(unwrapRecord(data) || photo)
}

export async function deletePhotoForever(photo) {
  const id = photoRouteId(photo)
  await api.delete(`/api/trash/${id}`)
}

export async function emptyTrash(items) {
  for (const item of items) {
    await deletePhotoForever(item)
  }
}

export async function hidePhoto(photo) {
  const id = photoRouteId(photo)
  const { data } = await api.post(`/api/admin/photos/${id}/hide`)
  return normalizePhoto(unwrapRecord(data) || photo)
}

export async function adminTrashPhoto(photo) {
  const id = photoRouteId(photo)
  await api.delete(`/api/admin/photos/${id}`)
}
