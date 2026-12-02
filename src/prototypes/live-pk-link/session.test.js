import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSession, DEVICES, VIEWER } from './session.js'
import { demoHistory, historySummary, layoutCounts, seatRows } from './presentation.js'

function rig() {
  let t = 100_000
  const model = createSession(() => t)
  const d = model.dispatch
  const send = kind => { d(0, 'open-pk'); d(0, 'send', kind) }
  const connect = kind => { send(kind); d(1, 'accept') }
  return { model, d, send, connect, elapse(n) { t += n; model.tick() } }
}

test('two hosts plus one audience; ordinary anchor invitation never starts PK', () => {
  const { model: m, d, send, elapse } = rig()
  assert.deepEqual(DEVICES, [0, 1, VIEWER])
  send('anchor')
  assert.equal(m.phase(), 'single')
  assert.equal(m.view(VIEWER).panel, '')
  d(1, 'accept')
  assert.equal(m.phase(), 'link')
  assert.equal(m.state.pk, null)
  for (const i of [0, 1]) assert.equal(m.view(i).panel, 'pk')
  elapse(7000)
  assert.equal(m.now() - m.state.link.since, 7000)
  d(0, 'start-pk')
  assert.equal(m.phase(), 'pk')
  assert.equal(m.state.pk.end - m.now(), 300_000)
  assert.equal(m.state.invite, null)
  assert.equal(m.view(1).panel, '')
})

test('refusal, cancellation, timeout and reciprocal tap do not create a second session', () => {
  const { model: m, d, send, elapse } = rig()
  send('pk'); d(1, 'reject')
  assert.equal(m.state.toast[0].message, '阿澈拒绝了你的邀请')
  send('pk'); d(0, 'cancel-invite')
  assert.equal(m.state.toast[1].message, '邀请已被取消')
  send('pk'); elapse(10_001); d(1, 'accept')
  assert.equal(m.phase(), 'single')
  send('pk')
  const first = m.state.invite
  d(0, 'send', 'pk'); d(1, 'send', 'pk')
  assert.equal(first, m.state.invite)
  assert.match(m.state.toast[1].message, /正在连线邀请中/)
  d(1, 'accept'); d(1, 'accept')
  assert.equal(m.state.seq, 1)
})

test('replay invitation respects the original battle, result and post-review boundary', () => {
  const { model: m, d, connect, elapse } = rig()
  connect('pk')
  const first = m.state.pk
  d(0, 'replay-send'); d(1, 'replay-cancel')
  assert.equal(m.state.pk, first)
  elapse(295_000); d(0, 'replay-send'); m.advance()
  assert.equal(m.phase(), 'review')
  assert.equal(m.state.result.result, '平局')
  assert.equal(m.view(1).panel, 'replay')
  d(1, 'replay-accept')
  assert.equal(m.state.seq, 2)
  d(0, 'replay-send'); m.advance()
  assert.equal(m.phase(), 'pk')
  assert.equal(m.state.replay, null)
  m.advance(); m.advance()
  assert.equal(m.phase(), 'link')
  assert.equal(m.state.replay, null)
  assert.equal(m.state.result.id, 2)
  d(0, 'unlink')
  assert.equal(m.phase(), 'single')
  assert.equal(m.state.room, 0)
  assert.deepEqual(m.state.on, [true, true])
})

test('random match needs two current accepts; cancel and expiry never start a round', () => {
  const { model: m, d, elapse } = rig()
  d(0, 'random-join'); d(0, 'send', 'pk'); assert.equal(m.state.invite, null)
  d(0, 'random-cancel'); assert.deepEqual(m.state.queueAt, {})
  d(0, 'random-join'); elapse(30_001); assert.equal(m.phase(), 'single')
  d(0, 'random-join'); d(1, 'random-join'); d(0, 'random-accept')
  assert.equal(m.phase(), 'single')
  d(1, 'random-cancel'); assert.equal(m.state.match, null)
  d(0, 'random-join'); d(1, 'random-join'); d(0, 'random-accept'); elapse(10_001)
  d(1, 'random-accept'); assert.equal(m.phase(), 'single')
  d(0, 'random-join'); d(1, 'random-join'); d(0, 'random-accept'); d(1, 'random-accept'); d(1, 'random-accept')
  assert.equal(m.state.pk.id, 1)
})

