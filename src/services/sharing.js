import { api, unwrapList, unwrapRecord } from '@/services/api'
import { normalizePhoto, photoRouteId } from '@/services/photos'

export const VISIBILITIES = ['private', 'shared', 'family']

export function visibilityLabel(value) {
  if (value === 'family') return 'Family'
  if (value === 'shared') return 'Shared with specific people'
  return 'Private'
}

export function visibilitySummary(visibility, people = []) {
  if (visibility === 'family') {
    return 'Everyone in the family archive can see this.'
  }
  if (visibility === 'shared') {
    if (!people.length) return 'Choose the people who can see this.'
    const names = people
      .map(person => person.name || person.email)
      .filter(Boolean)
    return `Visible to ${names.join(', ')}.`
  }
  return 'Only you and the Admin can see this.'
}

export function normalizePerson(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = raw.id ?? raw.user_id
  if (id == null) return null
  return {
    id,
    name: raw.name || raw.email || 'Family member',
    email: raw.email || '',
    role: raw.role || 'member'
  }
}

export async function listShareablePeople() {
  const paths = ['/api/users', '/api/family/members', '/api/directory']
  let lastError = null
  for (const path of paths) {
    try {
      const { data } = await api.get(path)
      return unwrapList(data).map(normalizePerson).filter(Boolean)
    } catch (error) {
      lastError = error
      if (error?.response?.status && error.response.status !== 403) {
        throw error
      }
    }
  }
  if (lastError) throw lastError
  return []
}

export async function updatePhotoSharing(photo, { visibility, userIds }) {
  const id = photoRouteId(photo)
  const { data } = await api.put(`/api/photos/${id}/sharing`, {
    visibility,
    user_ids: visibility === 'shared' ? userIds : []
  })
  return (
    normalizePhoto(unwrapRecord(data)) || {
      ...photo,
      visibility,
      shared_user_ids: visibility === 'shared' ? userIds : []
    }
  )
}

export async function updateAlbumSharing(albumId, { visibility, userIds }) {
  const { data } = await api.put(`/api/albums/${albumId}/sharing`, {
    visibility,
    user_ids: visibility === 'shared' ? userIds : []
  })
  return unwrapRecord(data)
}

export async function setAlbumMember(albumId, userId, permission) {
  const { data } = await api.put(`/api/albums/${albumId}/members/${userId}`, {
    permission
  })
  return unwrapRecord(data)
}

export async function removeAlbumMember(albumId, userId) {
  await api.delete(`/api/albums/${albumId}/members/${userId}`)
}
