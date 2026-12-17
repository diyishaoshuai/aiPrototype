<template>
  <div class="workspace live-workspace-theme" @pointerdown="outside">
    <template v-if="prototype">
      <header class="bar">
        <div class="identity">
          <button v-if="context.back" class="icon back" :title="backLabel" :aria-label="backLabel" @click="router.push(context.back)">
            <Icon name="back" width="20" height="20"/>
          </button>
          <span class="stamp" title="第一少帅"><img src="/avatar.svg" alt="第一少帅" width="32" height="32"></span>
          <div class="byline">
            <h1 :title="prototype.title">{{ prototype.title }}</h1>
            <small>{{ context.project?.name || prototype.projects.join(' / ') }} · {{ prototype.category }}</small>
          </div>
          <div v-if="adjacent.previous || adjacent.next" class="neighbors">
            <button class="icon" aria-label="上一个原型" aria-keyshortcuts="Shift+ArrowLeft" title="上一个原型（Shift + ←）"
              :disabled="!adjacent.previous" @click="switchTo(adjacent.previous)"><Icon name="down" width="15"/></button>
            <button class="icon" aria-label="下一个原型" aria-keyshortcuts="Shift+ArrowRight" title="下一个原型（Shift + →）"
              :disabled="!adjacent.next" @click="switchTo(adjacent.next)"><Icon name="down" width="15"/></button>
          </div>
        </div>
        <nav v-if="requirements" aria-label="项目内容">
          <button :aria-pressed="!reading" title="切换原型与文档 (D)" aria-controls="prototype-preview-body" @click="view('prototype')">
            <Icon name="web" width="16"/>原型演示
          </button>
          <button :aria-pressed="reading" title="切换原型与文档 (D)" aria-controls="requirements-preview-body" @click="view('document')">
            <Icon name="doc" width="16"/>需求文档
          </button>
        </nav>
        <select v-if="pages.length>1" class="page-picker" aria-label="切换原型页面"
          :value="state.page || pages[0].id" @change="selectPage($event.target.value)">
          <option v-for="page in pages" :key="page.id" :value="page.id">{{ page.label }}</option>
        </select>
        <div class="tools">
          <div v-if="requirements" ref="downloadTarget" class="download-target"></div>
          <template v-if="showCanvas">
            <div class="zoom" role="group" aria-label="画布缩放">
              <button class="icon" title="缩小" aria-label="缩小" :disabled="scale<=0.25" @click="adjust(-1)"><Icon name="zoomOut" width="15"/></button>
              <div class="control">
                <button class="ratio" aria-label="缩放比例" :aria-expanded="menu==='zoom'" @click="toggle('zoom')">
                  {{ Math.round(scale * 100) }}% <Icon name="down" width="13"/>
                </button>
                <div v-if="menu==='zoom'" class="popup scales" aria-label="缩放选项">
                  <button v-for="value in [0,0.5,0.75,1,1.25,1.5,2]" :key="value" :aria-pressed="zoom===value" @click="resize(value)">
                    {{ value ? value*100+'%' : '适应窗口' }}<Icon v-if="zoom===value" name="check" width="14"/>
                  </button>
                </div>
              </div>
              <button class="icon" title="放大" aria-label="放大" :disabled="scale>=2" @click="adjust(1)"><Icon name="zoomIn" width="15"/></button>
            </div>
            <button class="icon" aria-label="适应窗口" title="适应窗口 (0)" aria-keyshortcuts="0" :aria-pressed="!zoom" @click="resize(0)"><Icon name="fit"/></button>
            <div class="control">
              <button class="icon" title="重置演示" aria-label="重置演示" :aria-expanded="menu==='reset'" @click="toggle('reset')"><Icon name="restart"/></button>
              <div v-if="menu==='reset'" class="popup reset" role="dialog" aria-label="确认重置演示">
                <h2>重置演示？</h2>
                <p>回到{{ state.edition ? '当前版本的' : '' }}初始画面并恢复自动缩放。本轮操作将清空。</p>
                <footer><button class="line" @click="menu=''">取消</button><button class="primary" @click="reset">确认重置</button></footer>
              </div>
            </div>
          </template>
          <div v-if="!context.shared && showCanvas" class="split"></div>
          <button v-if="!context.shared" class="primary share" aria-label="分享" title="分享" aria-haspopup="dialog" @click="openShare">
            <Icon name="share" width="16"/><span>分享</span>
          </button>
        </div>
      </header>
      <div class="stage">
      <main id="prototype-preview-body" v-show="showCanvas">
        <PreviewCanvas :item="prototype" :key="prototype._id" :src="src" :revision="revision" :zoom="zoom" :active="showCanvas"
          @scale="scale=$event" @context="updateContext" @page="setPage" @shortcut="keydown" @close-menus="menu=''" @retry="revision++"/>
      </main>
      <RequirementsPane v-if="requirements && opened" v-show="reading" ref="reader" id="requirements-preview-body"
        :key="requirements.key" :document-key="requirements.key" :edition="state.edition || ''" :target="documentTarget"
        :download-target="downloadTarget" :entry-params="context.params" :active="reading" @location="syncLocation" />
      </div>
      <ShareDialog v-if="sharing && !context.shared" :target="sharing" @close="sharing=null"/>
    </template>
    <section v-else-if="missing" class="missing">
      <Icon name="collection" width="40" height="40"/><h2>未找到这个原型</h2>
      <p>链接可能有误，或原型已移除。</p>
      <button v-if="context.back" class="primary" @click="router.push(context.back)">{{ backLabel }}</button>
    </section>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePrototypeStore } from '@/stores/prototype'
