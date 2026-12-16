<template>
  <div ref="host" class="viewport" :class="[kind, { full }]">
    <div ref="scroller" class="scrollport">
      <div class="sheet" :style="{width:size.width+'px',height:size.height+'px'}">
        <div class="frame" :style="{width:size.w+'px',height:size.h+'px',transform:'scale('+size.scale+')'}">
          <div v-if="kind==='phone'" class="status" aria-hidden="true">
            <b>9:41</b><i/>
            <svg width="52" height="14" viewBox="0 0 52 14" fill="currentColor">
              <path d="M0 9h2v3H0zm4-2h2v5H4zm4-2h2v7H8zm4-3h2v10h-2z"/>
              <path fill="none" stroke="currentColor" stroke-width="1.8" d="M18 5q6-6 12 0m-10 3q4-4 8 0m-6 2q2-2 4 0"/>
              <rect x="34" y="3" width="15" height="8" rx="2" fill="none" stroke="currentColor"/>
              <path d="M36 5h11v4H36zM50 5.5h1v3h-1z"/>
            </svg>
          </div>
          <iframe ref="frame" :key="revision" :title="item.title" :src="src"
            @load="loaded" @error="failed=true" />
        </div>
      </div>
    </div>
    <div v-if="failed" class="error" role="alert">
      <strong>原型暂时无法打开</strong>
      <button @click="retry">重新加载</button>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { previewSize, findPage } from '@/utils/previewLocation'
import { previewMessages } from '@/utils/prototypePreviewMessages'

const props = defineProps({
  item: Object, src: String, revision: Number, zoom: Number, full: Boolean, active: Boolean
})
const emit = defineEmits(['page', 'scale', 'escape', 'context', 'close-menus', 'retry'])
const kind = computed(() => props.item.previewCanvas === 'dotted' ? 'canvas' :
  props.item.category === '移动端' ? 'phone' : props.item.category === '客户端' ? 'client' : 'web')
const host = ref(null)
const frame = ref(null)
const scroller = ref(null)
const failed = ref(false)
const bounds = ref({ w: 1280, h: 800 })
const size = computed(() => previewSize(kind.value, bounds.value.w, bounds.value.h, props.zoom))
const observer = new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect
  if (width && height) bounds.value = { w: Math.floor(width), h: Math.floor(height) }
})

function setVisible(active) {
  frame.value?.contentWindow?.postMessage({ type: previewMessages.visibility, visible: active }, location.origin)
}
function receive(event) {
  if (!frame.value || event.origin !== location.origin || event.source !== frame.value.contentWindow) return
  const data = event.data
  if ([previewMessages.state, previewMessages.context, previewMessages.openDocument].includes(data?.type)) {
    emit('context', data)
  }
}
function readPage() {
  if (!props.item.pageStructure?.length) return
  const page = findPage(props.item, frame.value.contentWindow.location.href)
  emit('page', page?.id)
}
function retry() {
  failed.value = false
  emit('retry')
}
let detach
function loaded() {
  detach?.()
  const child = frame.value?.contentWindow
  if (!child) return
  setVisible(props.active)
  try {
    const doc = child.document
    if (!doc.body || doc.querySelector('#app') && doc.title.includes('First General Prototype Hub')) {
      failed.value = true
      return
    }
    const key = event => { if (event.key === 'Escape' && !event.defaultPrevented) emit('escape') }
    const close = () => emit('close-menus')
    child.addEventListener('hashchange', readPage)
    doc.addEventListener('keydown', key)
    doc.addEventListener('pointerdown', close, true)
    detach = () => {
      child.removeEventListener('hashchange', readPage)
      doc.removeEventListener('keydown', key)
      doc.removeEventListener('pointerdown', close, true)
    }
    readPage()
  } catch { /* 不读取跨域页面。 */ }
}
watch(() => props.active, setVisible)
watch(() => props.revision, () => { failed.value = false })
watch(() => size.value.scale, value => emit('scale', value), { immediate: true })
watch(() => props.zoom, async value => {
  const area = scroller.value
  const x = (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth
  const y = (area.scrollTop + area.clientHeight / 2) / area.scrollHeight
  await nextTick()
  area.scrollLeft = value ? area.scrollWidth * x - area.clientWidth / 2 : 0
  area.scrollTop = value ? area.scrollHeight * y - area.clientHeight / 2 : 0
})
onMounted(() => {
  window.addEventListener('message', receive)
  observer.observe(host.value)
})
onBeforeUnmount(() => {
  detach?.()
  observer.disconnect()
  window.removeEventListener('message', receive)
})
</script>

<style scoped>
.viewport {
  flex:1;min-width:0;min-height:0;display:flex;padding:16px;
  background:radial-gradient(#dce0ef .8px,transparent .9px) 0 0 / 16px 16px #f4f6fb;
}
.canvas,.full:not(.phone) {padding:0}
.canvas {background:var(--ws-canvas) var(--ws-canvas-pattern) 0 0 / var(--ws-canvas-size)}
.scrollport {flex:1;display:flex;min-width:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.sheet {position:relative;flex:none;overflow:clip;margin:auto}
.frame {position:absolute;inset:0 auto auto 0;transform-origin:0 0;display:flex;flex-direction:column}
iframe {width:100%;min-height:0;flex:1;display:block;border:0}
.web .sheet,.client .sheet {border-radius:10px;background:white;box-shadow:0 0 0 1px #dfe4ee}
.full .sheet:not(.phone .sheet) {border-radius:0}
.phone .sheet {filter:drop-shadow(0 9px 18px #20203726)}
.phone .frame {border-radius:46px;background:#171826;padding:10px;box-shadow:inset 0 0 0 2px #383949}
.phone iframe {border-radius:0 0 36px 36px;background:white}
.status {position:relative;display:flex;justify-content:space-between;align-items:center;padding:0 25px;background:white;height:42px;font:14px system-ui;border-radius:36px 36px 0 0;color:#131526}
.status i {position:absolute;top:9px;left:50%;transform:translateX(-50%);width:97px;height:25px;border-radius:20px;background:#11121a}
.error {position:absolute;inset:0;display:grid;place-content:center;gap:16px;background:#f7f8fc}
.error button {cursor:pointer;border:none;padding:10px;border-radius:8px;color:#5058de;background:white}
</style>
