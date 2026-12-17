<template>
  <div ref="host" class="viewport" :class="kind">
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
            @load="loaded" @error="fail" />
        </div>
      </div>
    </div>
    <div v-if="phase==='loading'" class="loading" role="status">
      <span>正在打开原型</span>
      <svg width="108" height="12" viewBox="0 0 108 12" fill="none" aria-hidden="true">
        <path pathLength="1" d="M3 7Q49 1 105 4M95 7Q65 6 24 10" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>
      </svg>
    </div>
    <div v-else-if="phase!=='ready'" class="error" role="alert">
      <strong>{{ phase==='timeout' ? '原型加载超时' : '原型暂时无法打开' }}</strong>
      <button @click="emit('retry')">重新加载</button>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { previewSize, findPage } from '@/utils/previewLocation'
import { previewMessages } from '@/utils/prototypePreviewMessages'

const props = defineProps({
  item: Object, src: String, revision: Number, zoom: Number, active: Boolean
})
const emit = defineEmits(['page', 'scale', 'shortcut', 'context', 'close-menus', 'retry'])
const kind = computed(() => props.item.previewCanvas === 'dotted' ? 'canvas' :
  props.item.category === '移动端' ? 'phone' : props.item.category === '客户端' ? 'client' : 'web')
const host = ref(null)
const frame = ref(null)
const scroller = ref(null)
const phase = ref('loading')
const bounds = ref({ w: 1280, h: 800 })
const contentHeight = ref(0)
const size = computed(() => previewSize(kind.value, bounds.value.w, bounds.value.h,
  props.zoom, props.item.previewFit, contentHeight.value))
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
let deadline, appObserver, detach
function finish(status = 'ready') {
  clearTimeout(deadline)
  appObserver?.disconnect()
  phase.value = status
}
function fail(event) {
  if (event.target === frame.value) finish('failed')
}
function loaded(event) {
  if (event.target !== frame.value) return
  detach?.()
  const child = frame.value?.contentWindow
  if (!child) return
  setVisible(props.active)
  try {
    const doc = child.document
    const app = doc.querySelector('#app')
    if (!doc.body || doc.title.includes('First General Prototype Hub') || !doc.body.children.length) {
      finish('failed')
      return
    }
    // Vue 的异步路由可能晚于 iframe load，等首个页面节点真正挂载。
    if (app && !app.childElementCount) {
      appObserver = new MutationObserver(() => { if (app.childElementCount) finish() })
      appObserver.observe(app, { childList: true })
    } else finish()
    // 活动统计会按结果行数调整内层画布。只量外框，保持内层沙盒隔离。
    const selector = props.item.previewFit?.content
    const content = selector && doc.querySelector(selector)
    let contentObserver
    if (content) {
      contentObserver = new ResizeObserver(([entry]) => {
        if (entry.contentRect.height) contentHeight.value = Math.ceil(entry.contentRect.height)
      })
      contentObserver.observe(content)
    }
    const key = event => emit('shortcut', event)
    const close = () => emit('close-menus')
    child.addEventListener('hashchange', readPage)
    doc.addEventListener('keydown', key)
    doc.addEventListener('pointerdown', close, true)
    detach = () => {
      contentObserver?.disconnect()
      child.removeEventListener('hashchange', readPage)
      doc.removeEventListener('keydown', key)
      doc.removeEventListener('pointerdown', close, true)
    }
    readPage()
  } catch { finish('failed') }
}
watch(() => props.active, setVisible)
watch(() => props.revision, () => {
  detach?.()
  detach = null
  finish('loading')
  contentHeight.value = 0
  deadline = setTimeout(() => finish('timeout'), 15000)
}, { immediate: true })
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
  clearTimeout(deadline)
  appObserver?.disconnect()
  detach?.()
  observer.disconnect()
  window.removeEventListener('message', receive)
})
</script>

<style scoped>
.viewport {
  position:relative;flex:1;min-width:0;min-height:0;display:flex;padding:16px;
  background:var(--ws-canvas) var(--ws-canvas-pattern) 0 0 / var(--ws-canvas-size);
}
.canvas {padding:0}
.web .sheet,.client .sheet {outline:1px solid #dededa}
.scrollport {flex:1;display:flex;min-width:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.sheet {position:relative;flex:none;overflow:clip;margin:auto}
.frame {position:absolute;inset:0 auto auto 0;transform-origin:0 0;display:flex;flex-direction:column}
iframe {width:100%;min-height:0;flex:1;display:block;border:0}
.web .sheet,.client .sheet {border-radius:7px;background:white}
.phone .sheet {filter:drop-shadow(0 9px 18px #20203726)}
.phone .frame {border-radius:46px;background:#171826;padding:10px;box-shadow:inset 0 0 0 2px #383949}
.phone iframe {border-radius:0 0 36px 36px;background:white}
.status {position:relative;display:flex;justify-content:space-between;align-items:center;padding:0 25px;background:white;height:42px;font:14px system-ui;border-radius:36px 36px 0 0;color:#131526}
.status i {position:absolute;top:9px;left:50%;transform:translateX(-50%);width:97px;height:25px;border-radius:20px;background:#11121a}
.loading,.error {position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;background:var(--ws-canvas)}
.loading {gap:3px;letter-spacing:.12em;font-weight:600}
.loading svg {color:var(--accent)}
@media(prefers-reduced-motion:no-preference) {
  .loading path {stroke-dasharray:1;animation:draw .36s ease-out}
  @keyframes draw {from {stroke-dashoffset:1}}
}
.error button {cursor:pointer;border:1.5px solid;padding:8px 18px;border-radius:4px 7px;color:var(--ink);background:white}
.error button:hover {color:var(--accent)}
</style>
