<template>
  <q-btn flat round dense :icon="icon" :aria-label="label" @click="cycle" />
</template>

<script setup>
import { computed, ref } from 'vue'
import { Dark } from 'quasar'
import { currentTheme, setTheme } from '@/boot/theme'

const mode = ref(currentTheme())

const icon = computed(() => {
  if (mode.value === 'dark' || (mode.value === 'auto' && Dark.isActive)) {
    return 'dark_mode'
  }
  return 'light_mode'
})

const label = computed(() => {
  if (mode.value === 'light') return 'Switch to dark theme'
  if (mode.value === 'dark') return 'Use system theme'
  return 'Switch to light theme'
})

function cycle() {
  if (mode.value === 'auto') {
    mode.value = 'light'
  } else if (mode.value === 'light') {
    mode.value = 'dark'
  } else {
    mode.value = 'auto'
  }
  setTheme(mode.value)
}
</script>
