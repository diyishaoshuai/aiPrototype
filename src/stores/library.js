import { defineStore } from 'pinia'
import { mockPrototypes } from '../data/mockPrototypes.js'

const prefix = 'prototype-hub:'
const known = new Set(mockPrototypes.map(item => item._id))
function read(key) {
  try {
    const data = JSON.parse(localStorage.getItem(prefix + key))
    if (key === 'layout') return data === 'list' ? 'list' : 'grid'
    if (Array.isArray(data)) return [...new Set(data.filter(id => known.has(id)))]
  } catch { /* 页面未获存储权限时本次会话仍可使用。 */ }
  return key === 'layout' ? 'grid' : []
}

export function selectPrototypes(items, filters) {
  const { scope, category, module, search, sort, favorites, recent, archived } = filters
  const terms = search.trim().toLowerCase().split(/\s+/)
  return items.filter(item => {
    const id = item._id
    if ((scope === 'archive') !== archived.includes(id)) return false
    if (scope === 'favorites' && !favorites.includes(id)) return false
    if (scope === 'recent' && !recent.includes(id)) return false
    if (!['all', 'favorites', 'recent', 'archive'].includes(scope) && !item.projects?.includes(scope)) return false
    if (category && item.category !== category) return false
    if (module && item.module !== module) return false
    const haystack = [item.title, item.description, item.summary, item.module, item.category,
      ...(item.projects || []), ...(item.tags || []), item.requirementsDocument && '需求文档']
      .filter(Boolean).join(' ').toLowerCase()
    return terms.every(term => haystack.includes(term))
  }).sort((a, b) => {
    if (sort === 'visited') return recent.indexOf(a._id) - recent.indexOf(b._id)
    if (sort === 'name') return a.title.localeCompare(b.title, 'zh-CN')
    return (sort === 'oldest' ? 1 : -1) * a.updatedAt.localeCompare(b.updatedAt)
  })
}

export const useLibrary = defineStore('library', {
  state: () => ({
    scope: 'all', category: '', module: '', search: '', sort: 'updated', scroll: 0,
    layout: read('layout'), favorites: read('favorites'), recent: read('recent'), archived: read('archived')
  }),
  actions: {
    save(key, value) {
      this[key] = value
      try { localStorage.setItem(prefix + key, JSON.stringify(value)) } catch { /* 仅当次会话 */ }
    },
    refresh(event) {
      for (const key of ['layout','favorites','recent','archived']) {
        if (!event.key || event.key === prefix + key) this[key] = read(key)
      }
    },
    visit(id) {
      this.save('recent', [id, ...this.recent.filter(item => item !== id)])
    },
    toggle(key, id) {
      const ids = this[key]
      this.save(key, ids.includes(id) ? ids.filter(value => value !== id) : [id, ...ids])
    },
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
})
