import assert from 'node:assert/strict'
import test from 'node:test'
import { createSession, VIEWER } from './session.js'
import { applyWalkthroughAction, createWalkthroughClock, editionWalkthroughs, walkthroughSteps, walkthroughs } from './walkthrough.js'
import { walkthroughCue } from './walkthrough-pointer.js'

const checks = {
  anchor: [
    m => { assert.equal(m.state.invite.kind, 'anchor'); assert.equal(m.view(VIEWER).panel, ''); assert.equal(m.phase(), 'single') },
    m => { assert.equal(m.phase(), 'link'); assert.equal(m.roster().length, 2) },
    m => { assert.equal(m.phase(), 'link'); assert.equal(m.view(1).panel, 'pk-kickoff-incoming') },
    m => { assert.equal(m.phase(), 'pk'); assert.equal(m.state.pk.mode, 'pair') }
  ],
  guest: [
    m => { assert.equal(m.state.follows[0], false); assert.equal(m.state.request, null); assert.match(m.state.toast[VIEWER].message, /关注主播后/) },
    m => { assert.equal(m.view(VIEWER).panel, 'guest-incoming'); assert.equal(m.state.toast[VIEWER], undefined) },
    m => { assert.equal(m.state.guest.room, 0); assert.equal(m.state.pk.id, 1) },
    m => { assert.deepEqual(m.guestSeats(0).map(g => g.id), [VIEWER, 10]); assert.equal(m.state.pk.id, 1) },
    m => { assert.equal(m.state.guest, null); assert.deepEqual(m.guestSeats(0), []); assert.equal(m.state.room, 0); assert.equal(m.state.pk.id, 1) },
    m => { assert.equal(m.view(VIEWER).panel, 'guest-incoming'); assert.equal(m.guestInviteRemaining(), 10_000) },
    m => { assert.equal(m.state.guestInvite, null); assert.equal(m.state.guest, null); assert.equal(m.view(VIEWER).panel, ''); assert.equal(m.state.pk.id, 1); assert.match(m.state.toast[0].message, /已超时/) }
  ],
  'guest-controls': [
    m => assert.equal(m.view(0).panel, 'guest-seat'),
    m => assert.equal(m.view(0).panel, 'guest-profile'),
    m => assert.equal(m.state.guest.hostMuted, true),
    m => assert.equal(m.state.guest.hostMuted, false),
    m => { assert.equal(m.view(0).panel, 'guest-down'); assert.ok(m.state.guest) },
    m => { assert.equal(m.state.guest, null); assert.equal(m.state.room, 0); assert.equal(m.view(VIEWER).panel, 'guest-result') }
  ],
  fixed: [
    m => { assert.equal(m.view(0).panel, 'guest-layout'); assert.equal(m.view(0).layoutDraft, 'fixed'); assert.equal(m.state.options[0].layout, 'float') },
    m => { assert.equal(m.state.options[0].layout, 'fixed'); assert.equal(m.state.guest, null); assert.equal(m.view(0).panel, '') },
    m => { assert.equal(m.state.guest.room, 0); assert.equal(m.guestPlacement(0), 'local'); assert.equal(m.guestPlacement(1), null) }
  ],
  group: [
    m => { assert.equal(m.roster().length, 3); assert.equal(m.view(0).panel, 'pk'); assert.equal(m.state.draft, null) },
    m => { assert.equal(m.roster().length, 3); assert.equal(m.state.draft.mode, 'team'); assert.equal(m.view(1).panel, 'multi-setup') },
    m => { assert.deepEqual(m.state.draft.teams, { 0: 1, 1: 1, 2: 0 }); assert.match(m.state.toast[1].message, /至少各有1位/) },
    m => { assert.equal(m.state.pk.mode, 'team'); assert.deepEqual(m.state.pk.teams, { 0: 1, 1: 1, 2: 0 }) }
  ],
  layouts: [
    m => { assert.equal(m.roster().length, 4); assert.equal(m.focus(0), null) },
    m => { assert.equal(m.focus(0), null); assert.equal(m.focus(1), 1) },
    m => { assert.deepEqual([m.focus(0), m.focus(1)], [2, 2]) },
    m => { assert.deepEqual([m.focus(0), m.focus(1)], [1, 1]) },
    m => { assert.deepEqual([m.focus(0), m.focus(1)], [null, 1]) },
    m => { assert.deepEqual([m.focus(0), m.focus(1)], [null, null]) }
  ],
  history: [
    m => { assert.equal(m.view(0).panel, 'pk-history'); assert.deepEqual(m.state.history, []) },
    m => { assert.equal(m.view(0).panel, 'pk-history'); assert.equal(m.view(0).target, 'demo-2'); assert.equal(m.view(1).target, null) },
    m => { assert.equal(m.view(0).target, 'demo-multi'); assert.deepEqual(m.state.history, []) }
  ],
  random: [
    m => { assert.equal(m.view(0).panel, 'random-confirm'); assert.equal(m.view(1).panel, 'random-confirm'); assert.equal(m.phase(), 'single') },
    m => { assert.deepEqual(m.state.match.accepted, [0]); assert.equal(m.state.pk, null) },
    m => { assert.equal(m.view(0).panel, 'random-wait'); assert.equal(m.view(1).panel, ''); assert.equal(m.state.queueAt[0] - m.now(), 18000) },
    m => { assert.equal(m.state.queueAt[0] - m.now(), 15000); assert.equal(m.state.link, null) },
    m => { assert.deepEqual(m.state.match.accepted, []); assert.equal(m.state.match.expires - m.now(), 10000) },
    m => { assert.equal(m.phase(), 'pk'); assert.equal(m.state.pk.id, 1) }
  ],
  review: [
    m => { assert.equal(m.phase(), 'review'); assert.equal(Math.ceil((m.state.review.end - m.now()) / 1000), 60); assert.equal(m.state.result.id, 1); assert.equal(m.state.replay, null); assert.deepEqual(m.roster(), [0, 1]) },
    m => { assert.equal(m.phase(), 'link'); assert.equal(m.state.pk, null); assert.equal(m.state.seq, 1); assert.equal(m.state.history.length, 1); assert.deepEqual(m.roster(), [0, 1]); assert.equal(m.state.room, 0); assert.equal(m.view(VIEWER).panel, '') },
    m => { assert.equal(m.phase(), 'link'); assert.equal(m.state.result.id, 1); assert.equal(m.view(VIEWER).panel, 'last') }
  ],
  replay: [
    m => { assert.equal(m.state.pk.end - m.now(), 8_000) },
    m => { assert.equal(m.state.replay.from, 0); assert.equal(m.state.pk.id, 1) },
    m => { assert.equal(m.state.review.end - m.now(), 59_999); assert.equal(m.view(1).panel, 'replay'); assert.equal(m.state.history[0].result, '平局') },
    m => { assert.equal(m.state.pk.id, 2); assert.equal(m.state.history.length, 1) },
    m => { assert.equal(m.phase(), 'review'); assert.equal(m.state.replay.from, 1); assert.equal(m.view(0).panel, 'replay'); assert.equal(m.state.result.id, 2) },
    m => { assert.equal(m.state.pk.id, 3); assert.equal(m.state.history.length, 2); assert.equal(m.state.review, null) },
    m => { assert.equal(m.phase(), 'link'); assert.equal(m.view(VIEWER).panel, 'last'); assert.equal(m.state.result.id, 3) }
  ],
  recovery: [
    m => { assert.equal(m.state.pk.id, 1); assert.ok(0 in m.state.away) },
    m => { assert.equal(m.state.pk.id, 1); assert.equal(m.state.pk.end - m.now(), 292_000); assert.equal(0 in m.state.away, false) },
    m => { assert.equal(m.phase(), 'single'); assert.equal(m.state.room, 0); assert.deepEqual(m.state.on, [true, true]) }
  ]
}

