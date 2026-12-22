import { defineStore } from 'pinia'
import { api, apiErrorMessage, ensureCsrf, unwrapRecord } from '@/services/api'

const USER_KEY = 'anusavary-user'

function readPersistedUser() {
  try {
    const raw = window.localStorage.getItem(USER_KEY)
    return raw ? normalizeUser(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

function persistUser(user) {
  try {
    if (!user) window.localStorage.removeItem(USER_KEY)
    else window.localStorage.setItem(USER_KEY, JSON.stringify(user))
  } catch {
    // Storage can be unavailable in private mode; the session cookie still works.
  }
}

function normalizeUser(payload) {
  const raw = unwrapRecord(payload?.user ? payload : payload)
  const user = raw?.user && typeof raw.user === 'object' ? raw.user : raw
  if (!user || typeof user !== 'object' || !user.email) return null
  return {
    id: user.id,
    name: user.name || user.email,
    email: user.email,
    role: user.role,
    privacy_notice_accepted_at: user.privacy_notice_accepted_at || null,
    privacy_notice_required:
      user.privacy_notice_required ?? !user.privacy_notice_accepted_at,
    can: user.can && typeof user.can === 'object' ? user.can : {}
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    ready: false,
    loading: false
  }),

  getters: {
    isAuthenticated: state => Boolean(state.user),
    isAdmin: state => state.user?.role === 'admin',
    canUpload: state =>
      state.user?.can?.upload ??
      (state.user?.role === 'admin' || state.user?.role === 'member'),
    canShare: state =>
      state.user?.can?.share ??
      (state.user?.role === 'admin' || state.user?.role === 'member'),
    canDelete: state =>
      state.user?.can?.delete ??
      (state.user?.role === 'admin' || state.user?.role === 'member'),
    canDownload: state =>
      state.user?.can?.download ?? state.user?.role !== 'viewer',
    needsPrivacyNotice: state =>
      Boolean(state.user) &&
      (state.user.privacy_notice_required ??
        !state.user.privacy_notice_accepted_at),
    canModerate: state =>
      state.user?.can?.moderate ?? state.user?.role === 'admin',
    roleLabel: state => {
      if (state.user?.role === 'admin') return 'Admin'
      if (state.user?.role === 'member') return 'Member'
      if (state.user?.role === 'viewer') return 'Viewer'
      return ''
    }
  },

  actions: {
    restoreSession() {
      if (!this.user) this.user = readPersistedUser()
    },

    async fetchMe() {
      this.restoreSession()
      try {
        const { data } = await api.get('/api/me')
        const next = normalizeUser(data)
        if (next) {
          this.user = next
          persistUser(next)
        }
      } catch (error) {
        if (error?.response?.status === 401) {
          this.user = null
          persistUser(null)
        }
      } finally {
        this.ready = true
      }
    },

    async login(email, password) {
      this.loading = true
      try {
        await ensureCsrf()
        await api.post('/api/login', { email, password })
        await this.fetchMe()
        if (!this.user) {
          throw new Error(
            'Signed in, but the current account could not be loaded.'
          )
        }
      } catch (error) {
        this.user = null
        persistUser(null)
        const message = apiErrorMessage(
          error,
          'Those sign-in details were not accepted.'
        )
        throw new Error(message)
      } finally {
        this.loading = false
      }
    },

    async logout() {
      try {
        await ensureCsrf()
        await api.post('/api/logout')
      } catch {
        // Local sign-out still proceeds if the API is unreachable.
      } finally {
        this.user = null
        persistUser(null)
      }
    }
  }
})