import { useLibrary } from '@/stores/library'
import { hasRequirementsDocument } from '@/data/requirementsDocuments'
import { previewMessages } from '@/utils/prototypePreviewMessages'
import { previewState, pagesOf, frameSource } from '@/utils/previewLocation'
import { neighbors } from '@/utils/browseMemory'
import { portfolioContext, localPreview, workLocation } from '@/utils/portfolio'
import { shareSummary, reviewChapter } from '@/data/previewGuides'
import Icon from '@/components/LibraryIcon.vue'
import ShareDialog from '@/components/ShareDialog.vue'
import PreviewCanvas from '@/components/PreviewCanvas.vue'
import '@/styles/live-workspace.css'
const RequirementsPane = defineAsyncComponent(() => import('@/components/RequirementsPane.vue'))
const route = useRoute()
const router = useRouter()
const store = usePrototypeStore()
const library = useLibrary()

const prototype = ref(null)
const missing = ref(false)
const local = localPreview(location.hostname)
const context = computed(() => portfolioContext(route.query, location.hostname))
const adjacent = computed(() => neighbors(context.value, route.params.id))
function switchTo(id) {
  if (id) router.replace(workLocation(id, context.value, false, adjacent.value.scope))
}
const backLabel = computed(() => context.value.project ? '返回' + context.value.project.name + '项目' : '返回原型中心')
const sharing = ref(null)
const state = ref({})
const sceneName = ref('')
const src = ref('')
const revision = ref(0)
const menu = ref('')
const zoom = ref(0)
const scale = ref(1)
const reading = ref(false)
const showCanvas = computed(() => !reading.value)
const opened = ref(false)
const documentTarget = ref(null)
const downloadTarget = ref(null)
const reader = ref(null)
const requirements = computed(() => {
  const config = prototype.value?.requirementsDocument
  return config && hasRequirementsDocument(config.key) ? config : null
})
const pages = computed(() => pagesOf(prototype.value?.pageStructure))
const related = computed(() => reviewChapter(requirements.value?.key, state.value))

let request = 0
watch([() => route.params.id, () => route.query.project], async ([id]) => {
  if (!id) return
  const current = ++request
  sharing.value = null
  prototype.value = null
  missing.value = opened.value = false
  reading.value = false
  documentTarget.value = null
  sceneName.value = menu.value = ''
  zoom.value = 0
  try {
    const { project, invalidProject } = context.value
    if (invalidProject) {
      missing.value = true
      return
    }
    const item = await store.getPrototype(id)
    if (current !== request) return
    if (project && !item.projects?.includes(project.name)) {
      missing.value = true
      return
    }
    prototype.value = item
    state.value = previewState(item, { edition: project?.id, ...route.query })
    src.value = frameSource(item, state.value)
    document.title = item.title + ' · 第一少帅的原型中心'
    if (local && !context.value.shared) library.visit(item._id)
    const { view: initial, chapter } = route.query
    if (initial === 'document' || initial === 'compare') {
      view('document', chapter || (initial === 'compare' ? related.value : undefined))
    }
  } catch {
    if (current === request) missing.value = true
  }
}, { immediate: true })