function restore(m, c, scene, index, count = 4) {
  c.reset(); m.reset()
  const run = action => applyWalkthroughAction(m, ms => { c.elapse(ms); m.tick() }, action)
  for (const action of scene.seed ?? []) run(action)
  if (scene.id === 'layouts') m.dispatch(VIEWER, 'layout-demo', count)
  for (const beat of walkthroughSteps(scene, count).slice(0, index + 1)) for (const action of beat.actions) run(action)
}

test('all walkthrough stops are deterministic, including backwards and cross-scene navigation', () => {
  const c = createWalkthroughClock(), m = createSession(c.now)
  for (const scene of walkthroughs) {
    assert.equal(scene.steps.length, checks[scene.id].length)
    const indexes = scene.steps.map((_, i) => i)
    for (const i of [...indexes, ...indexes.slice().reverse()]) {
      restore(m, c, scene, i)
      checks[scene.id][i](m)
    }
  }
})

test('three-host guide changes the shared main host, never local focus', () => {
  const c = createWalkthroughClock(), m = createSession(c.now)
  const scene = walkthroughs.find(s => s.id === 'layouts')
  assert.equal(walkthroughSteps(scene, 3).length, 6)
  const expected = [[null, null], [2, 2], [1, 1], [null, null]]
  for (const i of [0, 1, 2, 3, 2, 1, 0]) {
    restore(m, c, scene, i, 3)
    assert.deepEqual(m.roster(), [0, 1, 2])
    assert.deepEqual([m.focus(0), m.focus(1)], expected[i])
    m.dispatch(1, 'toggle-local-focus')
    assert.deepEqual(m.state.link.local, [null, null])
  }
  restore(m, c, scene, 4, 3)
  assert.equal(m.watch(VIEWER), 2)
  assert.equal(m.state.previousRoom, 0)
  assert.deepEqual(m.roster(), [0, 1, 2])
  restore(m, c, scene, 5, 3)
  assert.equal(m.watch(VIEWER), 0)
  assert.deepEqual(m.roster(), [0, 1, 2])
})

