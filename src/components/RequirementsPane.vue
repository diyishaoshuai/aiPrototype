<template>
  <main class="prd-workspace" aria-label="文档">
    <Teleport v-if="active && downloadTarget && downloadOptions.length" :to="downloadTarget">
      <details ref="downloadMenu" class="prd-download" @keydown.esc.stop="closeDownload(true)" @focusout="onDownloadFocusOut">
        <summary aria-label="下载文档" title="下载文档">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v11m-4-4 4 4 4-4M5 16v4h14v-4" /></svg>
          <span class="prd-download-label">下载文档</span>
          <svg class="prd-download-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </summary>
        <ul aria-label="下载格式">
          <li v-for="option in downloadOptions" :key="option.extension">
            <a :href="option.url" :download="`${versionedTitle}.${option.extension}`" @click="closeDownload(true)">
              <span>{{ option.label }}</span><small>.{{ option.extension }}</small>
            </a>
          </li>
        </ul>
      </details>
    </Teleport>
    <dialog ref="viewer" class="prd-viewer" aria-labelledby="diagram-title"
      @click.self="viewer.close()" @close="diagram=null">
      <div v-if="diagram">
        <header><strong id="diagram-title">{{ diagram.label }}</strong>
          <button type="button" autofocus aria-label="关闭流程图" @click="viewer.close()">关闭 ×</button>
        </header>
        <div class="prd-image"><img :src="diagram.src" :alt="diagram.label" :width="diagram.width"></div>
      </div>
    </dialog>
    <div class="prd-shell has-workbench" :class="{ 'has-demo': currentDemo, 'has-reference': showReference }">
      <aside class="prd-index">
        <header class="prd-index-head">
          <span class="prd-index-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 3.5h8l4 4V20H6zM14 3.5V8h4M9 12h6m-6 4h6" /></svg>
          </span>
          <div class="prd-index-title"><strong>章节目录</strong></div>
        </header>
        <DocumentSearch :sections="searchEntries" :active="active" @search="searchChanged" @select="jump"/>
        <nav v-show="!searching" id="prd-directory" class="prd-nav" aria-label="章节目录">
          <button class="prd-nav-home" type="button" :aria-current="isHome ? 'page' : undefined"
            data-prd-chapter="document-home" @click="jump('document-home')">文档首页</button>
          <section v-for="group in navigation" :key="group.label" class="prd-nav-group">
            <h2 class="prd-nav-group-title">{{ group.label }}</h2>
            <template v-for="item in group.items" :key="item.id">
              <button type="button" :data-prd-chapter="item.id"
                :aria-current="currentId === item.id ? 'page' : undefined" @click="jump(item.id)">{{ item.label }}</button>
              <div v-if="currentId === item.id && item.subheadings.length" class="prd-nav-subsections">
                <button v-for="section in item.subheadings" :key="section.id" type="button" :data-prd-section="section.id"
                  :aria-current="selectedId === section.id ? 'location' : undefined"
                  @click="jump(section.id)">{{ currentSectionLabel(section.label) }}</button>
              </div>
            </template>
          </section>
        </nav>
      </aside>
      <details ref="mobileIndex" class="prd-mobile-index">
        <summary><strong>章节目录</strong><span>{{ currentLabel }}</span></summary>
        <nav class="prd-nav" aria-label="文档模块">
          <button class="prd-nav-home" type="button" data-prd-chapter="document-home"
            :aria-current="isHome ? 'page' : undefined" @click="jump('document-home')">文档首页</button>
          <section v-for="group in navigation" :key="group.label" class="prd-nav-group">
            <h2 class="prd-nav-group-title">{{ group.label }}</h2>
            <button v-for="item in group.items" :key="item.id" type="button" :data-prd-chapter="item.id"
              :aria-current="currentId === item.id ? 'page' : undefined" @click="jump(item.id)">{{ item.label }}</button>
          </section>
        </nav>
      </details>
      <section ref="reading" class="prd-reading" tabindex="0" aria-label="文档正文"
        :aria-busy="!document && !error" @scroll.passive="onReadingScroll">
        <div v-if="!document" class="prd-status" role="status">
          <span>{{ error ? '暂时无法打开文档。' : '正在加载文档…' }}</span>
          <button v-if="error" type="button" @click="load">重试</button>
        </div>
        <article v-else-if="isHome" class="prd-paper prd-home">
          <header class="prd-cover" ref="homeHeading" tabindex="-1">
            <div class="prd-cover-labels">
              <span class="prd-kicker">研发指南</span>
              <span v-if="versionLabel" class="prd-version">{{ versionLabel }}</span>
              <button v-if="document.releaseHistoryUrl && hasHeading('revisions')" type="button" class="prd-release-link" @click="jump('revisions')">版本管理</button>
            </div>
            <h1>{{ document.title }}</h1>
            <p v-if="document.intro">{{ document.intro }}</p>
            <span v-if="editionName" class="prd-edition" data-prd-current-edition>{{ editionName }} · 原型当前版本</span>
          </header>
          <section v-if="shortcuts.length" class="prd-start" aria-label="常用章节">
            <h2>从这里开始</h2>
            <div class="prd-shortcuts">
              <button v-for="item in shortcuts" :key="item.id" type="button" :data-prd-shortcut="item.id" @click="jump(item.id)">
                <span class="prd-shortcut-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none"><path :d="icons[item.icon] ?? icons.flow" /></svg>
                </span>
                <span class="prd-shortcut-type">{{ item.type }}</span>
                <strong>{{ item.label }}</strong>
                <span class="prd-shortcut-detail">{{ item.detail }}</span>
                <span class="prd-shortcut-arrow" aria-hidden="true">→</span>
              </button>
            </div>
          </section>
          <button v-if="orderedChapters.length" class="prd-home-next" type="button" @click="jump(orderedChapters[0].id)">
            {{ shortcuts.length ? '从第一章开始阅读' : '开始阅读' }} <span aria-hidden="true">→</span>
          </button>
        </article>
        <article v-else-if="chapter" class="prd-paper prd-chapter">
          <header class="prd-chapter-bar">
            <nav aria-label="当前位置">
              <button type="button" @click="jump('document-home')">文档首页</button>
              <span aria-hidden="true">/</span>
              <span>{{ currentLabel }}</span>
            </nav>
            <span v-if="editionName" class="prd-edition" data-prd-current-edition>{{ editionName }}</span>
            <a v-if="example" class="prd-example" :href="example" target="_blank" rel="noopener" title="在新标签页打开示例，保留当前原型进度">
              查看对应原型 <span aria-hidden="true">↗</span>
            </a>
          </header>
          <details v-if="chapter.subheadings.length" class="prd-inline-outline">
            <summary>本章内容</summary>
            <nav aria-label="本章内容">
              <button v-for="item in chapter.subheadings" :key="item.id" type="button" :data-prd-section="item.id"
                :aria-current="selectedId === item.id ? 'location' : undefined" @click="jump(item.id)">{{ currentSectionLabel(item.label) }}</button>
            </nav>
          </details>
          <!-- 本地发布脚本从 Markdown 生成正文，不接受用户输入的 HTML。 -->
          <div ref="content" class="prd-content" v-html="chapter.html" @click="handleAnchor" @keydown="diagramKey"></div>
          <ReleaseHistory v-if="chapter.id === 'revisions' && document.releaseHistoryUrl"
            :entries="revisionRows" :state="releaseState" :comparisons="document.revisionDetails"
            @jump="jump" @retry="loadReleases" />
          <nav class="prd-pagination" aria-label="上一章与下一章">
            <button v-if="previousChapter" type="button" @click="jump(previousChapter.id)">
              <span>← 上一章</span><strong>{{ previousChapter.label }}</strong>
            </button>
            <button v-if="nextChapter" type="button" class="prd-next" @click="jump(nextChapter.id)">
              <span>下一章 →</span><strong>{{ nextChapter.label }}</strong>
            </button>
          </nav>
        </article>
      </section>
      <aside v-if="showReference" class="prd-on-this-page" :data-expanded="demoExpanded">
        <button v-if="currentDemo" type="button" class="prd-mobile-demo" :aria-expanded="demoExpanded"
          aria-controls="prd-workbench-demo" @click="demoExpanded = !demoExpanded">{{ demoExpanded ? '收起操作示例' : '展开操作示例' }}</button>
        <div v-if="currentDemo" id="prd-workbench-demo" class="prd-workbench-demo">
          <RequirementsWorkbench :scene="currentDemo" :edition="editionId" :create-demo="workbench.createDemo" />
        </div>
        <nav v-else-if="chapterDemos.length" class="prd-section-nav" aria-label="本章操作示例">
          <h2>本章操作示例</h2>
          <button v-for="item in chapterDemos" :key="item.id" type="button" @click="jump(item.id)">{{ currentSectionLabel(item.label) }}</button>
        </nav>
        <nav v-if="!workbench && chapter?.subheadings.length" class="prd-section-nav" aria-label="本章内容">
          <h2>本章内容</h2>
          <button v-for="item in chapter.subheadings" :key="item.id" type="button" :data-prd-section="item.id"
            :aria-current="selectedId === item.id ? 'location' : undefined" @click="jump(item.id)">{{ currentSectionLabel(item.label) }}</button>
        </nav>
      </aside>
    </div>
  </main>
