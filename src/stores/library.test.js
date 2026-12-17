import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { searchHits } from '../utils/searchHits.js'
import { createPinia } from 'pinia'
import { mockPrototypes as catalog } from '../data/mockPrototypes.js'
import { publishedFeature, selectPrototypes, useLibrary, usePortfolio } from './library.js'

const defaults = { scope: 'all', search: '', sort: 'updated', favorites: [], recent: [], archived: [] }
const result = filters => selectPrototypes(catalog, { ...defaults, ...filters }).map(item => item._id)

test('原型 ID 唯一，登记的封面和原型入口均存在', () => {
  assert.equal(new Set(catalog.map(item => item._id)).size, catalog.length)
  for (const item of catalog) {
    assert.ok(existsSync(new URL('../../public' + item.coverImage, import.meta.url)), item.coverImage)
    assert.ok(existsSync(new URL('../..' + item.filePath, import.meta.url)), item.filePath)
  }
})

test('项目、终端、模块与多关键词可叠加', () => {
  const filters = { scope: '云麓', module: '运营后台', category: '网页端', search: ' 活动统计   送礼 ' }
  assert.deepEqual(result(filters), ['activity-statistics'])
  assert.deepEqual(result({ ...filters, category: '移动端' }), [])
})

test('跨项目原型在两个项目中均可按文档、标签检索', () => {
  for (const scope of ['云麓', '燃Live']) {
    assert.ok(result({ scope, search: 'pk 需求文档' }).includes('live-pk-link'))
  }
})

test('切换项目清除终端和模块，同一项目重复点击不丢条件', () => {
  const view = usePortfolio(createPinia())
  view.selectProject('云麓')
  view.category = '网页端'
  view.module = '运营后台'
  view.selectProject('云麓')
  assert.deepEqual(result(view), ['activity-statistics', 'admin-overview'])
  view.selectProject('燃Live')
  assert.equal(view.category, '')
  assert.equal(view.module, '')
  assert.deepEqual(result(view), ['live-pk-link'])
})

test('项目切换保留关键词，重置筛选回到全部原型，两者都保留排序和视图', () => {
  const view = usePortfolio(createPinia())
  view.search = 'PK'
  view.layout = 'list'
  view.sort = 'oldest'
  view.selectProject('星趣')
  assert.equal(view.search, 'PK')
  assert.deepEqual(result(view), [])
  view.category = '网页端'
  view.module = '品牌官网'
  view.resetSelection()
  assert.equal(view.scope, 'all')
  assert.equal(view.search + view.module + view.category, '')
  assert.equal(view.sort, 'oldest')
  assert.equal(view.layout, 'list')
  assert.deepEqual(result(view), result({ sort: 'oldest' }))
})

test('归档不删除收藏；恢复后可查回', () => {
  const favorites = ['live-pk-link']
  const archived = [...favorites]
  assert.deepEqual(result({ scope: 'favorites', favorites, archived }), [])
  assert.deepEqual(result({ scope: 'archive', favorites, archived }), favorites)
  assert.deepEqual(result({ scope: 'favorites', favorites }), favorites)
})

test('最近访问按最后打开时间排序，同一个原型只出现一次', () => {
  const library = useLibrary(createPinia())
  library.open('recent')
  library.visit('admin-overview')
  library.visit('activity-statistics')
  library.visit('admin-overview')
  assert.deepEqual(result(library).slice(0, 2), ['admin-overview', 'activity-statistics'])
  assert.equal(library.recent.filter(id => id === 'admin-overview').length, 1)
})

test('批量收藏只变更未收藏项，撤销不破坏原收藏', () => {
  const lib = useLibrary(createPinia())
  lib.toggle('favorites','live-pk-link')
  const change = lib.change('favorites', ['live-pk-link','activity-statistics','activity-statistics','无效'], true)
  assert.deepEqual(change.ids, ['activity-statistics'])
  assert.equal(lib.counts.favorites, 2)
  lib.change(change.key, change.ids, !change.enabled)
  assert.deepEqual(lib.favorites, ['live-pk-link'])
  assert.equal(lib.change('favorites', lib.favorites, true), undefined)
})

test('整理页项目筛选和分类计数一致，归档恢复不丢失访问、收藏或排序', () => {
  const lib = useLibrary(createPinia())
  lib.visit('live-pk-link')
  lib.change('favorites',['activity-statistics','live-pk-link'],true)
  lib.selectProject('云麓')
  lib.sort = 'oldest'
  assert.deepEqual(lib.counts, { all:3, recent:1, favorites:2, archive:0 })
  lib.open('favorites')
  const ids = result(lib)
  lib.change('archived', ids, true)
  assert.deepEqual(lib.counts, { all:1, recent:0, favorites:0, archive:2 })
  lib.open('archive')
  assert.deepEqual(result(lib), ids)
  lib.change('archived', ids, false)
  assert.deepEqual(lib.counts, { all:3, recent:1, favorites:2, archive:0 })
  assert.equal(lib.sort, 'oldest')
  lib.category='网页端'
  lib.module='运营后台'
  lib.selectProject('燃Live')
  lib.open('recent')
  assert.deepEqual(result(lib), ['live-pk-link'])
  assert.equal(lib.sort, 'visited')
  lib.resetFilters()
  assert.equal(lib.projectFilter, '')
  assert.equal(lib.scope, 'recent')
})

test('置顶仅影响默认排序，过滤优先，撤销恢复原来的顺序', () => {
  const lib = useLibrary(createPinia())
  const before = result(lib)
  const id = before.at(-1)
  lib.change('pinned', [id,'无效'], true)
  assert.deepEqual(result(lib), [id, ...before.slice(0, -1)])
  for (const sort of ['oldest', 'name']) assert.deepEqual(result({ ...lib, sort }), result({ sort }))
  assert.deepEqual(result({ ...lib, archived: [id] }), before.slice(0, -1))
  lib.change('pinned', [id], false)
  assert.deepEqual(result(lib), before)
})

test('本机主推、搜索去重和置顶可恢复，无效记录回退，不覆盖访客', t => {
  const values = new Map()
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null, setItem: (key,value) => values.set(key,value)
  } })
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior)
    else delete globalThis.localStorage
  })
  const lib = useLibrary(createPinia())
  lib.feature('admin-overview')
  lib.feature('不存在')
  lib.change('pinned', ['admin-overview'], true)
  for (const term of ['1','2','3','4','5','PK',' 4  ','pk','   ']) lib.remember(term)
  const restored = useLibrary(createPinia())
  assert.equal(restored.featured, 'admin-overview')
  assert.deepEqual(restored.pinned, ['admin-overview'])
  assert.deepEqual(restored.searches, ['pk','4','5','3','2'])
  values.set('prototype-hub:featured', '"不存在"')
  values.set('prototype-hub:searches', '[null,{}]')
  restored.refresh({ key:null })
  assert.equal(restored.featured, publishedFeature)
  assert.deepEqual(restored.searches, [])
})

test('搜索高亮使用原文，支持多关键词、大小写、中文及正则特殊字符', () => {
  assert.deepEqual(searchHits('Pk 直播间 [1]+', 'pk 直播 直播间 [1]+'), ['', 'Pk', ' ', '直播间', ' ', '[1]+', ''])
  assert.deepEqual(searchHits('转账.*', '.*'), ['转账','.*',''])
  assert.deepEqual(searchHits('原型', ' '), ['原型'])
})
