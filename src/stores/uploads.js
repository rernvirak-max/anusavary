import { defineStore } from 'pinia'
import {
  cancelChunkedUpload,
  completeChunkedUpload,
  detectChunkedUploadSupport,
  getChunkedUpload,
  initChunkedUpload,
  putChunk,
  withBackoff
} from '@/services/chunkedUploads'
import {
  canPreviewFile,
  createUploadBatch,
  fetchUploadLimits,
  uploadPhotoFile,
  validateUploadFile
} from '@/services/uploads'
import { fileFingerprint, formatEta, formatSpeed, isVideo } from '@/utils/media'
import {
  deleteUploadSession,
  listUploadSessions,
  saveUploadSession
} from '@/utils/uploadPersist'

const FILE_CONCURRENCY = 2
const CHUNK_CONCURRENCY = 3

function makeId(file) {
  return `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`
}

function yieldToMain() {
  return new Promise(resolve => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => resolve(), { timeout: 32 })
    } else {
      window.setTimeout(resolve, 0)
    }
  })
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
    batchError: '',
    chunked: null,
    resumeOffers: [],
    overallBytesSent: 0,
    overallBytesTotal: 0,
    speedBps: 0,
    etaSeconds: 0
  }),

  getters: {
    activeCount: state =>
      state.items.filter(item =>
        ['queued', 'uploading', 'paused'].includes(item.phase)
      ).length,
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
        state.items.some(item =>
          ['failed', 'paused', 'uploading', 'queued'].includes(item.phase)
        )),
    overallProgress: state => {
      if (!state.overallBytesTotal) {
        const items = state.items.filter(item =>
          ['queued', 'uploading', 'paused', 'created', 'duplicate'].includes(
            item.phase
          )
        )
        if (!items.length) return 0
        const sum = items.reduce((acc, item) => acc + (item.progress || 0), 0)
        return Math.round(sum / items.length)
      }
      return Math.min(
        100,
        Math.round((state.overallBytesSent / state.overallBytesTotal) * 100)
      )
    },
    speedLabel: state => (state.speedBps ? formatSpeed(state.speedBps) : ''),
    etaLabel: state => (state.etaSeconds ? formatEta(state.etaSeconds) : ''),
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

    async ensureChunkedFlag() {
      if (this.chunked != null) return this.chunked
      this.chunked = await detectChunkedUploadSupport()
      return this.chunked
    },

    async loadLimits() {
      this.limits = await fetchUploadLimits()
      await this.ensureChunkedFlag()
      return this.limits
    },

    async restoreSessions() {
      try {
        const sessions = await listUploadSessions()
        this.resumeOffers = sessions.filter(
          session =>
            session?.uploadId &&
            ['uploading', 'paused', 'queued'].includes(session.phase)
        )
      } catch {
        this.resumeOffers = []
      }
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
      await this.ensureChunkedFlag()
      for (const file of files) {
        const check = validateUploadFile(file, this.limits, {
          chunked: Boolean(this.chunked)
        })
        const preview =
          check.ok && canPreviewFile(file) ? URL.createObjectURL(file) : ''
        const fingerprint = fileFingerprint(file)
        const offer = this.resumeOffers.find(
          session => session.fingerprint === fingerprint
        )
        this.items.push({
          id: makeId(file),
          file,
          name: file.name,
          size: file.size,
          fingerprint,
          preview,
          progress: offer ? offer.progress || 0 : 0,
          phase: check.ok ? (offer ? 'paused' : 'selected') : 'rejected',
          message: check.message,
          photoId: '',
          restore: false,
          trashed: false,
          abort: null,
          paused: Boolean(offer),
          uploadId: offer?.uploadId || '',
          chunkSize: offer?.chunkSize || 5 * 1024 * 1024,
          totalChunks: offer?.totalChunks || 0,
          receivedChunks: offer?.receivedChunks || [],
          bytesSent: offer?.bytesSent || 0,
          isVideo: isVideo(file),
          speedBps: 0,
          etaSeconds: 0
        })
        if (offer) {
          this.resumeOffers = this.resumeOffers.filter(
            session => session.id !== offer.id
          )
        }
      }
      if (files.length) this.sheetOpen = true
      this.recomputeTotals()
    },

    recomputeTotals() {
      const active = this.items.filter(item =>
        [
          'selected',
          'queued',
          'uploading',
          'paused',
          'created',
          'duplicate'
        ].includes(item.phase)
      )
      this.overallBytesTotal = active.reduce(
        (sum, item) => sum + (item.size || item.file?.size || 0),
        0
      )
      this.overallBytesSent = active.reduce((sum, item) => {
        if (['created', 'duplicate'].includes(item.phase)) {
          return sum + (item.size || 0)
        }
        return sum + (item.bytesSent || 0)
      }, 0)
    },

    async persistItem(item) {
      if (!item.uploadId) return
      try {
        await saveUploadSession({
          id: item.id,
          uploadId: item.uploadId,
          fingerprint: item.fingerprint,
          name: item.name,
          size: item.size,
          chunkSize: item.chunkSize,
          totalChunks: item.totalChunks,
          receivedChunks: [...(item.receivedChunks || [])],
          bytesSent: item.bytesSent,
          progress: item.progress,
          phase: item.phase,
          albumId: this.fields.albumId || null
        })
      } catch {
        // Persistence is best-effort; uploads continue without it.
      }
    },

    async start() {
      this.cancelled = false
      this.authPaused = false
      this.summaryOpen = false
      this.batchError = ''
      this.running = true
      await this.ensureChunkedFlag()
      try {
        if (!this.chunked && !this.batchId) {
          this.batchId = await createUploadBatch(this.fields)
        }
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
        if (
          item.phase === 'selected' ||
          (item.phase === 'paused' && item.file)
        ) {
          item.phase = 'queued'
          item.paused = false
        }
      }
      this.bindUnloadGuard()
      await this.pump()
    },

    bindUnloadGuard() {
      if (this._unloadBound) return
      this._unloadBound = true
      this._onBeforeUnload = event => {
        if (
          !this.running &&
          !this.items.some(item => item.phase === 'uploading')
        ) {
          return
        }
        event.preventDefault()
        event.returnValue = ''
      }
      this._onOnline = () => {
        for (const item of this.items) {
          if (item.phase === 'paused' && item.waitingNetwork) {
            item.waitingNetwork = false
            item.phase = 'queued'
          }
        }
        if (!this.running) this.start()
        else this.pump()
      }
      window.addEventListener('beforeunload', this._onBeforeUnload)
      window.addEventListener('online', this._onOnline)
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
        if (uploading.length >= FILE_CONCURRENCY) {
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
        if (this.cancelled || this.items.length === 0) return
        if (this.items.some(item => item.phase === 'paused')) return
        this.summaryOpen = true
        this.sheetOpen = true
      }
    },

    bumpLibrary() {
      this.libraryEpoch += 1
    },

    async uploadOne(item) {
      item.phase = 'uploading'
      item.paused = false
      const controller = new AbortController()
      item.abort = controller
      const startedAt = performance.now()
      let lastBytes = item.bytesSent || 0
      let lastAt = startedAt
      try {
        if (this.chunked) {
          await this.uploadChunked(item, controller.signal, (sent, total) => {
            item.bytesSent = sent
            item.progress = total
              ? Math.min(99, Math.round((sent / total) * 100))
              : item.progress
            const now = performance.now()
            const dt = (now - lastAt) / 1000
            if (dt >= 0.4) {
              const speed = (sent - lastBytes) / dt
              item.speedBps = speed
              this.speedBps = speed
              const remaining = Math.max(0, (item.size || total) - sent)
              item.etaSeconds = speed > 0 ? remaining / speed : 0
              this.etaSeconds = item.etaSeconds
              lastBytes = sent
              lastAt = now
            }
            this.recomputeTotals()
          })
        } else {
          if (item.isVideo) {
            item.phase = 'rejected'
            item.message =
              'Video uploads need the chunked upload API on the engine.'
            return
          }
          const result = await uploadPhotoFile(item.file, this.batchId, {
            signal: controller.signal,
            onProgress: value => {
              item.progress = value
              item.bytesSent = Math.round(((item.size || 0) * value) / 100)
              this.recomputeTotals()
            }
          })
          item.phase = result.status
          item.photoId = result.photoId
          item.message = result.restore ? 'In your trash' : result.message
          item.restore = result.restore
          item.trashed = result.trashed
          item.progress = 100
          item.bytesSent = item.size || 0
        }
        if (item.phase === 'uploading') {
          item.phase = 'created'
          item.progress = 100
          item.bytesSent = item.size || 0
        }
        if (item.uploadId) await deleteUploadSession(item.id)
      } catch (error) {
        if (item.paused || controller.signal.aborted || this.cancelled) {
          if (item.paused) {
            item.phase = 'paused'
            await this.persistItem(item)
          } else {
            item.phase = 'cancelled'
            item.message = 'Cancelled'
          }
        } else if (!navigator.onLine) {
          item.phase = 'paused'
          item.waitingNetwork = true
          item.message = 'Waiting for connection…'
          await this.persistItem(item)
        } else if (
          error?.response?.status === 401 ||
          error?.response?.status === 419
        ) {
          item.phase = 'queued'
          item.progress = Math.min(item.progress, 99)
          this.authPaused = true
          this.running = false
          this.sheetOpen = true
        } else {
          item.phase = 'failed'
          item.message =
            error?.response?.data?.message ||
            error?.message ||
            'Upload failed. You can retry this file.'
        }
      } finally {
        item.abort = null
        this.recomputeTotals()
      }
    },

    async uploadChunked(item, signal, onProgress) {
      if (!item.uploadId) {
        const started = await initChunkedUpload(item.file, {
          albumId: this.fields.albumId || undefined
        })
        if (started.missing) {
          this.chunked = false
          throw new Error('Chunked uploads are not available on this API yet.')
        }
        if (!started.ok) {
          throw Object.assign(
            new Error(started.message || 'Upload init failed'),
            {
              response: {
                status: started.status,
                data: { message: started.message }
              }
            }
          )
        }
        item.uploadId = started.uploadId
        item.chunkSize = started.chunkSize
        item.totalChunks = started.totalChunks
        item.receivedChunks = started.receivedChunks
      } else {
        try {
          const current = await getChunkedUpload(item.uploadId)
          item.chunkSize = current.chunkSize || item.chunkSize
          item.totalChunks = current.totalChunks || item.totalChunks
          item.receivedChunks = current.receivedChunks || []
        } catch {
          // Keep local chunk state if status endpoint fails mid-flight.
        }
      }

      await this.persistItem(item)
      const chunkSize = item.chunkSize || 5 * 1024 * 1024
      const totalChunks =
        item.totalChunks || Math.ceil((item.file.size || 0) / chunkSize)
      item.totalChunks = totalChunks
      const received = new Set(item.receivedChunks || [])
      let bytesSent = [...received].reduce((sum, index) => {
        const start = index * chunkSize
        const end = Math.min(item.file.size, start + chunkSize)
        return sum + Math.max(0, end - start)
      }, 0)
      onProgress?.(bytesSent, item.file.size)

      const pending = []
      for (let index = 0; index < totalChunks; index += 1) {
        if (!received.has(index)) pending.push(index)
      }

      let cursor = 0
      const workers = Array.from(
        { length: Math.min(CHUNK_CONCURRENCY, pending.length || 1) },
        async () => {
          while (cursor < pending.length) {
            if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
            const index = pending[cursor]
            cursor += 1
            const start = index * chunkSize
            const end = Math.min(item.file.size, start + chunkSize)
            const blob = item.file.slice(start, end)
            await yieldToMain()
            const chunks = await withBackoff(
              () =>
                putChunk(item.uploadId, index, blob, {
                  signal,
                  onProgress: loaded => {
                    onProgress?.(bytesSent + loaded, item.file.size)
                  }
                }),
              { signal }
            )
            received.add(index)
            item.receivedChunks = [...received].sort((a, b) => a - b)
            bytesSent += end - start
            onProgress?.(bytesSent, item.file.size)
            await this.persistItem(item)
            if (Array.isArray(chunks) && chunks.length) {
              for (const value of chunks) received.add(Number(value))
              item.receivedChunks = [...received].sort((a, b) => a - b)
            }
          }
        }
      )
      if (pending.length) await Promise.all(workers)

      const media = await completeChunkedUpload(item.uploadId)
      item.photoId = media?.uuid || media?.id || ''
      item.phase = 'created'
      item.progress = 100
      item.bytesSent = item.file.size
      item.message = ''
      await deleteUploadSession(item.id)
    },

    pauseItem(item) {
      if (!['uploading', 'queued'].includes(item.phase)) return
      item.paused = true
      if (item.phase === 'uploading') item.abort?.abort()
      item.phase = 'paused'
      item.message = 'Paused'
      this.persistItem(item)
    },

    resumeItem(item) {
      if (item.phase !== 'paused') return
      item.paused = false
      item.waitingNetwork = false
      item.message = ''
      item.phase = 'queued'
      if (!this.running) this.start()
      else this.pump()
    },

    async cancelItem(item) {
      item.paused = false
      if (item.phase === 'uploading') item.abort?.abort()
      if (item.uploadId) await cancelChunkedUpload(item.uploadId)
      await deleteUploadSession(item.id)
      item.phase = 'cancelled'
      item.message = 'Cancelled'
      this.recomputeTotals()
    },

    retryFailed() {
      for (const item of this.items) {
        if (item.phase === 'failed' || item.phase === 'cancelled') {
          item.phase = 'queued'
          item.progress = item.uploadId ? item.progress : 0
          item.message = ''
          item.paused = false
        }
      }
      this.start()
    },

    async cancel() {
      this.cancelled = true
      this.sheetOpen = false
      for (const item of this.items) {
        if (item.phase === 'uploading') item.abort?.abort()
        if (['queued', 'selected', 'paused'].includes(item.phase)) {
          item.phase = 'cancelled'
          item.message = 'Cancelled'
        }
        if (item.uploadId) await cancelChunkedUpload(item.uploadId)
        await deleteUploadSession(item.id)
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
      this.overallBytesSent = 0
      this.overallBytesTotal = 0
      this.speedBps = 0
      this.etaSeconds = 0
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
