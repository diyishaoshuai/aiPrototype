import { defineStore } from 'pinia'
import { mockPrototypes } from '../data/mockPrototypes.js'

import publication from '../data/featured.json' with { type: 'json' }

export const defaultFeature = 'live-pk-link'
export const publishedFeature = publication.id
const historyLimit = 5
const prefix = 'prototype-hub:'
const known = new Set(mockPrototypes.map(item => item._id))
function read(key) {
  try {
    const data = JSON.parse(localStorage.getItem(prefix + key))
    if (key === 'layout') return data === 'list' ? 'list' : 'grid'
    if (key === 'featured') return known.has(data) ? data : publishedFeature
    if (key === 'searches') return Array.isArray(data)
      ? data.filter(q => typeof q === 'string' && q.trim() && q.length <= 100).slice(0, historyLimit) : []
    if (Array.isArray(data)) return [...new Set(data.filter(id => known.has(id)))]
  } catch { /* 页面未获存储权限时本次会话仍可使用。 */ }
  if (key === 'featured') return publishedFeature
  return key === 'layout' ? 'grid' : []
}

export function selectPrototypes(items, filters, pinned = filters.pinned || []) {
  const { scope, category, module, search, sort, favorites, recent, archived } = filters
  const terms = search.trim().toLowerCase().split(/\s+/)
  return items.filter(item => {
    const id = item._id
    if ((scope === 'archive') !== archived.includes(id)) return false
    if (scope === 'favorites' && !favorites.includes(id)) return false
    if (scope === 'recent' && !recent.includes(id)) return false
    if (!['all', 'favorites', 'recent', 'archive'].includes(scope) && !item.projects?.includes(scope)) return false
    if (filters.projectFilter && !item.projects?.includes(filters.projectFilter)) return false
    if (category && item.category !== category) return false
    if (module && item.module !== module) return false
    const haystack = [item.title, item.description, item.summary, item.module, item.category,
      ...(item.projects || []), ...(item.tags || []), item.requirementsDocument && '需求文档']
      .filter(Boolean).join(' ').toLowerCase()
    return terms.every(term => haystack.includes(term))
  }).sort((a, b) => {
    if (sort === 'updated' && pinned.length) {
      const order = Number(pinned.includes(b._id)) - Number(pinned.includes(a._id))
      if (order) return order
    }
    if (sort === 'visited') return recent.indexOf(a._id) - recent.indexOf(b._id)
    if (sort === 'name') return a.title.localeCompare(b.title, 'zh-CN')
    return (sort === 'oldest' ? 1 : -1) * a.updatedAt.localeCompare(b.updatedAt)
  })
}

const browseState = () => ({
  scope: 'all', category: '', module: '', search: '', sort: 'updated', scroll: 0,
  layout: 'grid', favorites: [], recent: [], archived: []
})

const browseActions = {
  resetFilters() {
    this.search = ''
    this.category = ''
    this.module = ''
  },
  open(scope) {
    this.scope = scope
    this.resetFilters()
    this.sort = scope === 'recent' ? 'visited' : 'updated'
  }
}

// 作品集只在页面间保留浏览状态，不读取或写入整理视图中的私人偏好。
const portfolioOptions = {
  state: () => ({ ...browseState(), welcomed: false, projectId: '' }),
  actions: {
    ...browseActions,
    selectProject(scope) {
      if (this.scope === scope) return
      this.scope = scope
      this.category = ''
      this.module = ''
    },
    resetSelection() {
      this.scope = 'all'
      this.resetFilters()
    }
  }
}

export const usePortfolio = defineStore('portfolio', portfolioOptions)
export const useVisitor = defineStore('visitor', portfolioOptions)

export const useLibrary = defineStore('library', {
  state: () => ({
    ...browseState(),
    projectFilter: '', temporary: false,
    featured: read('featured'), pinned: read('pinned'), searches: read('searches'),
    layout: read('layout'), favorites: read('favorites'), recent: read('recent'), archived: read('archived')
  }),
  getters: {
    counts(state) {
      return Object.fromEntries(['all', 'recent', 'favorites', 'archive'].map(scope =>
        [scope, selectPrototypes(mockPrototypes, { ...state, scope }).length]))
    }
  },
  actions: {
    resetFilters() {
      browseActions.resetFilters.call(this)
      this.projectFilter = ''
    },
    selectProject(name) {
      if (name === this.projectFilter) return
      this.projectFilter = name
      this.category = ''
      this.module = ''
    },
    open(scope) {
      if (this.scope === scope) return
      this.scope = scope
      if (scope === 'recent') this.sort = 'visited'
      else if (this.sort === 'visited') this.sort = 'updated'
    },
    save(key, value) {
      this[key] = value
      try { localStorage.setItem(prefix + key, JSON.stringify(value)) } catch { this.temporary = true }
    },
    refresh(event) {
      for (const key of ['layout','favorites','recent','archived','featured','pinned','searches']) {
        if (!event.key || event.key === prefix + key) this[key] = read(key)
      }
    },
    feature(id) {
      if (known.has(id) && id !== this.featured) this.save('featured', id)
    },
    remember(query) {
      const term = query.trim().replace(/\s+/g, ' ')
      if (!term || term.length > 100 || term === this.searches[0]) return
      const rest = this.searches.filter(q => q.toLowerCase() !== term.toLowerCase())
      this.save('searches', [term, ...rest].slice(0, historyLimit))
    },
    visit(id) {
      this.save('recent', [id, ...this.recent.filter(item => item !== id)])
    },
    // 仅记录发生变化的 ID。混选已收藏和未收藏项时，撤销不能覆盖原来的收藏。
    change(key, ids, enabled) {
      if (!['favorites', 'archived', 'pinned'].includes(key)) return
      const next = new Set(this[key])
      const changed = []
      for (const id of ids) {
        if (!known.has(id) || next.has(id) === enabled) continue
        if (enabled) next.add(id)
        else next.delete(id)
        changed.push(id)
      }
      if (!changed.length) return
      this.save(key, [...next])
      return { key, ids: changed, enabled }
    },
    toggle(key, id) {
      return this.change(key, [id], !this[key].includes(id))
    }
  }
})
