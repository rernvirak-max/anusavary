// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file

import { defineConfig } from '#q-app'

export default defineConfig(() => {
  return {
    boot: ['axios', 'auth', 'theme'],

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
      port: 9000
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
