import { defineStore } from 'pinia'

const FAVORITES_KEY = 'anusavary-favorites'
const RECENTS_KEY = 'anusavary-recent-searches'

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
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
    recentSearches: readJson(RECENTS_KEY, [])
  }),

  getters: {
    selectedCount: state => state.selectedIds.length,
    viewerPhoto: state => state.photos[state.viewerIndex] || null
  },

  actions: {
    setPhotos(photos) {
      this.photos = photos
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
      return this.favorites.includes(this.photoKey(photo))
    },

    toggleFavorite(photo) {
      const key = this.photoKey(photo)
      if (!key) return
      if (this.favorites.includes(key)) {
        this.favorites = this.favorites.filter(id => id !== key)
      } else {
        this.favorites = [...this.favorites, key]
      }
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(this.favorites))
    },

    rememberSearch(term) {
      const value = term.trim()
      if (!value) return
      this.recentSearches = [
        value,
        ...this.recentSearches.filter(item => item !== value)
      ].slice(0, 8)
      window.localStorage.setItem(
        RECENTS_KEY,
        JSON.stringify(this.recentSearches)
      )
    }
  }
})
