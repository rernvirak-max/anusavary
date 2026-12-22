import axios from 'axios'

export const apiBaseUrl = String(import.meta.env.QCLI_API_URL || '').replace(
  /\/$/,
  ''
)

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  },
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN'
})

export async function ensureCsrf() {
  await api.get('/sanctum/csrf-cookie')
}

export function unwrapList(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.photos)) return payload.photos
  if (Array.isArray(payload?.albums)) return payload.albums
  if (Array.isArray(payload?.users)) return payload.users
  return []
}

export function unwrapRecord(payload) {
  if (!payload || typeof payload !== 'object') return null
  if (
    payload.data &&
    typeof payload.data === 'object' &&
    !Array.isArray(payload.data)
  ) {
    return payload.data
  }
  return payload
}

export function apiErrorMessage(error, fallback) {
  const data = error?.response?.data
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message
  }
  if (error?.response?.status === 401) {
    return 'Your session has ended. Sign in again to continue.'
  }
  if (error?.response?.status === 403) {
    return 'You do not have permission to do that.'
  }
  if (!error?.response) {
    return 'The archive API could not be reached. Check that it is running, then try again.'
  }
  return fallback
}
