<script setup>
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { mockPrototypes as catalog } from '@/data/mockPrototypes'
import { selectPrototypes, useLibrary } from '@/stores/library'
import Icon from '@/components/LibraryIcon.vue'
import Cover from '@/components/PrototypeCover.vue'

const library = useLibrary()
const searchBox = ref(null)
const collapsed = ref(false)
const projectColors = { '云麓': '#5485ed', '燃Live': '#ff785b', '星趣': '#9c75ea', '鲸鱼Live': '#24b8b4', '通用': '#e5a441' }
const projects = [...new Set(catalog.flatMap(item => item.projects || []))]
  .sort((a, b) => Object.keys(projectColors).indexOf(a) - Object.keys(projectColors).indexOf(b))
const devices = { '网页端': 'web', '移动端': 'mobile', '客户端': 'pc' }
const modules = [...new Set(catalog.map(item => item.module).filter(Boolean))]
const groups = [
  { id: 'all', title: '全部原型', icon: 'grid' },
  { id: 'recent', title: '最近访问', icon: 'clock' },
  { id: 'favorites', title: '我的收藏', icon: 'star' }
]
const sortOptions = computed(() => ({
  ...(library.scope === 'recent' ? { visited: '最近访问' } : {}),
  updated: '最近更新', oldest: '最早更新', name: '名称排序'
}))
const heading = computed(() => library.scope === 'archive' ? '已归档'
  : groups.find(g => g.id === library.scope)?.title ?? library.scope)
const active = computed(() => catalog.filter(item => !library.archived.includes(item._id)))
const count = id => active.value.filter(item => id === 'all' ||
  (id === 'favorites' || id === 'recent' ? library[id].includes(item._id) : item.projects?.includes(id))).length
const results = computed(() => selectPrototypes(catalog, library))
const hasFilters = computed(() => library.search || library.category || library.module)
const emptyText = computed(() => {
  if (hasFilters.value) return '没有找到匹配的原型'
  return { archive: '暂无归档原型', recent: '还没有访问过原型', favorites: '点击原型旁的星标即可收藏' }[library.scope] || '暂无原型'
})

function shortcut(event) {
  if (event.isComposing || event.altKey) return
  if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') ||
      (event.key === '/' && event.target !== searchBox.value)) {
    event.preventDefault()
    searchBox.value.focus()
    searchBox.value.select()
  }
}

function openPreview(item) {
  window.open('/preview/' + item._id, '_blank', 'noopener')
}

async function copyLink(item) {
  const url = new URL('/preview/' + item._id + '?shared=true', location.origin)
  try {
    await navigator.clipboard.writeText(url.href)
    ElMessage.success('已复制' + (url.hostname === '127.0.0.1' ? '本地预览' : '分享') + '链接')
  } catch {
    window.prompt('请手动复制链接', url.href)
  }
}

function archive(id) {
  library.toggle('archived', id)
  ElMessage.success(library.archived.includes(id) ? '已在本浏览器归档，可从「已归档」恢复' : '已移出归档')
}

watch(() => library.scope, () => window.scrollTo(0, 0))

onMounted(() => {
  document.title = '第一少帅的原型中心'
  window.scrollTo(0, library.scroll)
  window.addEventListener('keydown', shortcut)
})
onBeforeUnmount(() => {
  library.scroll = window.scrollY
  window.removeEventListener('keydown', shortcut)
})
</script>

