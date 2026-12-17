<script setup>
import { computed, nextTick, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { rememberBrowse, recallBrowse } from '@/utils/browseMemory'
import { mockPrototypes as catalog } from '@/data/mockPrototypes'
import { defaultFeature, publishedFeature, selectPrototypes, useLibrary, usePortfolio, useVisitor } from '@/stores/library'
import { collectionPath, localPreview, portfolioContext, workLocation, projectEdition, projects, projectItems } from '@/utils/portfolio'
import ShareDialog from '@/components/ShareDialog.vue'
import Icon from '@/components/LibraryIcon.vue'
import { ElDropdown, ElDropdownMenu, ElDropdownItem } from 'element-plus'
import 'element-plus/es/components/dropdown/style/css'
import 'element-plus/es/components/dropdown-menu/style/css'
import 'element-plus/es/components/dropdown-item/style/css'
import PaperSpotlight from '@/components/PaperSpotlight.vue'
import SearchHit from '@/components/SearchHit.vue'
import Cover from '@/components/PrototypeCover.vue'

const route = useRoute()
const local = localPreview(location.hostname)
const context = computed(() => portfolioContext(route.query, location.hostname))
const organizing = computed(() => context.value.organizing)
const owner = usePortfolio()
const visitor = useVisitor()
const portfolio = computed(() => context.value.shared ? visitor : owner)
const personal = useLibrary()
const library = computed(() => organizing.value ? personal : portfolio.value)
const project = computed(() => context.value.project)
const source = computed(() => {
  if (context.value.invalidProject) return []
  return project.value ? projectItems(catalog, project.value) : catalog
})
const sharing = ref(null)
const shareProject = computed(() => projects.find(entry => entry.name === owner.scope && !organizing.value))
const home = computed(() => project.value ? context.value.back : context.value.shared ? collectionPath : '/dashboard')
const homeTitle = computed(() => project.value ? project.value.name + '项目首页' : '原型中心首页')
const searchBox = ref(null)
const privateView = computed(() => local && !context.value.shared)
const featured = computed(() => catalog.find(item => item._id === (privateView.value ? personal.featured : publishedFeature)))
const staged = ref(publishedFeature)
const saving = ref(false)
const stageMessage = ref('')
watch(() => personal.featured, () => { stageMessage.value = '' })
async function stageFeature() {
  const item = featured.value
  if (saving.value) return
  saving.value = true
  try {
    const response = await fetch('/__local/featured', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item._id, previous: staged.value }), signal: AbortSignal.timeout(6000)
    })
    const { id } = await response.json()
    if (response.status === 409) {
      staged.value = id
      stageMessage.value = '发布配置已更新，请核对主推后重试。'
    } else if (response.ok && id === item._id) {
      staged.value = id
      stageMessage.value = '已保存，下次发布生效。'
    } else throw new Error()
  } catch {
    stageMessage.value = '保存失败，请确认使用最新的本地预览服务。'
  } finally {
    saving.value = false
  }
}
const pinned = computed(() => privateView.value ? personal.pinned : [])
const scope = computed(() => organizing.value ? personal.projectFilter : portfolio.value.scope)
function itemLocation(id, document = false) {
  return workLocation(id, context.value, document, scope.value)
}
function shareItem(item) {
  const edition = projectEdition(item._id, context.value, scope.value)
  sharing.value = edition ? { item, state: { edition }, summary: projects.find(p => p.id === edition).name + '版' } : { item }
}
const historyOpen = ref(false)
const cursor = ref(-1)
const showHistory = computed(() => privateView.value && historyOpen.value && !library.value.search && personal.searches.length > 0)
function rememberSearch() {
  if (privateView.value) personal.remember(library.value.search)
}
function useSearch(term) {
  historyOpen.value = false
  library.value.search = term
  searchBox.value.focus()
  rememberSearch()
}
function forgetSearch(term) {
  personal.save('searches', term ? personal.searches.filter(q => q !== term) : [])
  cursor.value = -1
  searchBox.value.focus()
}
function searchKey(e) {
  if (e.isComposing) return
  if (e.key === 'Escape') {
    library.value.search = ''
    historyOpen.value = false
  } else if (e.key === 'Enter') {
    if (showHistory.value && personal.searches[cursor.value]) useSearch(personal.searches[cursor.value])
    else rememberSearch()
  } else if (privateView.value && !library.value.search && personal.searches.length && ['ArrowUp','ArrowDown'].includes(e.key)) {
    e.preventDefault()
    historyOpen.value = true
    const count = personal.searches.length
    cursor.value = (Math.max(cursor.value, e.key === 'ArrowUp' ? 0 : -1) + (e.key === 'ArrowUp' ? -1 : 1) + count) % count
  }
}
function leaveSearch(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) historyOpen.value = false
}
watch(showHistory, visible => { if (!visible) cursor.value = -1 })
const projectTabs = ['all', ...projects.map(entry => entry.name)]
const devices = { '网页端': 'web', '移动端': 'mobile', '客户端': 'pc' }
const modules = computed(() => [...new Set(source.value.map(item => item.module).filter(Boolean))])
const terminals = computed(() => Object.keys(devices).filter(name => source.value.some(item => item.category === name)))
const groups = { all: '未归档', recent: '最近访问', favorites: '我的收藏', archive: '已归档' }
const groupIcons = { all: 'collection', recent: 'clock', favorites: 'star', archive: 'archive' }
// 每张卡片用一圈主线和少量回笔，按当前可见顺序轮换。
const frames = [
  ['M-2 2Q110 0 232 2T402 1M398 -2Q400 104 398 212L399 322M402 318Q327 320 217 318T-2 319M1 323Q3 159 1 -2',
   'M2 4L120 2M396 233L397 318L281 317M3 320L4 268'],
  ['M1 1Q124 3 203 1T401 2M399 -1L398 173Q398 271 400 320M402 319L291 318Q139 317 0 319M2 321Q0 202 2 93L2 -3',
   'M4 116L4 4L39 3M310 3Q367 4 397 3L397 43M120 316L215 317'],
  ['M3 -1L1 103Q3 224 1 322M-1 318Q75 320 200 318L401 319M399 322Q397 126 399 0M402 1Q261 3 180 1L-2 2',
   'M4 239L3 316Q64 318 97 316M277 3L397 4M396 89L397 204']
]
const sortOptions = computed(() => ({
  ...(library.value.scope === 'recent' ? { visited: '最近访问' } : {}),
  updated: pinned.value.length ? '置顶优先' : '最近更新', oldest: '最早更新', name: '名称排序'
}))
const results = computed(() => selectPrototypes(source.value, library.value, pinned.value))
const hasFilters = computed(() => {
  const { category, module, search, scope, projectFilter } = library.value
  return !!(projectFilter || category || module || search.trim() || (!organizing.value && scope !== 'all'))
})
function resetSelection() {
  if (organizing.value) personal.resetFilters()
  else portfolio.value.resetSelection()
}