test('fan restriction blocks both application paths, but not a valid direct invitation', () => {
  const { model: m, d, connect } = rig()
  connect('pk'); const id = m.state.pk.id
  d(0, 'permissions'); d(0, 'permission', 'fansOnly'); d(VIEWER, 'follow-demo')
  d(VIEWER, 'apply'); assert.match(m.state.toast[VIEWER].message, /关注主播后/)
  assert.equal(m.state.request, null)
  d(0, 'permission', 'direct'); d(VIEWER, 'apply'); assert.equal(m.state.guest, null)
  d(0, 'invite-viewer'); d(VIEWER, 'guest-accept')
  assert.equal(m.state.guest.room, 0); assert.equal(m.state.pk.id, id)
})

test('group round and replay wait for every selected member and preserve history', () => {
  const { model: m, d, connect } = rig()
  connect('pk')
  d(0, 'add-host', 2); assert.equal(m.roster().length, 2)
  d(VIEWER, 'remote-reply', '2:yes'); assert.deepEqual(m.roster(), [0,1,2])
  assert.equal(m.phase(), 'link')
  d(0, 'prepare-multi', 'team'); d(1, 'switch-team')
  assert.equal(m.state.draft.teams[1], 1)
  d(1, 'start-multi'); const round = m.state.pk
  d(0, 'replay-send'); d(1, 'replay-accept')
  assert.equal(m.state.pk, round)
  d(VIEWER, 'remote-reply', '2:no'); assert.equal(m.state.pk, round)
  d(0, 'replay-send'); d(1, 'replay-accept'); d(VIEWER, 'remote-reply', '2:yes')
  assert.notEqual(m.state.pk.id, round.id)
  assert.deepEqual(m.state.pk.teams, round.teams)
  assert.equal(m.state.history.filter(x => x.id === round.id).length, 1)
  d(0, 'reshape-send', 'team'); assert.equal(m.state.reshape.targets[0], 2)
  d(VIEWER, 'remote-reply', '2:yes')
  assert.deepEqual(m.roster(), [0,2]); assert.equal(m.phase(), 'link')
  assert.deepEqual(m.state.on, [true,true])
})

test('non-competing exit cannot settle a multiplayer round', () => {
  const { model: m, d, connect } = rig()
  connect('anchor')
  for (const h of [2, 3]) { d(0, 'add-host', h); d(VIEWER, 'remote-reply', h + ':yes') }
  d(0, 'prepare-multi', 'multi'); d(0, 'select-member', 1); d(0, 'start-multi')
  const r = m.state.pk
  d(1, 'unlink'); assert.equal(m.state.pk, r)
  assert.deepEqual(m.roster(), [0, 2, 3]); assert.equal(m.state.history.length, 0)
})

test('temporary media loss preserves the round, with current room state on recovery', () => {
  const { model: m, d, connect, elapse } = rig()
  connect('pk')
  const round = m.state.pk
  d(VIEWER, 'away-demo', 0); elapse(9_000); d(VIEWER, 'away-demo', 0)
  assert.equal(m.state.pk, round)
  assert.equal(m.state.away[0], undefined)
  elapse(286_000); d(VIEWER, 'away-demo', 0); m.advance()
  assert.equal(m.phase(), 'review')
  assert.equal(m.state.result.id, round.id)
  m.advance()
  assert.equal(m.phase(), 'single')
  assert.equal(m.state.room, 0)
  assert.deepEqual(m.state.on, [true,true])
  assert.equal(m.state.history.length, 1)
})

test('spotlight scope, speaker state, room switching and disconnect stay independent', () => {
  const { model: m, d, connect } = rig()
  connect('anchor')
  d(1, 'toggle-local-focus')
  assert.equal(m.focus(0), null)
  assert.equal(m.focus(1), 1)
  d(1, 'toggle-local-focus')
  d(0, 'toggle-focus', 1)
  assert.deepEqual([m.focus(0), m.focus(1)], [1, 1])
  d(0, 'start-pk'); d(0, 'peer-sound'); d(0, 'close')
  assert.deepEqual(m.state.link.muted, [false, false])
  d(0, 'peer-sound'); d(0, 'peer-mute-confirm')
  assert.deepEqual(m.state.link.muted, [true, false])
  const end = m.state.pk.end
  d(VIEWER, 'visit', 1)
  assert.equal(m.state.pk.end, end)
  d(0, 'unlink')
  assert.equal(m.state.room, 1)
  assert.match(m.state.messages[0], /失败/)
  assert.match(m.state.messages[1], /胜利/)
})