</template>

<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { loadRequirementsDocument } from '@/data/requirementsDocuments'
import DocumentSearch from './DocumentSearch.vue'
import { clearHighlights, highlightSection } from '@/utils/documentSearch'
import { loadReleaseHistory, releaseCommit } from '@/data/releaseHistory'
import RequirementsWorkbench from './RequirementsWorkbench.vue'
import ReleaseHistory from './ReleaseHistory.vue'
import './requirements.css'

const props = defineProps({
  entryParams: { type: Object, default: () => ({}) },
  documentKey: { type: String, required: true },
  edition: { type: String, default: '' },
  target: { type: Object, default: null },
  downloadTarget: { type: Object, default: null },
  active: { type: Boolean, default: false }
})
const emit = defineEmits(['location'])
const HOME = 'document-home'
const icons = {
  layers: 'm3 8 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5M3 16l9 5 9-5',
  flow: 'M5 5h4v4H5zM15 15h4v4h-4zM7 9v8h8m2-12h2v5',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm6-5a2.5 2.5 0 1 1 0 5M3.5 19v-1a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v1m2-5a4 4 0 0 1 4 4v1',
  check: 'M8 5h8m-8 0v2h8V5m0 0h3v15H5V5h3m1 8 2 2 4-4'
}
const reading = ref(null)
const content = ref(null)
const homeHeading = ref(null)
const mobileIndex = ref(null)
const viewer = ref(null)
const diagram = ref(null)
const downloadMenu = ref(null)
const document = shallowRef(null)
const releaseState = ref('loading')
const releases = shallowRef([])
const activeVersion = ref('')
const revisionRows = computed(() => [...releases.value].reverse().concat(document.value?.baselineRevision ?? []))
const versionLabel = computed(() => activeVersion.value || (releaseState.value === 'local' ? '本地预览' : ''))
const versionedTitle = computed(() => [document.value?.title, versionLabel.value].filter(Boolean).join(' '))
let revisionRequest = 0
const downloadOptions = computed(() => {
  const data = document.value
  if (!data) return []
  const root = activeVersion.value && import.meta.env.BASE_URL + 'release-documents/live-pk-link/' + activeVersion.value + '/requirements.'
  const urls = data.releaseHistoryUrl && releaseState.value !== 'local'
    ? { word: root && root + 'docx', markdown: root && root + 'md' } : data.downloads
  return [
    { label: 'Word', extension: 'docx', url: urls?.word },
    { label: 'Markdown', extension: 'md', url: urls?.markdown }
  ].filter(option => option.url)
})
const sections = shallowRef([])
const error = ref(false)
const currentId = ref(HOME)
const selectedId = ref('')
const demoExpanded = ref(false)
const isHome = computed(() => currentId.value === HOME)
const chapter = computed(() => sections.value.find(section => section.id === currentId.value))
const currentLabel = computed(() => chapter.value?.label ?? '文档首页')
const selectionLabel = computed(() => chapter.value?.subheadings.find(part => part.id === selectedId.value)?.label || currentLabel.value)
defineExpose({ selectedId, currentLabel, selectionLabel })
const editionId = computed(() => Object.hasOwn(document.value?.editionLabels ?? {}, props.edition)
  ? props.edition : document.value?.defaultEdition)
