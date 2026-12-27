import { defineStore } from 'pinia'
import {
  canPreviewFile,
  createUploadBatch,
  fetchUploadLimits,
  uploadPhotoFile,
  validateUploadFile
} from '@/services/uploads'

const CONCURRENCY = 3

function makeId(file) {
  return `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`
}

export const useUploadStore = defineStore('uploads', {
  state: () => ({
    sheetOpen: false,
    pickRequestId: 0,
    libraryEpoch: 0,
    items: [],
    fields: {
      albumId: '',
      albumName: '',
      people: [],
      place: '',
      dateDraft: null
    },
    running: false,
    cancelled: false,
    authPaused: false,
    summaryOpen: false,
    limits: null,
    batchId: '',
    batchError: ''
  }),

  getters: {
    activeCount: state =>
      state.items.filter(item => ['queued', 'uploading'].includes(item.phase))
        .length,
    finishedCount: state =>
      state.items.filter(item =>
        ['created', 'duplicate', 'rejected', 'failed', 'cancelled'].includes(
          item.phase
        )
      ).length,
    pillVisible: state =>
      state.items.length > 0 &&
      (state.running ||
        state.authPaused ||
        state.items.some(item => item.phase === 'failed')),
    summary: state => ({
      created: state.items.filter(item => item.phase === 'created'),
      duplicate: state.items.filter(item => item.phase === 'duplicate'),
      rejected: state.items.filter(item =>
        ['rejected', 'failed'].includes(item.phase)
      )
    })
  },

  actions: {
    openSheet() {
      this.sheetOpen = true
    },

    requestPick() {
      this.pickRequestId += 1
    },

    closeSheet() {
      this.sheetOpen = false
    },

    async loadLimits() {
      this.limits = await fetchUploadLimits()
      return this.limits
    },

    async addFiles(fileList) {
      const files = Array.from(fileList || [])
      if (!this.limits) {
        try {
          await this.loadLimits()
        } catch {
          this.limits = null
        }
      }
      for (const file of files) {
        const check = validateUploadFile(file, this.limits)
        const preview =
          check.ok && canPreviewFile(file) ? URL.createObjectURL(file) : ''
        this.items.push({
          id: makeId(file),
          file,
          name: file.name,
          preview,
          progress: 0,
          phase: check.ok ? 'selected' : 'rejected',
          message: check.message,
          photoId: '',
          restore: false,
          trashed: false,
          abort: null
        })
      }
      if (files.length) this.sheetOpen = true
    },

    async start() {
      this.cancelled = false
      this.authPaused = false
      this.summaryOpen = false
      this.batchError = ''
      this.running = true
      try {
        if (!this.batchId) this.batchId = await createUploadBatch(this.fields)
      } catch (error) {
        this.running = false
        if (
          error?.response?.status === 401 ||
          error?.response?.status === 419
        ) {
          this.authPaused = true
          this.sheetOpen = true
          return
        }
        this.batchError =
          error?.response?.data?.message ||
          'The upload batch could not be started.'
        return
      }
      for (const item of this.items) {
        if (item.phase === 'selected') item.phase = 'queued'
      }
      await this.pump()
    },

    async pump() {
      while (!this.cancelled && !this.authPaused) {
        const uploading = this.items.filter(item => item.phase === 'uploading')
        const next = this.items.find(item => item.phase === 'queued')
        if (!next) {
          if (uploading.length === 0) break
          await new Promise(resolve => window.setTimeout(resolve, 80))
          continue
        }
        if (uploading.length >= CONCURRENCY) {
          await new Promise(resolve => window.setTimeout(resolve, 80))
          continue
        }
        next.phase = 'uploading'
        this.uploadOne(next)
      }
      const stillBusy = this.items.some(item =>
        ['queued', 'uploading'].includes(item.phase)
      )
      if (!stillBusy && !this.authPaused) {
        this.running = false
        if (this.summary.created.length || this.summary.duplicate.length) {
          this.bumpLibrary()
        }
        // Cancel/dismiss clears items and must not reopen the overlay.
        if (this.cancelled || this.items.length === 0) return
        this.summaryOpen = true
        this.sheetOpen = true
      }
    },

    bumpLibrary() {
      this.libraryEpoch += 1
    },

    async uploadOne(item) {
      item.phase = 'uploading'
      item.progress = 0
      const controller = new AbortController()
      item.abort = controller
      try {
        const result = await uploadPhotoFile(item.file, this.batchId, {
          signal: controller.signal,
          onProgress: value => {
            item.progress = value
          }
        })
        item.phase = result.status
        item.photoId = result.photoId
        item.message = result.restore ? 'In your trash' : result.message
        item.restore = result.restore
        item.trashed = result.trashed
        item.progress = 100
      } catch (error) {
        if (controller.signal.aborted || this.cancelled) {
          item.phase = 'cancelled'
          item.message = 'Cancelled'
        } else if (
          error?.response?.status === 401 ||
          error?.response?.status === 419
        ) {
          item.phase = 'queued'
          item.progress = 0
          this.authPaused = true
          this.running = false
          this.sheetOpen = true
        } else {
          item.phase = 'failed'
          item.message =
            error?.response?.data?.message ||
            'Upload failed. You can retry this file.'
        }
      } finally {
        item.abort = null
      }
    },

    retryFailed() {
      for (const item of this.items) {
        if (item.phase === 'failed' || item.phase === 'cancelled') {
          item.phase = 'queued'
          item.progress = 0
          item.message = ''
        }
      }
      this.start()
    },

    cancel() {
      this.cancelled = true
      this.sheetOpen = false
      for (const item of this.items) {
        if (item.phase === 'uploading') item.abort?.abort()
        if (item.phase === 'queued' || item.phase === 'selected') {
          item.phase = 'cancelled'
          item.message = 'Cancelled'
        }
      }
      this.running = false
    },

    resumeAfterSignIn() {
      if (!this.authPaused) return
      this.authPaused = false
      this.start()
    },

    clearFinished() {
      for (const item of this.items) {
        if (item.preview) URL.revokeObjectURL(item.preview)
      }
      this.items = []
      this.summaryOpen = false
      this.sheetOpen = false
      this.running = false
      this.cancelled = false
      this.authPaused = false
      this.batchError = ''
      this.batchId = ''
      this.fields = {
        albumId: '',
        albumName: '',
        people: [],
        place: '',
        dateDraft: null
      }
    }
  }
})
