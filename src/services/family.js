import { api, unwrapList, unwrapRecord } from '@/services/api'
import { normalizePerson } from '@/services/sharing'

export function inviteStatus(invite) {
  if (invite?.revoked_at) return 'revoked'
  if (invite?.accepted_at) return 'accepted'
  if (
    invite?.expires_at &&
    new Date(invite.expires_at).getTime() < Date.now()
  ) {
    return 'expired'
  }
  return 'pending'
}

export function normalizeInvite(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    id: raw.id,
    role: raw.role || 'member',
    url: raw.url || raw.link || '',
    token: raw.token || '',
    expires_at: raw.expires_at || null,
    accepted_at: raw.accepted_at || null,
    revoked_at: raw.revoked_at || null,
    created_at: raw.created_at || null,
    status: inviteStatus(raw)
  }
}

export async function listMembers() {
  const { data } = await api.get('/api/users')
  return unwrapList(data).map(normalizePerson).filter(Boolean)
}

export async function updateMemberRole(userId, role) {
  const { data } = await api.patch(`/api/users/${userId}`, { role })
  return normalizePerson(unwrapRecord(data))
}

export async function removeMember(userId) {
  await api.delete(`/api/users/${userId}`)
}

export async function listInvites() {
  const { data } = await api.get('/api/invitations')
  return unwrapList(data).map(normalizeInvite).filter(Boolean)
}

export async function createInvite(role = 'member') {
  const { data } = await api.post('/api/invitations', { role })
  return normalizeInvite(unwrapRecord(data) || data)
}

export async function revokeInvite(inviteId) {
  await api.delete(`/api/invitations/${inviteId}`)
}

export async function loadInvite(token) {
  const { data } = await api.get(`/api/invitations/${token}`)
  return normalizeInvite(unwrapRecord(data) || data)
}

export async function acceptInvite(token, { name, password }) {
  const { data } = await api.post(`/api/invitations/${token}/accept`, {
    name,
    password
  })
  return unwrapRecord(data)
}

export async function acceptPrivacyNotice() {
  try {
    const { data } = await api.post('/api/privacy-notice')
    return unwrapRecord(data)
  } catch (error) {
    if (error?.response?.status !== 404) throw error
    const { data } = await api.patch('/api/me', {
      privacy_notice_accepted: true
    })
    return unwrapRecord(data)
  }
}
