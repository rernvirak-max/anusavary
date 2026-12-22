<template>
  <q-layout view="hHh lpR fFf" class="an-auth-layout">
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<style scoped>
.an-auth-layout {
  background:
    radial-gradient(
      circle at top left,
      rgba(176, 137, 88, 0.18),
      transparent 32%
    ),
    var(--an-paper);
}
</style>
