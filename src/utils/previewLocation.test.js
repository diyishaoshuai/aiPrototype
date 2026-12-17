import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockPrototypes } from '../data/mockPrototypes.js'
import { reviewChapter } from '../data/previewGuides.js'
import { readFileSync } from 'node:fs'
import { findPage, frameSource, previewSize, previewState, sharePath } from './previewLocation.js'

const catalog = Object.fromEntries(mockPrototypes.map(item => [item._id, item]))
const origin = 'http://127.0.0.1:4194'
const share = (id, input) => new URL(sharePath(catalog[id], input), origin)

test('分享链接只使用本项目内的已登记入口', () => {
  for (const item of mockPrototypes) {
    const url = new URL(frameSource(item, { page: 'https://invalid.invalid', src: '/bad' }), origin)
    assert.equal(url.origin, origin)
    assert.equal(url.pathname, item.filePath)
    assert.equal(share(item._id, {}).searchParams.get('shared'), 'true')
  }
})

test('分享直播间的版本、人数和演示步骤，可在读完章节后回到同一场景', () => {
  const live = catalog['live-pk-link']
  const state = { edition:'yunlu', scene:'layouts', step:2, seats:6 }
  const url = new URL(sharePath(live, state, true, 'anchor-link'), origin)
  assert.equal(url.searchParams.get('view'), 'document')
  assert.equal(url.searchParams.get('chapter'), 'anchor-link')
  const src = frameSource(live, Object.fromEntries(url.searchParams))
  assert.equal(src, live.filePath + '?edition=yunlu&scene=layouts&step=2&seats=6')
  assert.equal(share(live._id, state).searchParams.has('chapter'), false)
  assert.deepEqual(previewState(live, { edition:'other', step:-1, scene:'//external' }), {})
})

test('概览能分享单日和渠道，切换到近七天后不再保留上次的单日', () => {
  const item = catalog['admin-overview']
  const state = { range:'date', date:'2026-12-08', channel:'0' }
  assert.deepEqual(previewState(item, state), state)
  assert.deepEqual(previewState(item, { ...state, range:'7' }), { range:'7', channel:'0' })
  assert.deepEqual(previewState(item, { ...state, date:'2026-02-30' }), { range:'date', channel:'0' })
})

test('活动统计只分享公开选项，不包含查询条件、账号和其他私有内容', () => {
  const item = catalog['activity-statistics']
  const state = { table:'user', game:'星核远征', mode:'按礼物统计' }
  const extra = { uid:'123', sender:'456', aid:'789', guild:'99', start:'2026-12-01', token:'ignored' }
  assert.deepEqual(previewState(item, { ...state, ...extra }), state)
  assert.deepEqual(previewState(item, { ...state, table:'anchor' }), { table:'anchor', game:'星核远征' })
  assert.equal(new URL(frameSource(item, state), origin).searchParams.get('hub'), '1')
})

test('反馈页只分享演示视角，不复制输入和附件', () => {
  const url = share('feedback-prototype', { screen:'admin', text:'draft', images:['demo.jpg'] })
  assert.equal(url.search, '?shared=true&screen=admin')
})

test('短视频页通过已登记页面 ID 定位，不分享页面搜索词', () => {
  const item = catalog['short-video-app']
  const page = findPage(item, origin + item.filePath + '#/social?name=demo')
  assert.equal(page.id, 'social')
  assert.equal(frameSource(item, { page:page.id }), item.filePath + '#/social')
  assert.equal(findPage(item, origin + item.filePath + '#/not-listed'), undefined)
})

test('兼容旧链接时跳至实际存在的直播间小节，邀请与发起 PK 分开定位', () => {
  const file = new URL('../prototypes/live-pk-link/requirements.generated.json', import.meta.url)
  const anchors = new Set(JSON.parse(readFileSync(file, 'utf8')).headings.map(h => h.id))
  const locate = (scene, step) => reviewChapter('live-pk-link', { scene, step })
  assert.equal(locate('anchor', '2'), 'fr-01')
  assert.equal(locate('anchor', '3'), 'fr-05')
  for (const [scene, id] of Object.entries({
    unknown:'version-scope', anchor:'fr-01', layouts:'fr-03', guest:'fr-04', 'guest-controls':'fr-04',
    fixed:'fr-04', 'yunlu-guest':'fr-04', 'yunlu-multi':'fr-05', group:'fr-05', random:'fr-06',
    history:'fr-07', review:'fr-07', replay:'fr-07', recovery:'fr-09'
  })) {
    assert.equal(locate(scene), id)
    assert.ok(anchors.has(id), id)
  }
})

test('后台原型按当前页面选择规则，没有文档的原型没有关联章节', () => {
  assert.equal(reviewChapter('activity-statistics', {table:'anchor'}), 'anchors')
  assert.equal(reviewChapter('activity-statistics', {table:'user', mode:'按礼物统计'}), 'gifts')
  assert.equal(reviewChapter('admin-overview', {range:'1', channel:'0'}), 'channels')
  assert.equal(reviewChapter('admin-overview', {range:'7'}), 'dates')
  assert.equal(reviewChapter(undefined, {}), undefined)
})

test('桌面自动适配不裁切，指定缩放不修改原型内部尺寸', () => {
  for (const kind of ['phone','client','web','canvas']) {
    for (const [w,h] of [[880,564],[1334,674],[1920,1080]]) {
      const fit = previewSize(kind,w,h,0)
      assert.ok(fit.width <= w && fit.height <= h && fit.scale <= 1)
      const enlarged = previewSize(kind,w,h,1.5)
      assert.equal(enlarged.w,fit.w)
      assert.equal(enlarged.h,fit.h)
      assert.equal(enlarged.scale,1.5)
    }
  }
})

test('桌面预览按可用区域容纳完整内容，不改动官网及手机页的纵向浏览', () => {
  for (const item of mockPrototypes) {
    if (!['activity-statistics','admin-overview','xingqu-client'].includes(item._id)) {
      assert.equal(item.previewFit, undefined)
      continue
    }
    for (const [w,h] of [[1888,978],[1888,828],[1504,698],[1334,612]]) {
      const measured = item._id === 'activity-statistics' ? 1120 : 0
      const frame = previewSize(item.category === '客户端' ? 'client' : 'web',w,h,0,item.previewFit,measured)
      assert.ok(frame.width <= w && frame.height <= h)
      assert.ok(frame.h >= Math.max(measured,item.previewFit.height))
      assert.ok(frame.w >= item.previewFit.width)
    }
  }
})