const archivedMatches = computed(() => organizing.value && personal.scope === 'all' && personal.counts.archive > 0)
const emptyText = computed(() => {
  if (archivedMatches.value) return hasFilters.value ? '符合条件的原型均已归档' : '所有原型都已归档'
  if (hasFilters.value) return '没有找到匹配的原型'
  return { archive: '暂无归档原型', recent: '还没有访问过原型', favorites: '点亮原型旁的星标即可收藏' }[library.value.scope] || '暂无原型'
})

function shortcut(event) {
  if (sharing.value || !searchBox.value || event.isComposing || event.altKey) return
  if (event.key === 'Escape' && selecting.value && !event.defaultPrevented && event.target !== searchBox.value) stopSelection()
  if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') ||
      (event.key === '/' && event.target !== searchBox.value)) {
    event.preventDefault()
    searchBox.value.focus()
    searchBox.value.select()
  }
}

function backToTop() {
  window.scrollTo(0, 0)
}
function changeLayout(key) {
  if (organizing.value) personal.save('layout', key)
  else portfolio.value.layout = key
}

function saveBrowse() {
  rememberBrowse(context.value, library.value, results.value, window.scrollY)
}
onBeforeRouteLeave(saveBrowse)
onBeforeRouteUpdate(saveBrowse)
// 恢复列表时等卡片完成布局，再恢复浏览位置。
watch(context, entry => {
  const id = entry.project?.id || ''
  if (entry.shared && visitor.projectId !== id) {
    visitor.$reset()
    visitor.projectId = id
  }
  const snapshot = recallBrowse(entry)
  if (snapshot) library.value.$patch(snapshot.state)
  const y = library.value.scroll
  nextTick(() => window.scrollTo(0, y))
  sharing.value = null
  document.title = (id ? entry.project.name + ' · ' : '') + '第一少帅的原型中心'
}, { immediate: true })

