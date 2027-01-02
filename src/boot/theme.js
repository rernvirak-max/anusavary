import { defineBoot } from '#q-app'
import { Dark } from 'quasar'

const STORAGE_KEY = 'anusavary-theme'

export default defineBoot(() => {
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (saved === 'dark') Dark.set(true)
  else if (saved === 'light') Dark.set(false)
  else Dark.set('auto')
  window.dispatchEvent(new Event('anusavary:theme'))
  window
    .matchMedia?.('(prefers-color-scheme: dark)')
    ?.addEventListener?.('change', () => {
      if (!window.localStorage.getItem(STORAGE_KEY)) {
        window.dispatchEvent(new Event('anusavary:theme'))
      }
    })
})

function announceTheme() {
  window.dispatchEvent(new Event('anusavary:theme'))
}

export function setTheme(mode) {
  if (mode === 'dark') {
    Dark.set(true)
    window.localStorage.setItem(STORAGE_KEY, 'dark')
    announceTheme()
    return
  }
  if (mode === 'light') {
    Dark.set(false)
    window.localStorage.setItem(STORAGE_KEY, 'light')
    announceTheme()
    return
  }
  Dark.set('auto')
  window.localStorage.removeItem(STORAGE_KEY)
  announceTheme()
}

export function currentTheme() {
  return window.localStorage.getItem(STORAGE_KEY) || 'auto'
}
