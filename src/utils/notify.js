import { Notify } from 'quasar'

export function toast(message, options = {}) {
  return Notify.create({
    message,
    color: 'dark',
    position: 'bottom',
    timeout: 2800,
    actions: options.actions || [],
    ...options
  })
}

export function toastError(message, options = {}) {
  return toast(message, { timeout: 4200, ...options })
}

export function formatBytes(bytes) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value <= 0) return ''
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  if (value < 1024 * 1024 * 1024)
    return `${(value / (1024 * 1024)).toFixed(1)} MB`
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`
}
