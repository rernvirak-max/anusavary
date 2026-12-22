<template>
  <div class="an-not-found">
    <h1 class="an-display">This page is not in the archive</h1>
    <p class="an-muted">
      The address may be mistyped, or the page may belong to a later part of
      Anusavary.
    </p>
    <q-btn
      color="primary"
      unelevated
      no-caps
      to="/timeline"
      label="Go to timeline"
    />
  </div>
</template>

<style scoped>
.an-not-found {
  min-height: 100vh;
  display: grid;
  place-content: center;
  gap: var(--an-space-3);
  padding: var(--an-space-5);
  text-align: center;
  background: var(--an-paper);
}
</style>