test('guest permissions and video preview never reset a seat or the PK clock', () => {
  const { model: m, d, connect } = rig()
  d(0, 'open-link'); d(0, 'enable')
  d(VIEWER, 'apply'); assert.equal(m.state.request, 0)
  d(VIEWER, 'withdraw'); assert.equal(m.state.request, 0)
  d(VIEWER, 'withdraw-confirm'); assert.equal(m.state.request, null)
  d(0, 'permissions'); d(0, 'permission', 'fansOnly'); d(0, 'permission', 'inviteOnly')
  d(VIEWER, 'apply')
  assert.equal(m.state.request, null)
  assert.match(m.state.toast[VIEWER].message, /只能通过主播邀请/)
  d(0, 'invite-viewer'); d(VIEWER, 'guest-accept')
  const guest = m.state.guest
  assert.equal(guest.media, 'voice')
  connect('pk')
  assert.equal(m.state.guest, guest)
  const end = m.state.pk.end
  d(VIEWER, 'guest-video')
  assert.equal(guest.media, 'voice')
  d(VIEWER, 'guest-video-confirm'); assert.equal(guest.media, 'video')
  d(VIEWER, 'guest-voice'); assert.equal(guest.media, 'voice')
  d(0, 'guest-seat'); d(0, 'guest-down'); d(0, 'guest-disconnect')
  assert.equal(m.state.guest, null)
  assert.equal(m.state.room, 0)
  assert.equal(m.state.pk.end, end)
})

test('regular PK preserves room permissions, queue and invited guest without replacing the match', () => {
  const { model: m, d, connect } = rig()
  d(0, 'open-link'); d(0, 'enable')
  d(0, 'permissions'); d(0, 'permission', 'inviteOnly'); d(0, 'guest-mode-stop')
  connect('pk')
  const pk = m.state.pk
  const link = m.state.link
  d(0, 'open-link'); d(0, 'guest-settings'); d(0, 'permissions')
  assert.equal(m.view(0).panel, 'permissions')
  assert.equal(m.state.options[0].inviteOnly, true)
  assert.equal(m.state.options[1].inviteOnly, false)
  d(VIEWER, 'apply')
  assert.equal(m.state.guest, null)
  assert.equal(m.state.request, null)
  assert.equal(m.state.toast[VIEWER].message, '只能通过主播邀请连麦哦')
  d(0, 'guest-tab', 'invite'); d(0, 'invite-viewer')
  assert.equal(m.view(VIEWER).panel, 'guest-incoming')
  d(VIEWER, 'guest-accept')
  assert.equal(m.state.guest.room, 0)
  d(0, 'guest-seat'); d(0, 'guest-down'); d(0, 'guest-disconnect')
  assert.equal(m.state.guest, null)
  assert.equal(m.state.room, 0)
  assert.equal(m.state.pk, pk)
  assert.equal(m.state.link, link)

  d(0, 'permissions'); d(0, 'permission', 'inviteOnly')
  d(VIEWER, 'apply')
  assert.equal(m.state.request, 0)
  d(VIEWER, 'withdraw'); d(VIEWER, 'queue')
  assert.equal(m.state.request, 0)
  d(VIEWER, 'withdraw'); d(VIEWER, 'withdraw-confirm')
  assert.equal(m.state.request, null)
  assert.equal(m.view(VIEWER).panel, 'queue')
  d(VIEWER, 'apply'); d(0, 'accept-viewer')
  assert.equal(m.state.guest.room, 0)
  d(0, 'guest-down'); d(0, 'guest-disconnect')
  d(0, 'permissions'); d(0, 'permission', 'direct')
  d(VIEWER, 'apply')
  assert.equal(m.state.request, null)
  assert.equal(m.state.guest.room, 0)
  assert.equal(m.state.pk, pk)
})

test('guest placement follows the owning host in both views and never becomes a competing seat', () => {
  for (const owner of [0, 1]) {
    const { model: m, d, connect } = rig()
    if (owner === 1) d(VIEWER, 'visit', owner)
    d(owner, 'open-link'); d(owner, 'enable')
    d(owner, 'invite-viewer'); d(VIEWER, 'guest-accept')
    assert.equal(m.guestPlacement(owner), 'local')
    assert.equal(m.guestPlacement(1 - owner), null)
    connect('pk')
    const pk = m.state.pk
    assert.equal(m.guestPlacement(owner), 'left')
    assert.equal(m.guestPlacement(1 - owner), 'right')
    assert.equal(pk.members.includes(VIEWER), false)
    m.advance()
    assert.equal(m.phase(), 'review')
    assert.equal(m.guestPlacement(1 - owner), 'right')
    m.advance()
    assert.equal(m.guestPlacement(owner), 'local')
    assert.equal(m.guestPlacement(1 - owner), null)
  }
})

