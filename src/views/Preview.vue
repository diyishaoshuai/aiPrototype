<template>
  <div ref="workspace" class="workspace live-workspace-theme" :class="{ presenting }" @pointerdown="outside">
    <template v-if="prototype">
      <header v-show="!presenting" class="bar">
        <div class="identity">
          <button v-if="!shared" class="icon back" title="返回原型中心" aria-label="返回原型中心" @click="router.push('/dashboard')">
            <Icon name="back" width="20" height="20"/>
          </button>
          <h1 :title="prototype.title">{{ prototype.title }}</h1>
          <span class="tag">{{ prototype.category }}</span>
          <span v-if="releaseVersion" class="tag" data-project-release>{{ releaseVersion }}</span>
          <nav v-if="requirements" aria-label="项目内容">
            <button :aria-pressed="!reading" aria-controls="prototype-preview-body" @click="view(false)">原型</button>
            <button :aria-pressed="reading" aria-controls="requirements-preview-body" @click="view(true)">文档</button>
          </nav>
        </div>
        <div class="tools">
          <div v-if="requirements" ref="downloadTarget" class="download-target"></div>
          <template v-if="!reading">
            <div class="zoom">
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
            <button class="icon" aria-label="适应窗口" title="适应窗口" :aria-pressed="!zoom" @click="resize(0)"><Icon name="fit"/></button>
            <div class="control">
              <button class="icon" title="重置演示" aria-label="重置演示" :aria-expanded="menu==='reset'" @click="toggle('reset')"><Icon name="restart"/></button>
              <div v-if="menu==='reset'" class="popup reset" role="dialog" aria-label="确认重置演示">
                <h2>重置演示？</h2>
                <p>回到{{ state.edition ? '当前版本的' : '' }}初始画面并恢复自动缩放。本轮操作将清空。</p>
                <footer><button class="line" @click="menu=''">取消</button><button class="primary" @click="reset">确认重置</button></footer>
              </div>
            </div>
          </template>
          <button class="icon" aria-label="全屏演示" title="全屏演示" @click="enterFull"><Icon name="expand"/></button>
          <div class="split"></div>
          <div class="control">
            <button class="help" :aria-expanded="menu==='guide'" @click="toggle('guide')"><Icon name="guide"/>演示说明</button>
            <section v-if="menu==='guide'" class="popup guide" role="dialog" aria-label="演示说明">
              <div class="heading"><h2>{{ prototype.title }}</h2><button class="icon" aria-label="关闭演示说明" @click="menu=''"><Icon name="close"/></button></div>
              <p>{{ prototype.summary }}</p>
              <ol><li v-for="tip in tips" :key="tip">{{ tip }}</li></ol>
              <button v-if="requirements && !reading" class="doc-link" @click="view(true)"><Icon name="doc" width="16"/>查看需求文档</button>
            </section>
          </div>
          <div class="control">
            <button class="primary" :aria-expanded="menu==='share'" @click="toggle('share')"><Icon name="share" width="16"/>分享</button>
            <section v-if="menu==='share'" class="popup share" role="dialog" aria-label="分享当前内容">
              <div class="heading"><h2>分享{{ reading ? '当前章节' : '当前原型' }}</h2><button class="icon" aria-label="关闭分享" @click="menu=''"><Icon name="close"/></button></div>
              <div class="share-target"><strong>{{ prototype.title }}</strong><span v-if="summary">{{ summary }}</span></div>
              <p>{{ shareHint }}</p>
              <div class="url"><input ref="linkField" aria-label="分享链接" readonly :value="link" @click="$event.target.select()">
                <button class="primary" @click="copy"><Icon :name="copied?'check':'link'" width="15"/>{{ copied ? '已复制' : '复制链接' }}</button></div>
              <small v-if="local">本地预览链接，仅本机可用。</small>
              <small v-if="copyError" role="alert">请按 Ctrl+C 手动复制选中的链接。</small>
            </section>
          </div>
        </div>
      </header>
      <button v-if="presenting" class="leave" aria-label="退出全屏" title="退出全屏 (Esc)" @click="leaveFull"><Icon name="exit" width="17"/>退出全屏 <kbd>Esc</kbd></button>
      <main id="prototype-preview-body" v-show="!reading">
        <aside v-if="pages.length>1 && !presenting" :class="{ narrow: !directory }">
          <div class="heading">
            <h2 v-if="directory">页面目录</h2>
            <button class="icon" :title="directory?'收起目录':'展开目录'" :aria-label="directory?'收起目录':'展开目录'" @click="directory=!directory"><Icon name="panel"/></button>
          </div>
          <el-tree v-show="directory" ref="tree" :data="prototype.pageStructure" node-key="id" default-expand-all
            :current-node-key="state.page" :expand-on-click-node="false" :indent="16" highlight-current @node-click="selectPage">
            <template #default="{ node, data }">
              <span class="node" @dblclick.stop="editLabel(data)">
                <Icon :name="node.isLeaf?'doc':'collection'" width="15"/>
                <input v-if="editing===data.id" v-model="label" @blur="saveLabel(data)" @keydown.enter="$event.target.blur()" @keydown.esc="editing=''" @click.stop>
                <span v-else>{{ node.label }}</span>
              </span>
            </template>
          </el-tree>
        </aside>
        <PreviewCanvas :item="prototype" :key="prototype._id" :src="src" :revision="revision" :zoom="zoom" :full="presenting" :active="!reading"
          @scale="scale=$event" @context="updateContext" @page="setPage" @escape="escape" @close-menus="menu=''" @retry="revision++"/>
      </main>
      <RequirementsPane v-if="requirements && opened" v-show="reading" ref="reader" id="requirements-preview-body"
        :key="requirements.key" :document-key="requirements.key" :edition="state.edition || ''" :target="documentTarget"
        :download-target="downloadTarget" :active="reading" @release-version="releaseVersion=$event"/>
    </template>
    <section v-else-if="missing" class="missing">
      <Icon name="collection" width="40" height="40"/><h2>未找到这个原型</h2>
      <p>链接可能有误，或原型已移除。</p>
      <button v-if="!shared" class="primary" @click="router.push('/dashboard')">返回原型中心</button>
    </section>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePrototypeStore } from '@/stores/prototype'
