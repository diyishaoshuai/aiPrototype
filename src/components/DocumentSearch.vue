<template>
  <div class="prd-search">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    <input ref="input" v-model="query" placeholder="搜索全文" aria-label="搜索文档全文" maxlength="80"
      @keydown="navigate">
    <button v-if="query" type="button" aria-label="清空搜索" @click="clear">×</button>
    <kbd v-else>Ctrl K</kbd>
  </div>
  <template v-if="query.trim()">
    <p class="prd-found" role="status">{{ results.length ? '找到 ' + results.length + ' 个相关章节' : '未找到相关内容，请换个关键词' }}</p>
    <div ref="list" class="prd-results" aria-label="搜索结果">
      <button v-for="(item,i) in results" :key="item.id" type="button" :class="{ selected: i === cursor }"
        @click="select(i)">
        <strong>{{ item.title[0] }}<mark v-if="item.title[1]">{{ item.title[1] }}</mark>{{ item.title[2] }}</strong>
        <span>{{ item.snippet[0] }}<mark v-if="item.snippet[1]">{{ item.snippet[1] }}</mark>{{ item.snippet[2] }}</span>
      </button>
    </div>
  </template>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { searchSections } from '../utils/documentSearch.js'
const props = defineProps({ sections:Array, active:Boolean })
const emit = defineEmits(['search', 'select'])
const input = ref(null), list = ref(null), cursor = ref(0), query = ref('')
const results = computed(() => searchSections(props.sections, query.value))
watch(query, value => {
  cursor.value = 0
  if (list.value) list.value.scrollTop = 0
  emit('search', value.trim())
})
function clear() {
  query.value = ''
  input.value.focus()
}
function select(index) {
  if (!results.value[index]) return
  cursor.value = index
  emit('select', results.value[index].id, query.value.trim())
}
function navigate(e) {
  if (e.isComposing) return
  if (e.key === 'Enter') select(cursor.value)
  if (!results.value.length || !['ArrowUp','ArrowDown'].includes(e.key)) return
  e.preventDefault()
  cursor.value = (cursor.value + (e.key === 'ArrowUp' ? -1 : 1) + results.value.length) % results.value.length
  list.value.children[cursor.value]?.scrollIntoView({ block:'nearest' })
}
function shortcut(e) {
  if (!props.active || e.isComposing || !input.value?.getClientRects().length) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    input.value.select()
  } else if (e.key === 'Escape' && query.value && input.value.closest('.prd-workspace')?.contains(e.target)) {
    e.preventDefault()
    clear()
  }
}
onMounted(() => window.addEventListener('keydown',shortcut,true))
onBeforeUnmount(() => window.removeEventListener('keydown',shortcut,true))
</script>