const editionName = computed(() => document.value?.editionLabels?.[editionId.value])
const workbench = computed(() => document.value?.workbench)
const currentDemo = computed(() => {
  if (!chapter.value || !workbench.value) return null
  const demos = workbench.value.demos
  return demos[selectedId.value || chapter.value.id] ?? null
})
const chapterDemos = computed(() => workbench.value && chapter.value
  ? chapter.value.subheadings.filter(item => workbench.value.demos[item.id]) : [])
const showReference = computed(() => Boolean(currentDemo.value || chapterDemos.value.length))
const example = computed(() => {
  const params = document.value?.examples?.[currentId.value]
  return params ? '/preview/' + props.documentKey + '?' + new URLSearchParams({ ...params, ...props.entryParams }) : ''
})
const shortcuts = computed(() => (document.value?.shortcuts ?? []).filter(item => hasHeading(item.id)))
const orderedChapters = computed(() => navigation.value.flatMap(group => group.items))
const orderIndex = computed(() => orderedChapters.value.findIndex(item => item.id === currentId.value))
const previousChapter = computed(() => orderedChapters.value[orderIndex.value - 1] ?? (orderIndex.value === 0 ? { id: HOME, label: '文档首页' } : null))
const nextChapter = computed(() => orderedChapters.value[orderIndex.value + 1])

