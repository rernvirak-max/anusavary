<template>
  <router-view v-slot="{ Component }">
    <transition name="an-page" mode="out-in">
      <component :is="Component" />
    </transition>
  </router-view>
</template>
