import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createPinia } from 'pinia'
import { mockPrototypes as catalog } from '../data/mockPrototypes.js'
import { selectPrototypes, useLibrary } from './library.js'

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
