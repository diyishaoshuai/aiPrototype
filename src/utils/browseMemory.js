import { mockPrototypes } from '../data/mockPrototypes.js'
import { projects } from './portfolio.js'

const projectNames = projects.map(p => p.name)
const cache = new Map()
function key(context) {
  if (context.invalidProject) return ''
  const scope = context.shared ? 'visitor:' + (context.project?.id || 'all')
    : context.organizing ? 'organizer' : 'home'
  return 'prototype-hub:browse:' + scope
}

function itemsFor(context) {
  return mockPrototypes.filter(item => !context.project || item.projects.includes(context.project.name))
}

// 一个标签页内按访问范围隔离。仅保留列表显示状态，不序列化整个 Pinia 或分享参数。
export function rememberBrowse(context, store, rows, scroll) {
  const id = key(context)
  if (!id) return
  const { search, category, module, scope, projectFilter, sort, layout } = store
  const value = { search, category, module, scope, projectFilter, sort, layout, scroll, ids: rows.map(item => item._id) }
  cache.set(id, value)
  try { sessionStorage.setItem(id, JSON.stringify(value)) } catch { /* 禁用存储时仍支持站内返回。 */ }
}

export function recallBrowse(context) {
  const id = key(context)
  if (!id) return
  let value = cache.get(id)
  if (!value) {
    try { value = JSON.parse(sessionStorage.getItem(id)) } catch { return }
  }
  if (!value || !Array.isArray(value.ids)) return
  const items = itemsFor(context)
  const groups = context.organizing ? ['recent', 'favorites', 'archive'] : context.project ? [] : projectNames
  const scope = groups.includes(value.scope) ? value.scope : 'all'
  const sorts = scope === 'recent' ? ['oldest','name','visited'] : ['oldest','name']
  const state = {
    scope, search: typeof value.search === 'string' ? value.search : '',
    category: items.some(item => item.category === value.category) ? value.category : '',
    module: items.some(item => item.module === value.module) ? value.module : '',
    sort: sorts.includes(value.sort) ? value.sort : 'updated',
    layout: value.layout === 'list' ? 'list' : 'grid',
    scroll: Number.isFinite(value.scroll) ? Math.max(0, value.scroll) : 0
  }
  if (context.organizing) state.projectFilter = projectNames.includes(value.projectFilter) ? value.projectFilter : ''
  const ids = [...new Set(value.ids.filter(id => items.some(item => item._id === id)))]
  return { state, ids }
}

export function neighbors(context, current) {
  if (!context.back || context.invalidProject) return {}
  const snapshot = recallBrowse(context)
  const useSnapshot = snapshot?.ids.includes(current)
  const ids = useSnapshot ? snapshot.ids : itemsFor(context).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).map(item => item._id)
  const index = ids.indexOf(current)
  if (index === -1) return {}
  return { previous: ids[index-1], next: ids[index+1],
    scope: useSnapshot ? snapshot.state.projectFilter || snapshot.state.scope : '' }
}
