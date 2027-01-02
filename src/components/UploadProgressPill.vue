<template>
  <button
    v-if="uploads.pillVisible && !uploads.sheetOpen"
    type="button"
    class="an-upload-pill"
    @click="uploads.openSheet()"
  >
    <span v-if="uploads.authPaused">Sign in to finish uploading</span>
    <span v-else-if="uploads.running" class="an-upload-pill__row">
      <span class="an-upload-pill__meter" aria-hidden="true">
        <span :style="{ width: `${uploads.overallProgress}%` }" />
      </span>
      <span>
        Uploading {{ uploads.finishedCount }}/{{ uploads.items.length }}
        <small v-if="uploads.speedLabel">
          · {{ uploads.speedLabel }}
          <template v-if="uploads.etaLabel"> · {{ uploads.etaLabel }}</template>
        </small>
      </span>
    </span>
    <span v-else-if="uploads.items.some(item => item.phase === 'paused')">
      Upload paused — tap to resume
    </span>
    <span v-else>Upload needs attention</span>
  </button>
</template>

<script setup>
import { onMounted } from 'vue'
import { useUploadStore } from '@/stores/uploads'

const uploads = useUploadStore()

onMounted(() => {
  uploads.restoreSessions?.()
})
</script>

<style scoped>
.an-upload-pill {
  position: fixed;
  left: 50%;
  bottom: calc(var(--an-tabbar) + 12px);
  z-index: 6400;
  transform: translateX(-50%);
  min-height: 44px;
  max-width: min(520px, calc(100vw - 24px));
  padding: 8px 16px;
  border: 0;
  border-radius: 999px;
  background: var(--an-ink);
  color: var(--an-paper);
  box-shadow: var(--an-shadow);
  font: inherit;
  text-align: left;
}

.an-upload-pill__row {
  display: grid;
  gap: 6px;
}

.an-upload-pill__meter {
  display: block;
  width: 100%;
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.22);
}

.an-upload-pill__meter > span {
  display: block;
  height: 100%;
  background: #fff;
}

.an-upload-pill small {
  opacity: 0.78;
  font-size: 0.78em;
}

@media (min-width: 820px) {
  .an-upload-pill {
    bottom: 20px;
  }
}
</style>