import { useLibrary } from '@/stores/library'
import { hasRequirementsDocument } from '@/data/requirementsDocuments'
import { loadReleaseHistory, releaseCommit } from '@/data/releaseHistory'
import { previewMessages } from '@/utils/prototypePreviewMessages'
import { previewState, pagesOf, frameSource, sharePath } from '@/utils/previewLocation'
import { guides, shareSummary } from '@/data/previewGuides'
import Icon from '@/components/LibraryIcon.vue'
import PreviewCanvas from '@/components/PreviewCanvas.vue'
import '@/styles/live-workspace.css'
const RequirementsPane = defineAsyncComponent(() => import('@/components/RequirementsPane.vue'))
const route = useRoute()
const router = useRouter()
const store = usePrototypeStore()
const library = useLibrary()

const prototype = ref(null)
const missing = ref(false)
const workspace = ref(null)
const shared = computed(() => route.query.shared === 'true')
const local = ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const state = ref({})
const sceneName = ref('')
const src = ref('')
const revision = ref(0)
const menu = ref('')
const zoom = ref(0)
const scale = ref(1)
const presenting = ref(false)
const reading = ref(false)
const opened = ref(false)
const documentTarget = ref(null)
const downloadTarget = ref(null)
const reader = ref(null)
const releaseVersion = ref('')
const directory = ref(true)
const tree = ref(null)
const editing = ref('')
const label = ref('')
const requirements = computed(() => {
  const config = prototype.value?.requirementsDocument
  return config && hasRequirementsDocument(config.key) ? config : null
})
const tips = computed(() => guides[prototype.value._id] || [prototype.value.description])
const pages = computed(() => pagesOf(prototype.value?.pageStructure))

watch(() => requirements.value?.key, async (key, _, onCleanup) => {
  releaseVersion.value = ''
  if (key !== 'live-pk-link' || !releaseCommit) return
  let current = true
  onCleanup(() => { current = false })
  try {
    const list = await loadReleaseHistory()
    if (current) releaseVersion.value = list[list.length - 1].version
  } catch { /* 版本记录可在文档中重新加载。 */ }
})

let request = 0
watch(() => route.params.id, async id => {
  if (!id) return
  const current = ++request
  prototype.value = null
  missing.value = reading.value = opened.value = false
  documentTarget.value = null
  sceneName.value = menu.value = ''
  zoom.value = 0
  try {
    const item = await store.getPrototype(id)
    if (current !== request) return
    prototype.value = item
    state.value = previewState(item, route.query)
    src.value = frameSource(item, state.value)
    document.title = item.title + ' · 第一少帅的原型中心'
    if (!shared.value) library.visit(item._id)
    if (route.query.view === 'document') view(true, route.query.chapter)
  } catch {
    if (current === request) missing.value = true
  }
}, { immediate: true })

