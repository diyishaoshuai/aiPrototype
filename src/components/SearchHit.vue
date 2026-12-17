<script setup>
import { computed } from 'vue'
import { searchHits } from '@/utils/searchHits'
const props = defineProps({ text: String, query: String })
const parts = computed(() => searchHits(props.text || '', props.query))
</script>

<template>
  <template v-for="(part,i) in parts" :key="i"><mark v-if="i%2">{{ part }}</mark><template v-else>{{ part }}</template></template>
</template>

<style scoped>
mark {color:inherit;background:linear-gradient(transparent 48%,#ef766454 48% 93%,transparent 93%)}
</style>