<template>
  <div class="hub" :class="{ collapsed }">
    <aside>
      <div class="brand">
        <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true">
          <path fill="#4445d8" d="M2 23 16 16a4 4 0 0 1 4 0l14 7q2 1 0 2L20 33a4 4 0 0 1-4 0L2 25q-2-1 0-2Z"/>
          <path fill="#7277ff" stroke="white" stroke-width="1.6" d="M2 16 16 8a4 4 0 0 1 4 0l14 8q2 1 0 2L20 26a4 4 0 0 1-4 0L2 18q-2-1 0-2Z"/>
          <path fill="#5259ed" stroke="white" stroke-width="1.6" d="M2 9 16 1.5a4 4 0 0 1 4 0L34 9q2 1.2 0 2.4l-14 7.5a4 4 0 0 1-4 0L2 11.4q-2-1.2 0-2.4Z"/>
          <path fill="#fff" d="m15 6.6 8 3.6-8 3.6z"/>
        </svg>
        <span>原型中心</span>
      </div>
      <nav aria-label="原型导航">
        <button v-for="group in groups" :key="group.id" :title="group.title" :aria-label="group.title"
          :aria-pressed="library.scope===group.id" @click="library.open(group.id)">
          <Icon :name="group.icon"/><span>{{ group.title }}</span><small>{{ count(group.id) }}</small>
        </button>
        <hr>
        <h2>项目分类</h2>
        <button v-for="project in projects" :key="project" :aria-label="project" :title="project"
          :aria-pressed="library.scope===project" @click="library.open(project)">
          <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" :style="{color: projectColors[project]}">
            <path d="M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.55"/>
            <path d="M2 10h20" stroke="currentColor" stroke-width="1.5"/>
          </svg>
          <span>{{ project }}</span><small>{{ count(project) }}</small>
        </button>
        <hr>
        <button title="已归档" aria-label="已归档" :aria-pressed="library.scope==='archive'" @click="library.open('archive')">
          <Icon name="archive"/><span>已归档</span><small>{{ library.archived.length }}</small>
        </button>
      </nav>
      <div class="owner">
        <img src="/avatar.svg" alt="" width="34" height="34">
        <div>第一少帅<small>个人工作区</small></div>
        <button class="plain" :title="collapsed ? '展开侧栏' : '收起侧栏'" @click="collapsed=!collapsed"><Icon name="panel"/></button>
      </div>
    </aside>
    <main>
      <header>
        <h1>{{ heading }} <span aria-live="polite">{{ results.length }}</span></h1>
        <div class="search">
          <Icon name="search"/>
          <input ref="searchBox" v-model="library.search" placeholder="搜索原型、项目或功能" aria-label="搜索原型、项目或功能" @keydown.esc="library.search=''">
          <button v-if="library.search" class="plain" aria-label="清空搜索" @click="library.search=''; searchBox.focus()"><Icon name="close"/></button>
          <kbd v-else>Ctrl K</kbd>
        </div>
      </header>
      <div class="toolbar">
        <div class="types" role="group" aria-label="设备类型">
          <button v-for="device in ['', ...Object.keys(devices)]" :key="device" :aria-pressed="library.category===device"
            @click="library.category=device">{{ device || '全部' }}</button>
        </div>
        <div class="tools">
          <el-dropdown trigger="click" @command="value => library.module=value">
            <button class="tool" :class="{ applied: library.module }" aria-label="筛选业务模块">
              <Icon name="filter"/>{{ library.module || '筛选' }}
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
              :aria-pressed="library.layout===key" @click="library.save('layout',key)"><Icon :name="key"/></button>
          </div>
        </div>
      </div>
      <section v-if="results.length" :class="library.layout" aria-label="原型列表">
        <article v-for="item in results" :key="item._id">
          <Cover :item="item"/>
          <div class="info">
            <div class="title">
              <h3><RouterLink :title="item.title" :to="'/preview/'+item._id">{{ item.title }}</RouterLink></h3>
              <RouterLink v-if="item.requirementsDocument" class="document" title="查看需求文档"
                :to="'/preview/'+item._id+'?view=document'"><Icon name="doc" width="13" height="13"/>文档</RouterLink>
            </div>
            <p :title="item.description">{{ item.summary || item.description }}</p>
          </div>
          <div class="meta">
            <span class="device"><Icon :name="devices[item.category]" width="14" height="14"/>{{item.category}}</span>
            <span class="project">{{ item.projects?.join(' / ') }}</span>
            <time :datetime="item.updatedAt" :title="'更新于 '+item.updatedAt">{{ item.updatedAt.replaceAll('-', '.') }}</time>
          </div>
          <div class="actions">
            <button class="plain favorite" :aria-pressed="library.favorites.includes(item._id)"
              :title="library.favorites.includes(item._id) ? '取消收藏' : '收藏'"
              :aria-label="'收藏 '+item.title" @click="library.toggle('favorites',item._id)">
              <Icon name="star"/>
            </button>
            <el-dropdown trigger="click">
              <button class="plain more" :aria-label="item.title+' 更多操作'" title="更多操作"><Icon name="more"/></button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="openPreview(item)">
                    <Icon name="external" width="16" class="menu-icon"/>新标签页打开
                  </el-dropdown-item>
                  <el-dropdown-item @click="copyLink(item)"><Icon name="link" width="16" class="menu-icon"/>复制链接</el-dropdown-item>
                  <el-dropdown-item divided @click="archive(item._id)">
                    <Icon name="archive" width="16" class="menu-icon"/>{{ library.scope==='archive' ? '移出归档' : '本地归档' }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </article>
      </section>
      <div v-else class="empty">
        <Icon :name="hasFilters ? 'search' : 'collection'" width="38" height="38"/>
        <h3>{{ emptyText }}</h3>
        <button class="tool" @click="hasFilters ? library.resetFilters() : library.open('all')">{{ hasFilters ? '清空筛选' : '查看全部原型' }}</button>
      </div>
    </main>
  </div>
</template>

<style scoped src="./library.css"></style>