function view(toDocument, chapter) {
  if (toDocument && !requirements.value) return
  menu.value = ''
  if (toDocument) {
    opened.value = true
    if (typeof chapter === 'string') documentTarget.value = { chapter }
  }
  reading.value = toDocument
  if (toDocument !== (route.query.view === 'document') || chapter !== route.query.chapter) {
    const query = { ...route.query, view: toDocument ? 'document' : undefined, chapter: toDocument ? chapter : undefined }
    router.replace({ query })
  }
}

function updateContext(data) {
  const item = prototype.value
  state.value = previewState(item, data)
  sceneName.value = typeof data.label === 'string' ? data.label : ''
  if (data.type === previewMessages.openDocument) view(true, data.chapter)
}

function setPage(id) {
  state.value = id ? { page: id } : {}
  tree.value?.setCurrentKey(id || null)
}
function selectPage(page) {
  if (!page.url) return
  setPage(page.id)
  src.value = frameSource(prototype.value, state.value)
  revision.value++
}
async function editLabel(data) {
  if (shared.value) return
  editing.value = data.id
  label.value = data.label
  await nextTick()
  const input = workspace.value.querySelector('.node input')
  input?.focus()
  input?.select()
}
function saveLabel(data) {
  if (editing.value === data.id && label.value.trim()) data.label = label.value.trim()
  editing.value = ''
}

function reset() {
  menu.value = ''
  zoom.value = 0
  sceneName.value = ''
  state.value = previewState(prototype.value, { edition: state.value.edition })
  src.value = frameSource(prototype.value, state.value)
  revision.value++
  const query = shared.value ? { shared: 'true' } : {}
  router.replace({ query: { ...query, ...state.value } })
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

const linkField = ref(null)
const copied = ref(false)
const copyError = ref(false)
const link = computed(() => location.origin + sharePath(prototype.value, state.value, reading.value,
  reader.value?.selectedId || documentTarget.value?.chapter))
const summary = computed(() => {
  const hint = shareSummary(prototype.value, state.value, sceneName.value)
  if (reading.value) return [reader.value?.currentLabel || '需求文档',hint].filter(Boolean).join(' · ')
  return pages.value.find(p => p.id === state.value.page)?.label || hint
})
const shareHint = computed(() => {
  if (reading.value) return '打开时定位到当前阅读位置所在的章节。'
  return ({
    'activity-statistics': '保留统计页、玩法和统计方式，日期默认今日，不包含查询 ID。',
    'admin-overview': '保留所选时间范围及充值渠道。',
    'feedback-prototype': '打开相应演示页面，不包含输入的文字、附件或回复。',
    'live-pk-link': '保留版本和已选演示步骤，不包含自由操作记录。'
  })[prototype.value._id] || (state.value.page ? '打开当前目录页，不包含临时操作。' : '打开原型初始页面，不包含临时操作。')
})

function toggle(key) {
  copied.value = copyError.value = false
  menu.value = menu.value === key ? '' : key
}
function outside(e) {
  if (!e.target.closest('.control')) menu.value = ''
}
async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
  } catch {
    linkField.value?.select()
    copyError.value = true
  }
}

async function enterFull() {
  menu.value = ''
  presenting.value = true
  try {
    await workspace.value.requestFullscreen()
  } catch { /* 浏览器禁止原生全屏时，保留窗口内沉浸模式。 */ }
}
function leaveFull() {
  if (document.fullscreenElement === workspace.value) document.exitFullscreen().catch(() => {})
  presenting.value = false
}
function syncFull() {
  presenting.value = document.fullscreenElement === workspace.value
}
function escape() {
  if (menu.value) menu.value = ''
  else if (presenting.value) leaveFull()
}
function keydown(e) {
  if (e.key === 'Escape' && !e.defaultPrevented) escape()
}
function blur() { menu.value = '' }
onMounted(() => {
  window.addEventListener('keydown', keydown)
  window.addEventListener('blur', blur)
  document.addEventListener('fullscreenchange', syncFull)
})
onBeforeUnmount(() => {
  ++request
  window.removeEventListener('keydown', keydown)
  window.removeEventListener('blur', blur)
  document.removeEventListener('fullscreenchange', syncFull)
})
</script>

<style scoped src="./preview.css"></style>
