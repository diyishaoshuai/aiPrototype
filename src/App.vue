<template>
  <router-view />
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { useLibrary } from '@/stores/library'

const library = useLibrary()
onMounted(() => window.addEventListener('storage', library.refresh))
onBeforeUnmount(() => window.removeEventListener('storage', library.refresh))
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
</style>
