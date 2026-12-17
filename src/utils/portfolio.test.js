import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPinia } from 'pinia'
import { collectionPath, portfolioContext, workLocation, projects, projectPath, projectItems } from './portfolio.js'
import { selectPrototypes, useLibrary, usePortfolio, useVisitor } from '../stores/library.js'
import { mockPrototypes } from '../data/mockPrototypes.js'
import { sharePath } from './previewLocation.js'

test('作品集中的作品、文档、重置及示例保留展示入口，独立分享不带作品集导航', () => {
  const host = '127.0.0.1'
  const entry = portfolioContext({ shared: 'true', organize: '1' }, host)
  assert.equal(entry.organizing, false)
  for (const item of mockPrototypes) {
    for (const doc of [false, true]) {
      const target = workLocation(item._id, entry, doc)
      const work = portfolioContext(target.query, host)
      assert.equal(work.back, collectionPath)
      assert.equal(work.shared, true)
      assert.equal(portfolioContext(work.params, host).back, collectionPath)
      const direct = new URL(sharePath(item, target.query, doc), 'https://example.org')
      assert.equal(portfolioContext(Object.fromEntries(direct.searchParams), host).back, '')
    }
  }
})

test('整理入口仅本机可用，个人归档和收藏不改变作品集', () => {
  const context = portfolioContext({ organize: '1' }, 'localhost')
  assert.equal(context.organizing, true)
  assert.equal(portfolioContext(context.params, 'prototype.filingservice.cn').organizing, false)
  const pinia = createPinia()
  const personal = useLibrary(pinia)
  const portfolio = usePortfolio(pinia)
  personal.toggle('archived', mockPrototypes[0]._id)
  personal.open('favorites')
  personal.search = '查找'
  assert.equal(selectPrototypes(mockPrototypes, portfolio).length, mockPrototypes.length)
  assert.equal(portfolio.search, '')
  assert.equal(portfolio.scope, 'all')
})

test('项目内的演示、文档、重置和示例都返回原分享范围', () => {
  assert.deepEqual(new Set(projects.map(p => p.name)), new Set(mockPrototypes.flatMap(item => item.projects)))
  assert.equal(new Set(projects.map(p => p.id)).size, projects.length)
  for (const project of projects) {
    const path = projectPath(project)
    const query = Object.fromEntries(new URL(path, 'https://example.org').searchParams)
    const entry = portfolioContext({ ...query, organize: '1', search: '不分享', uid: '123' }, 'localhost')
    assert.ok(entry.shared && !entry.organizing)
    assert.equal(entry.project, project)
    const items = projectItems(mockPrototypes, entry.project)
    assert.deepEqual(items.map(item => item._id),
      mockPrototypes.filter(item => item.projects.includes(project.name)).map(item => item._id))
    for (const item of items) {
      assert.deepEqual(item.projects, [project.name])
      for (const doc of [false, true]) {
        const dest = workLocation(item._id, entry, doc)
        const preview = portfolioContext(dest.query, 'localhost')
        assert.equal(preview.back, path)
        assert.equal(portfolioContext(preview.params, 'localhost').back, path)
        assert.equal(dest.query.view, doc ? 'document' : undefined)
        assert.equal(dest.query.edition, item._id === 'live-pk-link' ? project.id : undefined)
        assert.deepEqual(preview.params, { shared: 'true', from: 'portfolio', project: project.id })
      }
    }
  }
})

test('失效、空值和重复项目参数不会降级到全部原型或整理页', () => {
  for (const project of ['other', '', null, '__proto__', ['yunlu', 'ranlive']]) {
    const ctx = portfolioContext({ project, organize: '1' }, 'localhost')
    assert.ok(ctx.shared && ctx.invalidProject && !ctx.organizing)
    assert.equal(ctx.back, '')
  }
})

test('访客与本人筛选状态隔离，跨项目原型仅按当前项目名检索', () => {
  const pinia = createPinia()
  const owner = usePortfolio(pinia)
  owner.selectProject('星趣')
  owner.search = 'PC'
  const visitor = useVisitor(pinia)
  const items = projectItems(mockPrototypes, projects.find(p => p.id === 'yunlu'))
  assert.equal(selectPrototypes(items, visitor).length, 3)
  visitor.search = '燃Live'
  assert.deepEqual(selectPrototypes(items, visitor), [])
  visitor.resetSelection()
  assert.equal(selectPrototypes(items, visitor).length, 3)
  assert.equal(owner.search, 'PC')
  assert.equal(owner.scope, '星趣')
})

test('按项目打开或分享直播间时传版本，不把私人筛选变成访客项目范围', () => {
  const item = mockPrototypes.find(item => item._id === 'live-pk-link')
  for (const query of [{}, { organize: '1' }, { shared: 'true' }]) {
    const entry = portfolioContext(query, '127.0.0.1')
    for (const project of projects.slice(0,2)) {
      for (const reading of [true, false]) {
        const { query:params } = workLocation(item._id, entry, reading, project.name)
        assert.equal(params.edition, project.id)
        assert.equal(params.project, undefined)
        assert.equal(params.organize, query.organize)
        const url = new URL(sharePath(item, params, reading), 'https://test.invalid')
        assert.equal(url.searchParams.get('edition'), project.id)
        assert.equal(url.searchParams.has('organize'), false)
      }
    }
    assert.equal(workLocation('admin-overview', entry, false, '云麓').query.edition, undefined)
    assert.equal(workLocation(item._id, entry, false, 'all').query.edition, undefined)
    assert.equal(workLocation(item._id, entry, false, '星趣').query.edition, undefined)
  }
})
