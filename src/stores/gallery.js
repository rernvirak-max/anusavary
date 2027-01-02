import { defineStore } from 'pinia'
import {
  favoritePhoto,
  hidePhotoMember,
  isMissingEndpoint,
  unfavoritePhoto,
  unhidePhotoMember
} from '@/services/photos'
import { hidePhoto as adminHidePhoto } from '@/services/trash'

const FAVORITES_KEY = 'anusavary-favorites'
const HIDDEN_KEY = 'anusavary-hidden-local'
const RECENTS_KEY = 'anusavary-recent-searches'

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore private-mode storage failures.
  }
}

export const useGalleryStore = defineStore('gallery', {
  state: () => ({
    photos: [],
    density: 'all',
    selecting: false,
    selectedIds: [],
    viewerOpen: false,
    viewerIndex: 0,
    viewerOrigin: null,
    viewerContext: null,
    favorites: readJson(FAVORITES_KEY, []),
    localHidden: readJson(HIDDEN_KEY, []),
    favoritesApi: true,
    hideApi: true,
    recentSearches: readJson(RECENTS_KEY, []),
    heartPulseId: ''
  }),

  getters: {
    selectedCount: state => state.selectedIds.length,
    viewerPhoto: state => state.photos[state.viewerIndex] || null
  },

  actions: {
    setPhotos(photos) {
      this.photos = photos
      for (const photo of photos) {
        const key = this.photoKey(photo)
        if (!key) continue
        if (photo.is_favorite && !this.favorites.includes(key)) {
          this.favorites = [...this.favorites, key]
        }
      }
      writeJson(FAVORITES_KEY, this.favorites)
    },

    removePhotos(ids) {
      const keys = new Set(ids.map(id => String(id)))
      this.photos = this.photos.filter(item => !keys.has(this.photoKey(item)))
      this.selectedIds = this.selectedIds.filter(id => !keys.has(id))
      if (!this.selectedIds.length) this.selecting = false
      if (this.viewerIndex >= this.photos.length) {
        this.viewerIndex = Math.max(0, this.photos.length - 1)
      }
      if (!this.photos.length) this.viewerOpen = false
    },

    replacePhoto(photo) {
      const key = this.photoKey(photo)
      this.photos = this.photos.map(item =>
        this.photoKey(item) === key ? { ...item, ...photo } : item
      )
    },

    photoKey(photo) {
      return String(photo?.uuid || photo?.id || '')
    },

    openViewer(photo, origin = null, context = null) {
      const key = this.photoKey(photo)
      const index = this.photos.findIndex(item => this.photoKey(item) === key)
      this.viewerIndex = index >= 0 ? index : 0
      this.viewerOrigin = origin
      this.viewerContext = context
      this.viewerOpen = true
    },

    closeViewer() {
      this.viewerOpen = false
      this.viewerOrigin = null
      this.viewerContext = null
    },

    stepViewer(delta) {
      if (!this.photos.length) return
      const next = this.viewerIndex + delta
      if (next < 0 || next >= this.photos.length) return
      this.viewerIndex = next
    },

    enterSelect() {
      this.selecting = true
    },

    startSelect(photo) {
      this.selecting = true
      const key = this.photoKey(photo)
      if (key && !this.selectedIds.includes(key)) this.selectedIds.push(key)
    },

    toggleSelect(photo) {
      const key = this.photoKey(photo)
      if (!key) return
      if (this.selectedIds.includes(key)) {
        this.selectedIds = this.selectedIds.filter(id => id !== key)
      } else {
        this.selectedIds.push(key)
      }
      this.selecting = true
    },

    selectId(key) {
      if (key && !this.selectedIds.includes(key)) this.selectedIds.push(key)
    },

    clearSelect() {
      this.selecting = false
      this.selectedIds = []
    },

    isSelected(photo) {
      return this.selectedIds.includes(this.photoKey(photo))
    },

    isFavorite(photo) {
      const key = this.photoKey(photo)
      if (photo?.is_favorite != null) return Boolean(photo.is_favorite)
      return this.favorites.includes(key)
    },

    async toggleFavorite(photo) {
      const key = this.photoKey(photo)
      if (!key) return
      const next = !this.isFavorite(photo)
      this.heartPulseId = key
      window.setTimeout(() => {
        if (this.heartPulseId === key) this.heartPulseId = ''
      }, 420)
      const previous = { ...photo }
      this.replacePhoto({ ...photo, is_favorite: next })
      if (next) {
        if (!this.favorites.includes(key)) {
          this.favorites = [...this.favorites, key]
        }
      } else {
        this.favorites = this.favorites.filter(id => id !== key)
      }
      writeJson(FAVORITES_KEY, this.favorites)

      if (!this.favoritesApi) return
      try {
        const saved = next
          ? await favoritePhoto(photo)
          : await unfavoritePhoto(photo)
        if (saved) this.replacePhoto(saved)
      } catch (error) {
        if (isMissingEndpoint(error)) {
          this.favoritesApi = false
          return
        }
        this.replacePhoto(previous)
        if (next) {
          this.favorites = this.favorites.filter(id => id !== key)
        } else if (!this.favorites.includes(key)) {
          this.favorites = [...this.favorites, key]
        }
        writeJson(FAVORITES_KEY, this.favorites)
        throw error
      }
    },

    isHidden(photo) {
      const key = this.photoKey(photo)
      if (photo?.is_hidden != null || photo?.hidden != null) {
        return Boolean(photo.is_hidden ?? photo.hidden)
      }
      return this.localHidden.includes(key)
    },

    async hidePhoto(photo) {
      const key = this.photoKey(photo)
      const previous = { ...photo }
      this.replacePhoto({ ...photo, is_hidden: true, hidden: true })
      this.removePhotos([key])
      if (!this.localHidden.includes(key)) {
        this.localHidden = [...this.localHidden, key]
        writeJson(HIDDEN_KEY, this.localHidden)
      }
      if (!this.hideApi) return { local: true }
      try {
        const saved = await hidePhotoMember(photo)
        return { photo: saved }
      } catch (error) {
        if (isMissingEndpoint(error)) {
          this.hideApi = false
          try {
            const saved = await adminHidePhoto(photo)
            return { photo: saved, admin: true }
          } catch {
            return { local: true }
          }
        }
        this.photos = [previous, ...this.photos]
        this.localHidden = this.localHidden.filter(id => id !== key)
        writeJson(HIDDEN_KEY, this.localHidden)
        throw error
      }
    },

    async unhidePhoto(photo) {
      const key = this.photoKey(photo)
      const previous = { ...photo }
      this.replacePhoto({ ...photo, is_hidden: false, hidden: false })
      this.localHidden = this.localHidden.filter(id => id !== key)
      writeJson(HIDDEN_KEY, this.localHidden)
      if (!this.hideApi) return { local: true }
      try {
        const saved = await unhidePhotoMember(photo)
        return { photo: saved }
      } catch (error) {
        if (isMissingEndpoint(error)) {
          this.hideApi = false
          return { local: true }
        }
        this.replacePhoto(previous)
        if (!this.localHidden.includes(key)) {
          this.localHidden = [...this.localHidden, key]
          writeJson(HIDDEN_KEY, this.localHidden)
        }
        throw error
      }
    },

    rememberSearch(term) {
      const value = term.trim()
      if (!value) return
      this.recentSearches = [
        value,
        ...this.recentSearches.filter(item => item !== value)
      ].slice(0, 8)
      writeJson(RECENTS_KEY, this.recentSearches)
    }
  }
})
