<template>
  <div v-if="!online" class="an-offline" role="status">
    You’re offline. Browsing cached pages still works; new photos need a
    connection.
  </div>
</template>

<script setup>
import { useOnline } from '@/composables/useOnline'

const { online } = useOnline()
</script>

<style scoped>
.an-offline {
  position: relative;
  z-index: 4000;
  padding: 8px 14px;
  background: #111;
  color: #fff;
  text-align: center;
  font-size: 0.85rem;
  font-weight: 600;
}
</style>
