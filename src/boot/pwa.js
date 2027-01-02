import { defineBoot } from '#q-app'
import { Dark } from 'quasar'

const LIGHT = '#f5f5f7'
const DARK = '#0d0d0d'

function syncThemeColor() {
  const color = Dark.isActive ? DARK : LIGHT
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach(node => node.setAttribute('content', color))
}

export default defineBoot(() => {
  syncThemeColor()
  window.addEventListener('anusavary:theme', syncThemeColor)

  if (!('serviceWorker' in navigator)) return
  if (import.meta.env.DEV) return

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline install stays optional; ignore registration failures.
    })
  })
})