const selecting = ref(false)
const selected = ref([])
const notice = ref(null)
let timer
const hasAll = computed(() => results.value.length > 0 && selected.value.length === results.value.length)
const inArchive = computed(() => personal.scope === 'archive')
const needsStar = computed(() => selected.value.some(id => !personal.favorites.includes(id)))
function stopSelection() {
  selecting.value = false
  selected.value = []
}
function toggleAll() {
  selected.value = hasAll.value ? [] : results.value.map(item => item._id)
}
// 仅允许对可见条目操作。跨分类退出批量模式；筛选收窄后取消隐藏项的选中。
watch(results, rows => {
  if (!selecting.value) return
  if (!rows.length) stopSelection()
  else selected.value = selected.value.filter(id => rows.some(item => item._id === id))
})
watch(() => personal.scope, stopSelection)
function dismiss() {
  clearTimeout(timer)
  notice.value = null
}
function applyChange(key, ids, enabled) {
  const change = personal.change(key, ids, enabled)
  if (!change) return
  stopSelection()
  const label = {
    archived: enabled ? '已归档' : '已恢复',
    favorites: enabled ? '已收藏' : '已取消收藏',
    pinned: enabled ? '已置顶' : '已取消置顶'
  }[key]
  notify({ ...change, text: label + ' ' + change.ids.length + ' 个原型' })
}
function displayAction(item, action) {
  const id = item._id
  if (action === 'archived') return applyChange('archived', [id], !inArchive.value)
  if (action === 'pinned') return applyChange('pinned', [id], !pinned.value.includes(id))
  const previous = personal.featured
  personal.feature(previous === id ? defaultFeature : id)
  notify({ previous, text: '首页主推：' + featured.value.title })
}
function notify(message) {
  dismiss()
  notice.value = message
  timer = setTimeout(dismiss, 8000)
}
function undo() {
  const { key, ids, enabled } = notice.value
  if (notice.value.previous) personal.feature(notice.value.previous)
  else personal.change(key, ids, !enabled)
  dismiss()
}

watch(organizing, () => {
  dismiss()
  stopSelection()
})
onMounted(() => {
  window.addEventListener('pagehide', saveBrowse)
  window.addEventListener('keydown', shortcut)
})
onBeforeUnmount(() => {
  dismiss()
  window.removeEventListener('pagehide', saveBrowse)
  window.removeEventListener('keydown', shortcut)
})
</script>