test('Yunlu and Ran Live walkthroughs expose only their edition’s actions', () => {
  const c = createWalkthroughClock()
  const y = createSession(c.now, 'yunlu')
  const yunlu = editionWalkthroughs('yunlu')
  const guest = yunlu.find(s => s.id === 'yunlu-guest')
  restore(y, c, guest, 1); assert.match(y.state.toast[0].message, /已超时/); assert.equal(y.state.guestInvite, null)
  restore(y, c, guest, 4); assert.equal(y.state.guest.media, 'voice')
  restore(y, c, guest, 5); assert.equal(y.state.guest, null); assert.equal(y.canApply(0), false)
  const controls = yunlu.find(s => s.id === 'guest-controls')
  restore(y, c, controls, 2); assert.equal(y.state.guest.hostMuted, true)
  restore(y, c, controls, 5); assert.equal(y.state.guest, null); assert.equal(y.view(VIEWER).panel, '')
  const multi = yunlu.find(s => s.id === 'yunlu-multi')
  restore(y, c, multi, 1); assert.deepEqual(y.state.kickoff.accepted, [1])
  restore(y, c, multi, 2); assert.equal(y.state.pk.mode, 'multi')
  restore(y, c, multi, 3); assert.equal(y.phase(), 'link'); assert.equal(y.state.result.reason, '主动退出')
  const fuel = editionWalkthroughs('ranlive')
  assert.deepEqual(fuel.map(s => s.id), ['anchor', 'random', 'review', 'replay'])
  const f = createSession(c.now, 'ranlive')
  restore(f, c, fuel[0], 3); assert.equal(f.state.pk.mode, 'pair')
  restore(f, c, fuel[1], 2); assert.equal(f.state.queueAt[0] - f.now(), 18000)
  restore(f, c, fuel[1], fuel[1].steps.length - 1); assert.equal(f.state.pk.mode, 'pair')
  restore(f, c, fuel[3], 3); assert.equal(f.state.pk.id, 2)
})

test('talking in guide mode does not change deadlines; free mode resumes from the same time', () => {
  let wall = 1000
  const c = createWalkthroughClock(() => wall)
  c.elapse(500)
  wall += 10000
  assert.equal(c.now(), 500)
  c.resume(); wall += 250
  assert.equal(c.now(), 750)
  c.pause(); wall += 5000
  assert.equal(c.now(), 750)
  c.reset()
  assert.equal(c.now(), 0)
})

test('simulated operations expose named controls rather than pointing at empty space', () => {
  assert.equal(walkthroughCue(['advance'], {}), '推进倒计时')
  assert.equal(walkthroughCue(['advance', '走完赛后60秒'], {}), '走完赛后60秒')
  assert.equal(walkthroughCue(['batch', [], '切换九人布局'], {}), '切换九人布局')
  assert.equal(walkthroughCue([VIEWER, 'away-demo', 0], { away: {} }), '模拟主播 A 暂离')
  assert.equal(walkthroughCue([VIEWER, 'away-demo', 0], { away: { 0: 30_000 } }), '恢复主播 A')
  assert.equal(walkthroughCue([0, 'open-pk'], {}), '')
})