test('a pair match has two audience seats per room; an occupied seat is removed by id', () => {
  const { model: m, d, connect } = rig()
  connect('pk')
  const round = m.state.pk
  d(0, 'invite-viewer'); d(VIEWER, 'guest-accept')
  d(0, 'join-demo-guest', 10); d(0, 'join-demo-guest', 11)
  assert.deepEqual(m.guestSeats(0).map(g => g.id), [VIEWER, 10])
  assert.match(m.state.toast[0].message, /麦位已满/)
  d(1, 'join-demo-guest', 12); d(1, 'join-demo-guest', 13)
  assert.deepEqual(m.guestSeats(1).map(g => g.id), [12, 13])
  d(1, 'guest-seat', 10); assert.equal(m.view(1).panel, '')
  d(0, 'guest-seat', 10); d(0, 'guest-down'); d(0, 'guest-disconnect')
  assert.deepEqual(m.guestSeats(0).map(g => g.id), [VIEWER])
  assert.equal(m.guestSeats(1).length, 2)
  assert.equal(m.state.pk, round)
  assert.deepEqual(round.members, [0, 1])
})

test('an audience invite accepted after the last seat fills does not add a third guest', () => {
  const { model: m, d, connect } = rig()
  connect('pk')
  d(0, 'invite-viewer')
  d(0, 'join-demo-guest', 10); d(0, 'join-demo-guest', 11)
  d(VIEWER, 'guest-accept')
  assert.equal(m.state.guest, null)
  assert.equal(m.state.guestInvite, null)
  assert.equal(m.guestSeats(0).length, 2)
  assert.match(m.state.toast[VIEWER].message, /麦位已满/)
})

test('layout preview spans 3–9, keeps three phones and clears a removed spotlight only', () => {
  const { model: m, d, connect } = rig()
  connect('anchor')
  const since = m.state.link.since
  for (const n of layoutCounts) {
    d(VIEWER, 'layout-demo', n)
    assert.equal(m.roster().length, n)
    assert.equal(new Set(m.roster()).size, n)
    assert.equal(m.state.link.since, since)
    assert.deepEqual(DEVICES, [0, 1, VIEWER])
  }
  d(1, 'toggle-local-focus'); d(0, 'toggle-focus', 8)
  assert.deepEqual([m.focus(0), m.focus(1)], [8, 8])
  d(VIEWER, 'layout-demo', 4)
  assert.deepEqual([m.focus(0), m.focus(1)], [null, 1])
  assert.deepEqual(seatRows(5, 3), [3, 2])
  assert.deepEqual(seatRows(7, 3), [3, 3, 1])
  assert.deepEqual(seatRows(8, 2), [2, 2, 2, 2])
})

test('opening the team panel again does not reset someone else’s team switch', () => {
  const { model: m, d, connect } = rig()
  connect('anchor')
  d(VIEWER, 'layout-demo', 3)
  d(0, 'prepare-multi', 'team'); d(1, 'switch-team')
  assert.deepEqual(m.state.draft.teams, { 0: 0, 1: 1, 2: 0 })
  d(0, 'switch-team')
  assert.deepEqual(m.state.draft.teams, { 0: 1, 1: 1, 2: 0 })
  d(1, 'prepare-multi', 'team')
  assert.deepEqual(m.state.draft.teams, { 0: 1, 1: 1, 2: 0 })
})

test('history demo scores honor the current host’s perspective and are not live results', () => {
  const { model: m } = rig()
  assert.deepEqual(m.state.history, [])
  assert.equal(demoHistory.filter(entry => entry.members.includes(0)).length, 3)
  assert.equal(demoHistory.filter(entry => entry.members.includes(1)).length, 3)
  assert.equal(historySummary(demoHistory[0], 0).outcome, '胜利')
  assert.equal(historySummary(demoHistory[0], 1).outcome, '失败')
  assert.deepEqual(historySummary(demoHistory[1], 0), { others: [1, 2], own: 21550, opponent: 18300, outcome: '胜利' })
})
