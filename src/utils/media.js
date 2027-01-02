export function isVideo(photoOrFile) {
  const type = String(
    photoOrFile?.type || photoOrFile?.mime_type || photoOrFile?.mimeType || ''
  ).toLowerCase()
  if (type.startsWith('video/')) return true
  if (photoOrFile?.type === 'video' || photoOrFile?.media_type === 'video') {
    return true
  }
  const name = String(
    photoOrFile?.name || photoOrFile?.original_name || ''
  ).toLowerCase()
  return /\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(name)
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  if (!total) return ''
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatSpeed(bytesPerSecond) {
  const rate = Number(bytesPerSecond) || 0
  if (rate < 1024) return `${Math.round(rate)} B/s`
  if (rate < 1024 * 1024) return `${(rate / 1024).toFixed(1)} KB/s`
  return `${(rate / (1024 * 1024)).toFixed(1)} MB/s`
}

export function formatEta(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  if (!Number.isFinite(total) || total <= 0) return ''
  if (total < 60) return `${total}s left`
  if (total < 3600) return `${Math.ceil(total / 60)}m left`
  const h = Math.floor(total / 3600)
  const m = Math.ceil((total % 3600) / 60)
  return `${h}h ${m}m left`
}

export function fileFingerprint(file) {
  return [
    file?.name || '',
    file?.size || 0,
    file?.lastModified || 0,
    file?.type || ''
  ].join('::')
}

export function mimeOf(file) {
  if (file?.type) return file.type
  const name = String(file?.name || '').toLowerCase()
  if (name.endsWith('.heic') || name.endsWith('.heif')) return 'image/heic'
  if (name.endsWith('.tif') || name.endsWith('.tiff')) return 'image/tiff'
  if (name.endsWith('.png')) return 'image/png'
  if (name.endsWith('.webp')) return 'image/webp'
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'
  if (name.endsWith('.mp4')) return 'video/mp4'
  if (name.endsWith('.mov')) return 'video/quicktime'
  if (name.endsWith('.webm')) return 'video/webm'
  return 'application/octet-stream'
}