function syncLocation(id) {
  if (!reading.value) return
  const chapter = id === 'document-home' ? undefined : id
  if (route.query.chapter !== chapter || route.query.view !== 'document') {
    router.replace({ query: { ...route.query, view:'document', chapter } })
  }
}

function view(next, chapter) {
  const toDocument = next === 'document'
  if (toDocument && !requirements.value) return
  menu.value = ''
  if (toDocument) {
    opened.value = true
    if (typeof chapter === 'string') documentTarget.value = { chapter }
    else if (reader.value?.selectedId !== 'document-home') chapter = reader.value?.selectedId || undefined
  }
  reading.value = toDocument
  const destination = toDocument ? next : undefined
  if (destination !== route.query.view || chapter !== route.query.chapter) {
    router.replace({ query: { ...route.query, view: destination, chapter: toDocument ? chapter : undefined } })
  }
}

function updateContext(data) {
  const item = prototype.value
  state.value = previewState(item, data)
  sceneName.value = typeof data.label === 'string' ? data.label : ''
  if (data.type === previewMessages.openDocument) view('document', data.chapter)
}

function setPage(id) {
  state.value = id ? { page: id } : {}
}
function selectPage(id) {
  const page = pages.value.find(entry => entry.id === id)
  if (!page) return
  setPage(page.id)
  src.value = frameSource(prototype.value, state.value)
  revision.value++
}
function reset() {
  menu.value = ''
  zoom.value = 0
  sceneName.value = ''
  state.value = previewState(prototype.value, { edition: state.value.edition })
  src.value = frameSource(prototype.value, state.value)
  revision.value++
  router.replace({ query: { ...context.value.params, ...state.value } })
}
function resize(factor) {
  zoom.value = factor
  menu.value = ''
}
function adjust(direction) {
  const stops = [0.25, 0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2]
  const next = direction > 0 ? stops.find(n => n > scale.value + 0.001)
    : stops.reverse().find(n => n < scale.value - 0.001)
  if (next) resize(next)
}

const summary = computed(() => {
  const hint = shareSummary(prototype.value, state.value, sceneName.value)
  return pages.value.find(p => p.id === state.value.page)?.label || hint
})
const shareHint = computed(() => {
  return ({
    'activity-statistics': '保留统计页、玩法和统计方式，日期默认今日，不包含查询 ID。',
    'admin-overview': '保留所选时间范围及充值渠道。',
    'feedback-prototype': '打开相应演示页面，不包含输入的文字、附件或回复。',
    'live-pk-link': '保留版本和已选演示步骤，不包含自由操作记录。'
  })[prototype.value._id] || (state.value.page ? '打开当前目录页，不包含临时操作。' : '打开原型初始页面，不包含临时操作。')
})

function openShare() {
  menu.value = ''
  sharing.value = {
    item: prototype.value, state: { ...state.value }, summary: summary.value, hint: shareHint.value,
    reading: reading.value, chapter: reading.value ? reader.value?.selectedId : '',
    chapterLabel: reader.value?.selectionLabel
  }
}
function toggle(key) {
  menu.value = menu.value === key ? '' : key
}
function outside(e) {
  if (!e.target.closest('.control')) menu.value = ''
}

function keydown(e) {
  if (sharing.value || !prototype.value || e.defaultPrevented || e.isComposing || e.repeat ||
      document.querySelector('dialog[open]') || (!menu.value && e.target?.closest?.('[role="dialog"]'))) return
  if (e.key === 'Escape') {
    menu.value = ''
    return
  }
  if (menu.value || e.ctrlKey || e.metaKey || e.altKey || e.target?.isContentEditable ||
      e.target?.closest?.('input,textarea,select,[role="textbox"],[role="combobox"]')) return
  if (e.shiftKey) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const id = e.key === 'ArrowLeft' ? adjacent.value.previous : adjacent.value.next
    if (id) {
      e.preventDefault()
      switchTo(id)
    }
    return
  }
  const key = e.key.toLowerCase()
  if (key === 'd' && requirements.value) view(reading.value ? 'prototype' : 'document')
  else if (key === '0' && showCanvas.value) resize(0)
  else return
  e.preventDefault()
}
function blur() { menu.value = '' }
onMounted(() => {
  window.addEventListener('keydown', keydown)
  window.addEventListener('blur', blur)
})
onBeforeUnmount(() => {
  ++request
  window.removeEventListener('keydown', keydown)
  window.removeEventListener('blur', blur)
})
</script>

<style scoped src="./preview.css"></style>
