import { api, apiErrorMessage, ensureCsrf, unwrapRecord } from '@/services/api'
import { normalizePhoto } from '@/services/photos'
import { mimeOf } from '@/utils/media'

let chunkedSupport = null

export async function detectChunkedUploadSupport() {
  if (chunkedSupport != null) return chunkedSupport
  try {
    await ensureCsrf()
    await api.post('/api/uploads/init', {
      filename: 'support-probe.bin',
      size: 0,
      mime_type: 'application/octet-stream'
    })
    chunkedSupport = true
  } catch (error) {
    const status = error?.response?.status
    if (status === 404) chunkedSupport = false
    else if (status === 422 || status === 401 || status === 403) {
      chunkedSupport = true
    } else {
      chunkedSupport = false
    }
  }
  return chunkedSupport
}

export function resetChunkedSupportCache() {
  chunkedSupport = null
}

export async function initChunkedUpload(file, { albumId } = {}) {
  await ensureCsrf()
  const body = {
    filename: file.name,
    size: file.size,
    mime_type: mimeOf(file),
    last_modified: file.lastModified || undefined,
    album_id: albumId || undefined
  }
  try {
    const { data, status } = await api.post('/api/uploads/init', body)
    const payload = unwrapRecord(data) || data || {}
    return {
      ok: true,
      status,
      uploadId: String(payload.upload_id || payload.id || ''),
      chunkSize: Number(payload.chunk_size) || 5 * 1024 * 1024,
      totalChunks: Number(payload.total_chunks) || 0,
      receivedChunks: Array.isArray(payload.received_chunks)
        ? payload.received_chunks.map(Number)
        : []
    }
  } catch (error) {
    if (error?.response?.status === 404) {
      chunkedSupport = false
      return {
        ok: false,
        missing: true,
        message: 'Chunked uploads are not available.'
      }
    }
    return {
      ok: false,
      status: error?.response?.status,
      message: apiErrorMessage(error, 'Upload could not be started.')
    }
  }
}

export async function getChunkedUpload(uploadId) {
  const { data } = await api.get(`/api/uploads/${uploadId}`)
  const payload = unwrapRecord(data) || data || {}
  return {
    uploadId: String(payload.upload_id || uploadId),
    size: Number(payload.size) || 0,
    chunkSize: Number(payload.chunk_size) || 5 * 1024 * 1024,
    totalChunks: Number(payload.total_chunks) || 0,
    receivedChunks: Array.isArray(payload.received_chunks)
      ? payload.received_chunks.map(Number)
      : [],
    status: String(payload.status || ''),
    media: payload.media ? normalizePhoto(payload.media) : null
  }
}

export async function putChunk(
  uploadId,
  index,
  blob,
  { signal, onProgress } = {}
) {
  await ensureCsrf()
  const { data } = await api.put(
    `/api/uploads/${uploadId}/chunks/${index}`,
    blob,
    {
      signal,
      headers: {
        'Content-Type': 'application/octet-stream'
      },
      onUploadProgress: event => {
        if (!event.total) return
        onProgress?.(event.loaded, event.total)
      },
      transformRequest: [
        (body, headers) => {
          if (headers && typeof headers.set === 'function') {
            headers.set('Content-Type', 'application/octet-stream')
          } else if (headers) {
            headers['Content-Type'] = 'application/octet-stream'
          }
          return body
        }
      ]
    }
  )
  const payload = unwrapRecord(data) || data || {}
  return Array.isArray(payload.received_chunks)
    ? payload.received_chunks.map(Number)
    : []
}

export async function completeChunkedUpload(uploadId) {
  await ensureCsrf()
  const { data } = await api.post(`/api/uploads/${uploadId}/complete`)
  const payload = unwrapRecord(data) || data || {}
  const media = payload.media || payload.photo || payload
  return normalizePhoto(media)
}

export async function cancelChunkedUpload(uploadId) {
  if (!uploadId) return
  try {
    await ensureCsrf()
    await api.delete(`/api/uploads/${uploadId}`)
  } catch {
    // Best-effort cancel.
  }
}

export async function withBackoff(task, { signal, retries = 5 } = {}) {
  let attempt = 0
  let delay = 500
  while (true) {
    try {
      return await task()
    } catch (error) {
      if (signal?.aborted) throw error
      attempt += 1
      if (attempt > retries) throw error
      const status = error?.response?.status
      if (status && status < 500 && status !== 408 && status !== 429)
        throw error
      await new Promise(resolve => {
        const timer = window.setTimeout(resolve, delay)
        signal?.addEventListener?.(
          'abort',
          () => {
            window.clearTimeout(timer)
            resolve()
          },
          { once: true }
        )
      })
      if (signal?.aborted) throw error
      delay = Math.min(delay * 2, 8000)
    }
  }
}
