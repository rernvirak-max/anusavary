import { api, unwrapList, unwrapRecord } from '@/services/api'
import { normalizePhoto } from '@/services/photos'
import { normalizePerson } from '@/services/sharing'

export function normalizeAlbum(raw) {
  if (!raw || typeof raw !== 'object') return null
  const members = Array.isArray(raw.members)
    ? raw.members.map(member => ({
        ...normalizePerson(member.user || member),
        permission: member.permission || member.role || 'view'
      }))
    : []
  return {
    ...raw,
    id: raw.id,
    name: raw.name || 'Album',
    owner_id: raw.owner_id ?? null,
    visibility: raw.visibility || 'private',
    family_permission: raw.family_permission || 'view',
    permission: raw.permission || raw.my_permission || null,
    members,
    photos: unwrapList(raw.photos).map(normalizePhoto).filter(Boolean)
  }
}

export async function listAlbums() {
  const { data } = await api.get('/api/albums')
  return unwrapList(data).map(normalizeAlbum).filter(Boolean)
}

export async function getAlbum(albumId) {
  const { data } = await api.get(`/api/albums/${albumId}`)
  return normalizeAlbum(unwrapRecord(data) || data)
}

export async function addAlbumPhotos(albumId, photoIds) {
  const { data } = await api.post(`/api/albums/${albumId}/photos`, {
    photo_ids: photoIds
  })
  return normalizeAlbum(unwrapRecord(data) || data)
}