const navigation = computed(() => {
  const remaining = new Map(sections.value.map(item => [item.id, item]))
  const groups = []
  for (const group of document.value?.navigation ?? []) {
    const items = []
    for (const id of group.chapters) {
      if (remaining.has(id)) { items.push(remaining.get(id)); remaining.delete(id) }
    }
    if (items.length) groups.push({ label: group.label, items })
  }
  if (remaining.size) groups.push({ label: '文档章节', items: [...remaining.values()] })
  return groups
})

let anchors = new Map(), pendingFrame, loadRequest = 0, jumpRequest = 0, lastTarget
let headingNodes = []
const indexedSections = shallowRef([])
const searchEntries = computed(() => indexedSections.value.map(part => {
  if (part.id !== 'revisions' || !document.value?.releaseHistoryUrl) return part
  const text = revisionRows.value.map(row => [row.version, row.deployedOn, row.author || '张森威', ...row.changes].join(' ')).join(' ')
  return { ...part, text:part.text + ' ' + text }
}))
const searching = ref(false)
function searchChanged(query) {
  searching.value = !!query
  clearHighlights(content.value)
}
const hasHeading = id => sections.value.length > 0 && anchors.has(id)
const sectionLabel = label => label.replace(/^[一二三四五六七八九十]+、/, '').replace(/（FR-\d+）$/, '')
const currentSectionLabel = label => label.replace(/^\d+\.\d+\s*/, '')

function splitDocument(data) {
  const template = window.document.createElement('template')
  template.innerHTML = data.html
  const entries = new Map(data.headings.map(item => [item.id, item]))
  const result = [], index = []
  let current = null
  anchors = new Map()
  for (const node of template.content.children) {
    const meta = entries.get(node.id)
    if (node.tagName === 'H2' && meta) {
      current = { id: meta.id, label: sectionLabel(meta.label), html: '', subheadings: [] }
      result.push(current)
    }
    if (!current) continue
    if (meta) {
      anchors.set(meta.id, current.id)
      if (meta.level === 3) current.subheadings.push(meta)
      index.push({ id:meta.id, label:meta.label, text:'' })
    } else if (!node.matches('figure, svg') && !(data.releaseHistoryUrl && current.id === 'revisions' && node.classList.contains('prd-table-wrap'))) {
      const part = index[index.length - 1]
      const text = node.matches('.prd-table-wrap')
        ? [...node.querySelectorAll('th,td')].map(cell => cell.textContent).join(' ')
        : node.textContent
      part.text += (part.text ? ' ' : '') + text.trim().replace(/\s+/g, ' ')
    }
    if (!(data.releaseHistoryUrl && current.id === 'revisions' && node.classList.contains('prd-table-wrap'))) {
      current.html += node.outerHTML
    }
  }
  indexedSections.value = index
  return result
}

async function load() {
  const request = ++loadRequest
  error.value = false
  try {
    const data = await loadRequirementsDocument(props.documentKey)
    if (request !== loadRequest) return
    sections.value = splitDocument(data)
    if (!sections.value.length) throw new Error('Document has no sections')
    document.value = data
    loadReleases()
  } catch {
    if (request === loadRequest) error.value = true
  }
}

async function loadReleases() {
  const data = document.value
  if (!data?.releaseHistoryUrl) return
  const ticket = ++revisionRequest
  releases.value = []
  activeVersion.value = ''
  if (!releaseCommit) {
    releases.value = data.publishedRevisions ?? []
    releaseState.value = 'local'
    return
  }
  releaseState.value = 'loading'
  try {
    const publication = await loadReleaseHistory()
    if (ticket === revisionRequest) {
      releases.value = publication.releases
      activeVersion.value = publication.version
      releaseState.value = 'ready'
    }
  } catch {
    if (ticket === revisionRequest) releaseState.value = 'error'
  }
}

function syncChapter() {
  headingNodes = [...(content.value?.querySelectorAll('h2[id], h3[id]') ?? [])]
  for (const node of content.value?.querySelectorAll('.prd-diagram') ?? []) {
    node.setAttribute('role', 'button')
    node.setAttribute('title', '点击放大流程图')
    node.setAttribute('aria-haspopup', 'dialog')
  }
  markVersion()
}

