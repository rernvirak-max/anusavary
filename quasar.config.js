// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file

import { defineConfig } from '#q-app'

export default defineConfig(() => {
  return {
    boot: ['axios', 'auth', 'theme', 'pwa'],

    css: ['app.scss'],

    extras: ['material-icons', 'material-icons-outlined'],

    build: {
      vueRouterMode: 'history',
      env: {
        clientPrefix: 'QCLI_'
      }
    },

    devServer: {
      open: false,
      port: 9000,
      // Optional local engine / mock proxy. Point QCLI_API_URL at the SPA
      // origin (http://localhost:9000) to avoid cross-site cookie issues.
      proxy: process.env.QCLI_DEV_PROXY
        ? {
            '/api': {
              target: process.env.QCLI_DEV_PROXY,
              changeOrigin: true
            },
            '/sanctum': {
              target: process.env.QCLI_DEV_PROXY,
              changeOrigin: true
            },
            '/fixture': {
              target: process.env.QCLI_DEV_PROXY,
              changeOrigin: true
            }
          }
        : undefined
    },

    framework: {
      config: {
        dark: 'auto',
        brand: {}
      },
      plugins: ['Notify', 'Dark', 'Dialog']
    },

    animations: []
  }
})
