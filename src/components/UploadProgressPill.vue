<template>
  <button
    v-if="uploads.pillVisible && !uploads.sheetOpen"
    type="button"
    class="an-upload-pill"
    @click="uploads.openSheet()"
  >
    <span v-if="uploads.authPaused">Sign in to finish uploading</span>
    <span v-else-if="uploads.running">
      Uploading {{ uploads.finishedCount }}/{{ uploads.items.length }}
    </span>
    <span v-else>Upload needs attention</span>
  </button>
</template>

<script setup>
import { useUploadStore } from '@/stores/uploads'

const uploads = useUploadStore()
</script>

<style scoped>
.an-upload-pill {
  position: fixed;
  left: 50%;
  bottom: calc(var(--an-tabbar) + 12px);
  z-index: 6400;
  transform: translateX(-50%);
  min-height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: var(--an-ink);
  color: var(--an-paper);
  box-shadow: var(--an-shadow);
  font: inherit;
}

@media (min-width: 820px) {
  .an-upload-pill {
    bottom: 20px;
  }
}
</style>