async function jump(id, query = '') {
  if (!props.active || (id !== HOME && !anchors.has(id))) return
  clearHighlights(content.value)
  const ticket = ++jumpRequest
  currentId.value = id === HOME ? HOME : anchors.get(id)
  selectedId.value = id
  if (mobileIndex.value) mobileIndex.value.open = false
  const inlineOutline = reading.value?.querySelector('.prd-inline-outline')
  if (inlineOutline) inlineOutline.open = false
  await nextTick()
  if (ticket !== jumpRequest || !props.active) return
  syncChapter()
  const region = reading.value
  const heading = headingNodes.find(node => node.id === id)
  const atChapterStart = id === currentId.value
  if (pendingFrame) cancelAnimationFrame(pendingFrame)
  const match = highlightSection(content.value, id, query)
  const target = match || heading
  if (target && (match || !atChapterStart)) {
    region.scrollTop += target.getBoundingClientRect().top - region.getBoundingClientRect().top - (match ? 90 : 24)
  } else region.scrollTop = 0
  if (heading) heading.focus({ preventScroll: true })
  else homeHeading.value?.focus({ preventScroll: true })
  pendingFrame = requestAnimationFrame(() => { pendingFrame = 0 })
}

function onReadingScroll() {
  if (pendingFrame || !props.active) return
  pendingFrame = requestAnimationFrame(() => {
    pendingFrame = 0
    if (!props.active || !headingNodes.length) return
    const edge = reading.value.getBoundingClientRect().top + 33
    selectedId.value = ([...headingNodes].reverse().find(node => node.getBoundingClientRect().top <= edge) ?? headingNodes[0]).id
  })
}

// 只放大当前文档中已经渲染的图，保留阅读位置，也避免重复图内元素的 ID。
async function enlarge(node) {
  const svg = node.querySelector('svg')
  if (!svg || viewer.value.open) return
  const source = new XMLSerializer().serializeToString(svg)
  diagram.value = {
    label: node.getAttribute('aria-label') || '流程图',
    src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source),
    width: Math.round(svg.viewBox.baseVal.width) || 850
  }
  await nextTick()
  viewer.value?.showModal()
}
function diagramKey(event) {
  if (!event.target.matches('.prd-diagram') || !['Enter', ' '].includes(event.key)) return
  event.preventDefault()
  enlarge(event.target)
}
function handleAnchor(event) {
  const figure = event.target.closest('.prd-diagram')
  if (figure) return enlarge(figure)
  const link = event.target.closest('a[href^="#"]')
  if (!link) return
  const id = link.getAttribute('href').slice(1)
  if (!anchors.has(id)) return
  event.preventDefault()
  jump(id)
}

function closeDownload(restoreFocus = false) {
  const menu = downloadMenu.value
  if (!menu?.open) return
  if (restoreFocus) menu.querySelector('summary')?.focus()
  menu.open = false
}

function onDownloadFocusOut(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) closeDownload()
}

function markVersion() {
  const data = document.value
  const id = editionId.value
  if (!data?.chapterScope) return
  for (const heading of headingNodes) {
    const label = data.chapterScope[heading.id]?.[id]
    const existing = heading.querySelector('.prd-chapter-scope')
    if (!label) { existing?.remove(); continue }
    const badge = existing ?? heading.ownerDocument.createElement('span')
    badge.className = 'prd-chapter-scope'
    badge.dataset.scope = id
    badge.textContent = label
    if (!existing) heading.append(badge)
  }
  let table = headingNodes.find(node => node.id === data.versionScopeChapter)?.nextElementSibling
  while (table && !table.matches('.prd-table-wrap, h2, h3')) table = table.nextElementSibling
  for (const row of table?.querySelectorAll('tr') ?? []) {
    for (const [index, cell] of [...row.cells].entries()) cell.classList.toggle('prd-current-column', index === data.versionColumns?.[id])
  }
}

watch([document, editionId, () => props.active, () => props.target], async () => {
  if (!document.value || !props.active) { closeDownload(); ++jumpRequest; return }
  await nextTick()
  if (!props.active) return
  if (props.target && props.target !== lastTarget) {
    lastTarget = props.target
    await jump(anchors.has(props.target.chapter) ? props.target.chapter : HOME)
  } else {
    syncChapter()
    // A short chapter cannot scroll its last heading to the top. Preserve the selected anchor.
    reading.value.focus({ preventScroll: true })
  }
}, { flush: 'post' })

watch(selectedId, id => {
  if (props.active) emit('location', id)
})
onMounted(load)
watch(currentDemo, () => { demoExpanded.value = false })
onBeforeUnmount(() => { ++loadRequest; ++jumpRequest; ++revisionRequest; if (pendingFrame) cancelAnimationFrame(pendingFrame) })
</script>