<template>
  <div class="hub paper" :class="{ organizing, selecting }">
    <main v-if="context.invalidProject" class="empty">
      <Icon name="collection" width="38" height="38"/>
      <h1>找不到这个项目</h1>
      <p>分享链接可能不完整，请联系分享人重新获取。</p>
    </main>
    <template v-else>
    <header>
      <div class="wrap mast">
        <RouterLink :to="home" class="brand" :aria-label="homeTitle" :title="homeTitle" @click="portfolio.resetSelection()">
          <svg viewBox="0 0 44 44" fill="none" stroke="#222b40" stroke-width="1.18" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
            <path d="M9.6 2.4Q19 .9 32.6 1.5Q42.7 1.9 42.4 12.6L42.7 29Q43.2 42 33.4 42.1Q21.3 43.1 10.7 42Q1.7 41.7 1.35 33Q.9 22 1.9 11Q2.1 1.4 14.6 1.2"/>
            <path d="M2.2 35Q3.9 41.7 13 40.8M32.3 2.6Q39.9 2.2 41.3 9.7" stroke-width=".63"/>
          </svg>
          <img src="/avatar.svg" alt="" width="40" height="40">
        </RouterLink>
        <div class="search" @focusout="leaveSearch" @keydown.esc="historyOpen=false">
          <svg class="search-line" viewBox="0 0 360 40" preserveAspectRatio="none" aria-hidden="true">
            <path d="M10 1Q170 2 350 1Q359 1 359 9L358 32Q358 39 350 39Q210 38 9 39Q1 39 1 31L2 8Q2 1 12 1"/>
            <path d="M2 31Q2 37 13 37L83 38M300 2L351 2Q357 2 357 11" stroke-width=".85"/>
            <path class="tracing" pathLength="1" d="M4 34Q6 36 13 36Q203 37 350 36Q356 36 356 30L356 8Q356 3 349 4Q154 3 10 4Q3 4 4 13L4 32"/>
          </svg>
          <Icon name="search"/>
          <input ref="searchBox" v-model="library.search" placeholder="搜索原型、项目或功能" aria-label="搜索原型、项目或功能" autocomplete="off"
            @focus="historyOpen=true" @click="historyOpen=true" @keydown="searchKey" @input="historyOpen=true"
            :aria-activedescendant="showHistory && cursor>=0 ? 'history-'+cursor : undefined">
          <button v-if="library.search" class="plain" aria-label="清空搜索" @mousedown.prevent @click="library.search=''; searchBox.focus()"><Icon name="close"/></button>
          <kbd v-else>Ctrl K</kbd>
          <section v-if="showHistory" class="history" aria-label="最近搜索" @mousedown.prevent>
            <div>最近搜索<button @click="forgetSearch()">清空记录</button></div>
            <div v-for="(term,i) in personal.searches" :id="'history-'+i" :key="term" :class="{ active:i===cursor }">
              <button @click="useSearch(term)"><Icon name="clock" width="14"/><span>{{ term }}</span></button>
              <button :aria-label="'移除搜索：'+term" @click="forgetSearch(term)"><Icon name="close" width="14"/></button>
            </div>
          </section>
        </div>
        <RouterLink v-if="local && !context.shared" class="organize"
          :to="organizing ? '/dashboard' : '/dashboard?organize=1'">
          <Icon :name="organizing ? 'back' : 'collection'" width="16"/>{{ organizing ? '返回首页' : '整理原型' }}
        </RouterLink>
        <button v-if="!context.shared" class="share" aria-haspopup="dialog" @click="sharing={ project: shareProject }">
          <Icon name="share" width="16"/>{{ shareProject ? '分享项目' : '分享首页' }}
        </button>
      </div>
    </header>
    <main class="wrap">
      <section v-if="!project && !organizing && featured && !hasFilters" class="intro" aria-label="欢迎与原型演示">
        <div class="hello">
          <h1>
            <span class="welcome">欢迎来到<svg viewBox="0 0 38 32" aria-hidden="true">
              <path d="M5 19 3 5m10 15L23 4m-3 22 14-4" fill="none" stroke="currentColor" stroke-width="4.8" stroke-linecap="round"/>
            </svg></span>
            <span class="name">第一少帅<svg viewBox="0 0 260 32" preserveAspectRatio="none" aria-hidden="true">
              <path :class="{ drawing: !portfolio.welcomed }" @animationend="portfolio.welcomed = true"
                pathLength="1" d="M2 17Q64 5 161 11T258 10M17 23Q67 13 149 16" stroke="#cb3c32" stroke-width="3.2" stroke-linecap="round" fill="none"/>
            </svg></span>的原型中心
          </h1>
          <p>从直播间到运营后台，打开原型体验流程，查阅需求确认细节。</p>
          <div class="entry">
            <RouterLink class="play" :to="itemLocation(featured._id)">
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                <path d="M5 4q0-2 2-1l10 6q1.7 1 0 2L7 17q-2 1-2-1Z" fill="currentColor"/>
              </svg>
              {{ featured.title }}演示
            </RouterLink>
            <RouterLink v-if="featured.requirementsDocument" class="read" :to="itemLocation(featured._id, true)"
              :aria-label="'查看'+featured.title+'需求文档'"><Icon name="guide" width="17"/>查看需求文档</RouterLink>
          </div>
        </div>
        <RouterLink class="feature" :to="itemLocation(featured._id)" :aria-label="'体验'+featured.title+'演示'">
          <div v-if="featured._id!==defaultFeature" class="feature-sheet">
            <Cover :item="featured" :key="featured._id"/>
          </div>
          <PaperSpotlight v-else/>
        </RouterLink>
      </section>
      <section v-if="organizing" class="local-tools" aria-label="整理原型">
        <div class="organizer-heading">
          <svg class="files" viewBox="0 0 74 64" fill="white" stroke="#292929" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
            <path d="M5 17 25 14 32 19 58 15 65 51 11 57Z" fill="#eee"/>
            <path d="M11 14 51 4 60 43 18 52Z"/>
            <path d="M24 7 63 11 59 51 19 49Z"/>
            <path d="m31 16 13 1m-14 5 24 2" stroke-width="1.5"/>
            <path d="M9 31Q9 28 12 28L66 24Q70 24 69 27L63 54 13 59Z"/>
            <path d="m16 55 24-2M56 27l11-1" stroke-width=".9"/>
            <path d="m41 31 2 6 7 1-6 4 1 7-6-4-6 3 2-7-5-5 7 1Z" stroke="#be392e" stroke-width="2" fill="none"/>
          </svg>
          <div>
            <h1>整理原型</h1>
            <p v-if="personal.temporary" role="alert">浏览器无法保存，整理结果仅本次有效。</p>
            <p v-else>置顶与收藏仅本机可见。主推可随下次发布同步。</p>
            <div class="publish-feature" role="status">
              本机主推：{{ featured.title }}
              <button v-if="staged!==personal.featured" :disabled="saving" @click="stageFeature">{{ saving ? '正在保存…' : '用于下次发布' }}</button>
              <span v-if="stageMessage">{{ stageMessage }}</span>
              <span v-else-if="staged===personal.featured">与发布配置一致</span>
            </div>
          </div>
          <button class="batch-start" :aria-pressed="selecting" :disabled="!results.length" @click="selecting ? stopSelection() : (selecting=true)">
            <Icon :name="selecting?'close':'list'" width="16"/>{{ selecting ? '取消选择' : '批量整理' }}
          </button>
        </div>
      </section>
      <div class="toolbar">
        <div v-if="project" class="project-heading">
          <h1>{{ project.name }}原型</h1>
          <span aria-live="polite">{{ results.length }} 个原型</span>
        </div>
        <div v-else-if="!organizing" class="types" role="group" aria-label="所属项目">
          <button v-for="key in projectTabs" :key="key" :aria-pressed="library.scope===key"
            @click="portfolio.selectProject(key)">
            {{ key === 'all' ? '全部原型' : key }}
            <template v-if="library.scope===key">
              <span class="total" aria-live="polite">{{ results.length }}</span>
              <svg class="selection-ring" viewBox="0 0 117 44" preserveAspectRatio="none" aria-hidden="true">
                <path class="drawing" pathLength="1" d="M78 3C30 -3 -9 13 4 30C19 51 121 40 114 19C111 8 81 2 57 5M13 36Q24 43 53 42"/>
              </svg>
            </template>
          </button>
        </div>
        <nav v-else class="folders" aria-label="本机原型整理">
          <button v-for="(label, key) in groups" :key="key" :aria-pressed="personal.scope===key"
            @click="personal.open(key)">
            <Icon :name="groupIcons[key]" width="16"/>
            {{ label }} <span>{{ personal.counts[key] }}</span>
          </button>
        </nav>
        <div class="tools">
          <button v-if="hasFilters && results.length" class="tool reset" @click="resetSelection">
            <Icon name="close" width="14"/>重置筛选
          </button>
          <el-dropdown v-if="organizing" trigger="click" @command="personal.selectProject">
            <button class="tool" :class="{ applied: personal.projectFilter }" aria-label="筛选所属项目">
              {{ personal.projectFilter || '全部项目' }}<Icon name="down" width="14"/>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="name in ['', ...projects.map(entry=>entry.name)]" :key="name" :command="name">
                  <span class="option">{{ name || '全部项目' }}<Icon v-if="name===personal.projectFilter" name="check"/></span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-dropdown trigger="click" @command="value => library.category=value">
            <button class="tool" :class="{ applied: library.category }" aria-label="筛选设备类型">{{ library.category || '全部终端' }}<Icon name="down" width="14"/></button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="device in ['', ...terminals]" :key="device" :command="device">
                  <span class="option">{{ device || '全部终端' }}<Icon v-if="device===library.category" name="check"/></span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-dropdown trigger="click" @command="value => library.module=value">
            <button class="tool" :class="{ applied: library.module }" aria-label="筛选业务模块">
              <Icon name="filter"/>{{ library.module || '全部模块' }}
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="area in ['', ...modules]" :key="area" :command="area">
                  <span class="option">{{ area || '全部模块' }}<Icon v-if="area===library.module" name="check"/></span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-dropdown trigger="click" @command="value => library.sort=value">
            <button class="tool" aria-label="选择排序方式"><Icon name="sort"/>{{ sortOptions[library.sort] }}<Icon name="down" width="14"/></button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="(label, id) in sortOptions" :key="id" :command="id">
                  <span class="option">{{ label }}<Icon v-if="id===library.sort" name="check"/></span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <div class="switch" role="group" aria-label="切换视图">
            <button v-for="(label, key) in {grid:'卡片视图',list:'列表视图'}" :key="key" :aria-label="label" :title="label"
              :aria-pressed="library.layout===key" @click="changeLayout(key)"><Icon :name="key"/></button>
          </div>
        </div>
      </div>
      <section v-if="results.length" :class="library.layout" aria-label="原型列表">
        <article v-for="(item, index) in results" :key="item._id" :class="{ chosen:selected.includes(item._id) }">
          <label v-if="selecting" class="pick" :title="item.title">
            <input v-model="selected" type="checkbox" :value="item._id" :aria-label="'选择 '+item.title">
            <span aria-hidden="true"><Icon name="check" width="17"/></span>
          </label>
          <svg v-if="library.layout==='grid'" class="pencil-outline" viewBox="0 0 400 320" preserveAspectRatio="none" aria-hidden="true">
            <path v-for="stroke in frames[index % frames.length]" :key="stroke" :d="stroke"/>
          </svg>
          <div v-if="!selecting && ((organizing && item._id===personal.featured) || pinned.includes(item._id))" class="flags">
            <span v-if="organizing && item._id===personal.featured">主推</span>
            <span v-if="pinned.includes(item._id)">置顶</span>
          </div>
          <div class="thumbnail">
            <Cover :item="item" :lazy="index >= 3"/>
            <span class="open-mark" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 18 6M7 6h11v11"/></svg></span>
          </div>
          <div class="info">
            <div class="title">
              <h3 v-if="selecting"><SearchHit :text="item.title" :query="library.search"/></h3>
              <h3 v-else><RouterLink :title="item.title" @click="rememberSearch" :to="itemLocation(item._id)"><SearchHit :text="item.title" :query="library.search"/></RouterLink></h3>
              <RouterLink v-if="!selecting && item.requirementsDocument" class="document" title="查看需求文档"
                :aria-label="'查看'+item.title+'需求文档'" @click="rememberSearch" :to="itemLocation(item._id, true)"><Icon name="doc" width="13" height="13"/>需求文档</RouterLink>
            </div>
            <p :title="item.description"><SearchHit :text="item.summary || item.description" :query="library.search"/></p>
          </div>
          <div class="meta">
            <span class="device"><Icon :name="devices[item.category]" width="14" height="14"/><SearchHit :text="item.category" :query="library.search"/></span>
            <span class="project"><SearchHit :text="item.projects?.join(' / ')" :query="library.search"/></span>
            <time :datetime="item.updatedAt" :title="'更新于 '+item.updatedAt">{{ item.updatedAt.replaceAll('-', '.') }}</time>
          </div>
          <div v-if="!context.shared && !selecting" class="actions">
            <button v-if="organizing" class="plain favorite" :aria-pressed="personal.favorites.includes(item._id)"
              :title="personal.favorites.includes(item._id) ? '取消收藏' : '收藏'"
              :aria-label="'收藏 '+item.title" @click="applyChange('favorites',[item._id],!personal.favorites.includes(item._id))"><Icon name="star"/></button>
            <el-dropdown v-if="organizing" trigger="click" @command="action=>displayAction(item,action)">
              <button class="plain" :aria-label="'更多操作：'+item.title" title="主推、置顶与归档">
                <svg width="18" height="16" fill="currentColor" aria-hidden="true">
                  <circle v-for="x in [3,9,15]" :key="x" :cx="x" cy="8" r="1.7"/>
                </svg>
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="featured" :disabled="item._id===defaultFeature && item._id===personal.featured">
                    {{ item._id!==personal.featured ? '设为首页主推' : item._id===defaultFeature ? '当前首页主推' : '恢复默认主推' }}
                  </el-dropdown-item>
                  <el-dropdown-item command="pinned">{{ pinned.includes(item._id) ? '取消置顶' : '置顶' }}</el-dropdown-item>
                  <el-dropdown-item command="archived" divided>{{ inArchive ? '移出归档' : '本地归档' }}</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <button class="plain copy-link" aria-haspopup="dialog" :aria-label="'复制原型链接：'+item.title" @click="shareItem(item)">
              <Icon name="link"/>
              <span aria-hidden="true">复制原型链接</span>
            </button>
          </div>
        </article>
      </section>
      <div v-else class="empty">
        <Icon :name="hasFilters ? 'search' : 'collection'" width="38" height="38"/>
        <h3>{{ emptyText }}</h3>
        <button v-if="archivedMatches" class="tool" @click="personal.open('archive')">查看已归档（{{ personal.counts.archive }}）</button>
        <button v-if="hasFilters" class="tool" @click="resetSelection">重置筛选</button>
        <button v-else-if="!archivedMatches" class="tool" @click="library.open('all')">{{ organizing ? '查看未归档' : '查看全部原型' }}</button>
      </div>
      <div v-if="selecting" class="batch" role="group" aria-label="批量整理">
        <label><input type="checkbox" :checked="hasAll" :indeterminate="!!selected.length && !hasAll" @change="toggleAll">全选当前结果</label>
        <span aria-live="polite">已选 {{ selected.length }} / {{ results.length }}</span>
        <button :disabled="!selected.length" @click="applyChange('favorites',selected,needsStar)">
          <Icon name="star" width="16"/>{{ needsStar || !selected.length ? '收藏' : '取消收藏' }}
        </button>
        <button :disabled="!selected.length" @click="applyChange('archived',selected,!inArchive)">
          <Icon :name="inArchive ? 'back':'archive'" width="16"/>{{ inArchive ? '移出归档' : '归档' }}
        </button>
        <button aria-label="退出批量整理" @click="stopSelection"><Icon name="close"/></button>
      </div>
      <div v-else-if="organizing && notice" class="notice" role="status">
        {{ notice.text }}<button @click="undo">撤销</button>
        <button aria-label="关闭提示" @click="dismiss"><Icon name="close" width="15"/></button>
      </div>
      <footer>
          <span class="signature">第一少帅</span>
          <svg viewBox="0 0 900 12" preserveAspectRatio="none" aria-hidden="true">
            <path d="M1 6Q164 3 363 6T898 5M15 9L130 6M747 4L888 3"/>
          </svg>
        <button @click="backToTop">回到顶部 ↑</button>
      </footer>
    </main>
    <ShareDialog v-if="sharing && !context.shared" :target="sharing" @close="sharing=null"/>
    </template>
  </div>
</template>

<style scoped src="./library.css"></style>
<style scoped src="./paper.css"></style>
<style scoped src="./organizer.css"></style>
