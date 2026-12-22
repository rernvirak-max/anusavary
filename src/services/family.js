import { api, unwrapRecord } from '@/services/api'
import { normalizePerson } from '@/services/sharing'

export function inviteAcceptUrl(token) {
  if (!token) return ''
  return `${window.location.origin}/invite/${token}`
}

export function normalizeInvite(raw) {
  if (!raw || typeof raw !== 'object') return null
  const token = raw.token || ''
  return {
    id: raw.id,
    role: raw.role || 'member',
    token,
    accept_path: raw.accept_path || '',
    url: raw.url || raw.link || inviteAcceptUrl(token),
    expires_at: raw.expires_at || null,
    accepted_at: raw.accepted_at || null,
    revoked_at: raw.revoked_at || null,
    created_at: raw.created_at || null,
    status: raw.status || 'pending'
  }
}

export async function loadFamily() {
  const { data } = await api.get('/api/family')
  const payload = unwrapRecord(data) || data || {}
  return {
    members: (payload.members || []).map(normalizePerson).filter(Boolean),
    invitations: (payload.invitations || [])
      .map(normalizeInvite)
      .filter(Boolean)
  }
}

export async function updateMemberRole(userId, role) {
  const { data } = await api.patch(`/api/users/${userId}/role`, { role })
  return unwrapRecord(data)
}

export async function removeMember(userId) {
  await api.delete(`/api/users/${userId}`)
}

export async function createInvite(role = 'member') {
  const { data } = await api.post('/api/invitations', { role })
  return normalizeInvite(unwrapRecord(data) || data)
}

export async function revokeInvite(inviteId) {
  const { data } = await api.post(`/api/invitations/${inviteId}/revoke`)
  return normalizeInvite(unwrapRecord(data) || data)
}

export async function loadInvite(token) {
  const { data } = await api.get(`/api/invitations/${token}`)
  return unwrapRecord(data) || data
}

export async function acceptInvite(
  token,
  { name, email, password, passwordConfirmation }
) {
  const { data } = await api.post(`/api/invitations/${token}/accept`, {
    name,
    email,
    password,
    password_confirmation: passwordConfirmation
  })
  return unwrapRecord(data)
}

export async function acceptPrivacyNotice() {
  const { data } = await api.post('/api/me/accept-privacy')
  return unwrapRecord(data)
}

export function inviteInvalidMessage(error) {
  if (
    error?.response?.status === 410 ||
    error?.response?.data?.code === 'invite_invalid'
  ) {
    return (
      error.response?.data?.message ||
      'This invite link is expired, revoked, or already used. Ask the Admin for a new one.'
    )
  }
  return ''
}
