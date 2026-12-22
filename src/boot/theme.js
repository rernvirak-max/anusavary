import { defineBoot } from '#q-app'
import { Dark } from 'quasar'

const STORAGE_KEY = 'anusavary-theme'

export default defineBoot(() => {
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (saved === 'dark') Dark.set(true)
  else if (saved === 'light') Dark.set(false)
  else Dark.set('auto')
})

export function setTheme(mode) {
  if (mode === 'dark') {
    Dark.set(true)
    window.localStorage.setItem(STORAGE_KEY, 'dark')
    return
  }
  if (mode === 'light') {
    Dark.set(false)
    window.localStorage.setItem(STORAGE_KEY, 'light')
    return
  }
  Dark.set('auto')
  window.localStorage.removeItem(STORAGE_KEY)
}

export function currentTheme() {
  return window.localStorage.getItem(STORAGE_KEY) || 'auto'
}
