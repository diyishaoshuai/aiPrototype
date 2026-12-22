import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createWorkbenchDemo } from './workbench-scenes.js'

const run = (demo, ...actions) => { for (const id of actions) demo.dispatch(id); return demo.getSnapshot() }

test('the next connected host takes over spotlight without affecting another workbench session', () => {
  const current = createWorkbenchDemo('focus', 'yunlu')
  const other = createWorkbenchDemo('focus', 'yunlu')
  assert.equal(current.getSnapshot().tiles.find(x => x.owner).label, '主播 A')
  let state = run(current, 'exit-a')
  assert.equal(state.tiles.find(x => x.owner).label, '主播 B')
  assert.equal(state.layout, 'three')
  state = run(current, 'focus-c')
  assert.equal(state.tiles.find(x => x.large).label, '主播 C')
  assert.equal(state.tiles.find(x => x.owner).label, '主播 B')
  assert.equal(other.getSnapshot().tiles.length, 4)
  current.reset()
  assert.equal(current.getSnapshot().tiles.length, 4)
  assert.equal(createWorkbenchDemo('focus', 'ranlive').getSnapshot().available, false)
})

test('linked PK waits for the opponent and rejects on timeout', () => {
  const demo = createWorkbenchDemo('kickoff', 'standard')
  let state = run(demo, 'request')
  assert.equal(state.phase, '普通连线')
  assert.match(state.status, /10 秒/)
  state = run(demo, 'timeout')
  assert.equal(state.phase, '普通连线')
  assert.match(state.status, /按拒绝处理/)
  assert.equal(run(demo, 'request', 'accept').phase, 'PK 中')
})

test('guest preview follows per-edition eligibility and preserves an active PK', () => {
  const std = createWorkbenchDemo('audience', 'standard')
  const state = run(std, 'apply', 'approve', 'other-guest', 'other-guest')
  assert.equal(state.phase, 'PK 中')
  assert.match(state.status, /麦位已满/)
  assert.deepEqual(state.tiles.map(tile => tile.guests.length), [2, 0])
  const yunlu = createWorkbenchDemo('audience', 'yunlu')
  assert.equal(run(yunlu, 'invite', 'accept').tiles[0].guests.length, 1)
  assert.match(run(yunlu, 'link-host').status, /仍留在直播间/)
  assert.deepEqual(yunlu.getSnapshot().tiles.map(tile => tile.guests.length), [0, 0])
  assert.equal(createWorkbenchDemo('audience', 'ranlive').getSnapshot().available, false)
})

test('观众邀请原型对照显示实时剩余时间和超时结果', () => {
  let wall = 700_000
  const demo = createWorkbenchDemo('audience', 'yunlu', () => wall)
  assert.equal(run(demo, 'invite').countdown, 10)
  wall += 2000
  assert.equal(demo.getSnapshot().countdown, 8)
  wall += 8000
  const expired = demo.getSnapshot()
  assert.equal(expired.countdown, null)
  assert.match(expired.status, /超时/)
  assert.deepEqual(expired.actions.map(x => x.id), ['apply', 'invite'])
  assert.equal(run(demo, 'invite', 'timeout').countdown, null)
})

test('赛后对照可以拒绝后重发、直接开局或到期回普通连线', () => {
  for (const version of ['standard', 'yunlu', 'ranlive']) {
    const demo = createWorkbenchDemo('review', version)
    assert.match(run(demo, 'settle', 'replay-send').status, /等待 B/)
    assert.match(run(demo, 'replay-reject').status, /已拒绝/)
    assert.equal(run(demo, 'replay-send', 'replay-accept').phaseId, 'pk')
    demo.reset()
    assert.equal(run(demo, 'settle', 'replay-send', 'review-end', 'replay-accept').phaseId, 'link')
  }
})

test('last result appears after review and remains until the next PK starts', () => {
  const demo = createWorkbenchDemo('review', 'ranlive')
  let state = run(demo, 'settle')
  assert.equal(state.phase, '赛后 60 秒')
  assert.equal(state.actions.some(x => x.id === 'last'), false)
  state = run(demo, 'review-end', 'last')
  assert.equal(state.phase, '普通连线')
  assert.equal(state.result, '平局')
  assert.match(run(demo, 'next-request').status, /仍可看/)
  state = run(demo, 'next-accept')
  assert.equal(state.phase, 'PK 中')
  assert.match(state.status, /入口已隐藏/)
})

test('文档示例：拒绝后使用原剩余时间，重新匹配不继承接受状态', () => {
  let now = 0
  const demo = createWorkbenchDemo('random', 'yunlu', () => now)
  run(demo, 'match', 'accept-0')
  now += 4000
  const resumed = run(demo, 'decline')
  assert.match(resumed.status, /A 按原计时继续匹配/)
  assert.equal(resumed.countdown, 26)
  now += 3000
  assert.equal(demo.getSnapshot().countdown, 23)
  assert.match(run(demo, 'rejoin').status, /0 \/ 2/)
  assert.equal(run(demo, 'accept-1', 'decline-a').countdown, 30)
  assert.equal(run(demo, 'cancel').countdown, null)
})

test('anchor invite and random match retain separate consent rules', () => {
  const link = createWorkbenchDemo('invite', 'standard')
  assert.equal(run(link, 'send', 'accept').phase, '普通连线')
  const random = createWorkbenchDemo('random', 'standard')
  assert.match(run(random, 'match', 'accept-0').status, /1 \/ 2/)
  assert.equal(run(random, 'accept-1').phase, 'PK 中')
})
