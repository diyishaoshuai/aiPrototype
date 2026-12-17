import { test } from 'node:test'
import assert from 'node:assert/strict'
import { portfolioContext } from './portfolio.js'
import { rememberBrowse, recallBrowse, neighbors } from './browseMemory.js'

const scope = query => portfolioContext(query, 'localhost')
const rows = ['admin-overview','activity-statistics','live-pk-link'].map(_id => ({ _id }))
const search = { search: '后台', category: '网页端', sort: 'name', layout: 'list', scope: '云麓' }

test('首页记忆按范围隔离，切换沿用列表顺序，不循环', () => {
  const owner = scope({})
  rememberBrowse(owner, { ...search, favorites:['123'],token:'private' }, rows, 411)
  assert.deepEqual(recallBrowse(owner).state, { ...search, scroll:411, module:'' })
  assert.deepEqual(neighbors(owner,'activity-statistics'), { previous:'admin-overview', next:'live-pk-link', scope:'云麓' })
  assert.equal(neighbors(owner,'admin-overview').previous, undefined)
  assert.equal(neighbors(owner,'live-pk-link').next, undefined)
  assert.equal(recallBrowse(scope({shared:'true'})), undefined)
  assert.equal(recallBrowse(scope({organize:'1'})), undefined)
})

test('不通过切换越出分享范围；访客记忆不混用其他项目', () => {
  assert.deepEqual(neighbors(scope({shared:'true'}),'admin-overview'), {})
  assert.deepEqual(neighbors(scope({project:'unknown'}),'live-pk-link'), {})
  const project = scope({project:'ranlive'})
  rememberBrowse(project, search, rows, -1)
  const { state, ids } = recallBrowse(project)
  assert.equal(state.scroll, 0)
  assert.equal(state.scope, 'all')
  assert.ok(!ids.includes('activity-statistics'))
  assert.ok(!ids.includes('admin-overview'))
  assert.ok(ids.includes('live-pk-link'))
  assert.equal(recallBrowse(scope({project:'yunlu'})), undefined)
})

test('单条及空结果不向其他原型扩展；无存储权限仍可返回', () => {
  const organized = scope({organize:'1'})
  rememberBrowse(organized, { ...search, scope:'favorites', projectFilter:'燃Live' }, rows.slice(2), 35)
  assert.deepEqual(neighbors(organized,'live-pk-link'), { previous:undefined, next:undefined, scope:'燃Live' })
  assert.equal(recallBrowse(organized).state.scope, 'favorites')
})
