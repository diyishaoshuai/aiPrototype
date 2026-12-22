import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSession, DEVICES, VIEWER } from './session.js'
import { demoHistory, historySummary, layoutCounts, seatRows } from './presentation.js'

function rig(edition = 'standard') {
  let t = 100_000
  const model = createSession(() => t, edition)
  const d = model.dispatch
  const send = kind => { d(0, 'open-pk'); d(0, 'send', kind) }
  const connect = kind => { send(kind); d(1, 'accept') }
  return { model, d, send, connect, elapse(n) { t += n; model.tick() } }
}

test('标准版与云麓版在上麦后能查看双方资料卡并独立切换两种静音', () => {
  for (const edition of ['standard', 'yunlu']) {
    const { model: m, d } = rig(edition)
    d(0, 'invite-viewer'); d(VIEWER, 'guest-accept')
    const seat = m.state.guest
    assert.ok(seat)
    d(1, 'guest-seat', VIEWER); d(1, 'guest-host-mute')
    assert.equal(m.view(1).panel, '')
    assert.equal(seat.hostMuted, false)
    d(0, 'guest-seat', VIEWER); d(0, 'guest-profile')
    assert.equal(m.view(0).panel, 'guest-profile')
    assert.equal(m.view(0).target, VIEWER)
    d(VIEWER, 'guest-tools'); d(VIEWER, 'guest-profile')
    assert.equal(m.view(VIEWER).panel, 'guest-profile')
    assert.equal(m.view(VIEWER).target, 0)
    d(VIEWER, 'guest-tools'); d(VIEWER, 'guest-mute')
    d(0, 'guest-seat'); d(0, 'guest-host-mute')
    assert.equal(seat.hostMuted, true)
    assert.equal(seat.muted, true)
    d(VIEWER, 'guest-mute')
    assert.equal(seat.muted, false)
    assert.equal(seat.hostMuted, true)
    d(VIEWER, 'guest-mute'); d(0, 'guest-host-mute')
    assert.equal(seat.hostMuted, false)
    assert.equal(seat.muted, true)
    assert.equal(m.state.guest, seat)
    d(0, 'guest-down')
    assert.equal(m.view(0).panel, 'guest-down')
    d(0, 'guest-seat')
    assert.equal(m.state.guest, seat)
    d(0, 'guest-down'); d(0, 'guest-disconnect')
    assert.equal(m.state.guest, null)
    assert.equal(m.state.room, 0)
    assert.equal(m.view(VIEWER).panel, edition === 'standard' ? 'guest-result' : '')
  }
})

test('标准版 PK 只操作指定的本房麦位，资料卡、静音和下麦不改 PK', () => {
  const { model: m, d, connect } = rig()
  connect('pk')
  d(0, 'invite-viewer'); d(VIEWER, 'guest-accept'); d(0, 'join-demo-guest', 10)
  const pk = m.state.pk
  d(0, 'guest-seat', 10); d(0, 'guest-profile')
  assert.equal(m.view(0).target, 10)
  d(0, 'guest-seat'); d(0, 'guest-host-mute')
  assert.equal(m.guest(10).hostMuted, true)
  assert.equal(m.guest(VIEWER).hostMuted, false)
  assert.equal(m.state.toast[VIEWER], undefined)
  d(0, 'guest-down'); d(0, 'guest-disconnect')
  assert.equal(m.guest(10), undefined)
  assert.equal(m.state.guest.room, 0)
  assert.equal(m.state.pk, pk)
})

test('观众拒绝上麦邀请时只通知邀请主播，单播和 PK 状态保持不变', () => {
  for (const [edition, inPK, room] of [['standard', false, 0], ['yunlu', false, 0], ['standard', true, 1]]) {
    const { model: m, d, connect } = rig(edition)
    if (room !== 0) d(VIEWER, 'visit', room)
    if (inPK) connect('pk')
    const pk = m.state.pk
    const link = m.state.link
    d(room, 'invite-viewer')
    assert.equal(m.view(VIEWER).panel, 'guest-incoming')
    assert.equal(m.state.guestInvite.expires - m.now(), 10_000)
    d(VIEWER, 'guest-reject')
    d(VIEWER, 'guest-accept')
    assert.equal(m.state.guestInvite, null)
    assert.equal(m.view(VIEWER).panel, '')
    assert.equal(m.state.guest, null)
    assert.equal(m.state.room, room)
    assert.equal(m.state.pk, pk)
    assert.equal(m.state.link, link)
    assert.deepEqual(Object.keys(m.state.toast), [String(room)])
    assert.equal(m.state.toast[room].message, '小橙未接受连线邀请')
    d(room, 'invite-viewer'); d(VIEWER, 'guest-accept')
    assert.equal(m.state.guest.room, room)
  }
})

test('观众连麦邀请到期失效，迟到的接受和拒绝不改变状态', () => {
  const { model: m, d, elapse } = rig('yunlu')
  d(0, 'invite-viewer')
  elapse(10_000)
  d(VIEWER, 'guest-accept'); d(VIEWER, 'guest-reject')
  assert.equal(m.state.guestInvite, null)
  assert.equal(m.view(VIEWER).panel, '')
  assert.equal(m.state.guest, null)
  assert.equal(m.state.room, 0)
  assert.deepEqual(Object.keys(m.state.toast), ['0'])
  assert.equal(m.state.toast[0].message, '连麦邀请已超时，对方未响应')
})

test('观众邀请在演示时钟暂停时仍倒计时，超时只取消本次邀请', () => {
  let wall = 900_000
  const model = createSession(() => 100_000, 'standard', () => wall)
  const d = model.dispatch
  d(0, 'send', 'pk'); d(1, 'accept'); d(0, 'invite-viewer')
  const pk = model.state.pk
  assert.equal(model.guestInviteRemaining(), 10_000)
  wall += 9999
  model.tick()
  assert.equal(model.guestInviteRemaining(), 1)
  assert.equal(model.view(VIEWER).panel, 'guest-incoming')
  wall += 1
  d(VIEWER, 'guest-accept')
  assert.equal(model.state.pk, pk)
  assert.equal(model.now(), 100_000)
  assert.equal(model.state.guest, null)
  assert.equal(model.state.guestInvite, null)
  assert.equal(model.state.room, 0)
  assert.equal(model.state.toast[0].message, '连麦邀请已超时，对方未响应')
  wall += 3200
  model.tick()
  assert.equal(model.state.toast[0], undefined)
})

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
  assert.equal(m.phase(), 'link')
  d(1, 'kickoff-accept')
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

test('拒绝只让已接受方带原截止时间续排；再匹配必须重新确认', () => {
  for (const edition of ['standard', 'yunlu', 'ranlive']) {
    for (const keep of [0, 1]) {
      const { model: m, d, elapse } = rig(edition)
      const leave = 1 - keep
      d(0, 'random-join'); elapse(8000); d(1, 'random-join')
      const old = m.state.match.id
      d(keep, 'random-accept', old); elapse(4000); d(leave, 'random-cancel', old)
      const remaining = keep === 0 ? 18000 : 26000
      assert.deepEqual(m.state.queueAt, { [keep]: m.now() + remaining })
      assert.equal(m.view(leave).panel, '')
      assert.equal(m.view(keep).panel, 'random-wait')
      assert.equal(m.state.link, null)
      assert.deepEqual(Object.keys(m.state.toast), [String(keep)])
      assert.equal(m.state.toast[keep].message, '对方已拒绝，继续匹配中')
      d(keep, 'close'); elapse(3000)
      assert.equal(m.view(keep).panel, 'random-wait')
      assert.equal(m.state.queueAt[keep] - m.now(), remaining - 3000)
      d(leave, 'random-join')
      d(leave, 'random-cancel', old); d(keep, 'random-accept', old)
      assert.deepEqual(m.state.match.accepted, [])
      d(leave, 'random-accept'); assert.equal(m.state.pk, null)
      d(keep, 'random-accept'); d(keep, 'random-accept')
      assert.equal(m.state.pk.id, 1)
      assert.deepEqual(m.state.queueAt, {})
      assert.equal(m.state.match, null)
    }
  }
})

test('多次拒绝不延长匹配，原时限不打断正在进行的确认', () => {
  for (const accept of [true, false]) {
    const { model: m, d, elapse } = rig()
    d(0, 'random-join')
    const deadline = m.state.queueAt[0]
    for (let n = 0; n < 2; n++) {
      d(1, 'random-join'); d(0, 'random-accept'); elapse(5000); d(1, 'random-cancel')
      assert.equal(m.state.queueAt[0], deadline)
    }
    elapse(19000); d(1, 'random-join'); d(0, 'random-accept'); elapse(1000)
    assert.equal(m.state.match.expires - m.now(), 9000)
    d(1, accept ? 'random-accept' : 'random-cancel')
    assert.equal(m.phase(), accept ? 'pk' : 'single')
    assert.deepEqual(m.state.queueAt, {})
    if (!accept) assert.equal(m.state.toast[0].message, '暂未匹配到对手，请重试')
  }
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

test('三版赛后均可新发：拒绝不重置，再邀立即开局，原结果不变', () => {
  for (const edition of ['standard', 'yunlu', 'ranlive']) {
    const { model: m, d, connect, elapse } = rig(edition)
    d(0, 'set-length', 2); connect('pk')
    const link = m.state.link
    elapse(120_000 + 48_000)
    const end = m.state.review.end
    const result = m.state.result
    d(VIEWER, 'replay-send')
    assert.equal(m.state.replay, null)
    d(1, 'replay-send'); d(0, 'replay-send')
    assert.equal(m.state.replay.from, 1)
    assert.equal(m.state.replay.expires, end)
    assert.equal(m.view(0).panel, 'replay')
    elapse(3_000); d(0, 'replay-cancel')
    assert.equal(m.state.review.end - m.now(), 9_000)
    assert.equal(m.state.replay, null)
    d(0, 'replay-send'); elapse(8_999); d(1, 'replay-accept'); d(1, 'replay-accept')
    assert.equal(m.phase(), 'pk')
    assert.equal(m.state.pk.id, 2)
    assert.equal(m.state.pk.end - m.now(), 120_000)
    assert.equal(m.state.link, link)
    assert.equal(m.state.review, null)
    assert.equal(m.state.replay, null)
    assert.deepEqual(m.state.history, [result])
    assert.equal(result.reason, '自然结算')
  }
})

test('赛后到期未同意，归零时接受无效，普通连线不能沿用旧局邀请', () => {
  const { model: m, d, connect, elapse } = rig()
  connect('pk'); elapse(359_000); d(0, 'replay-send')
  assert.equal(m.state.replay.expires - m.now(), 1000)
  elapse(1000); d(1, 'replay-accept'); d(0, 'replay-send')
  assert.equal(m.phase(), 'link')
  assert.equal(m.view(1).panel, '')
  assert.equal(m.state.replay, null)
  assert.match(m.state.toast[0].message, /过期/)
  assert.equal(m.state.seq, 1)
  assert.equal(m.state.history.length, 1)
})

test('多人和组队赛后仅邀请原参赛者，全员同意才按原阵容重开', () => {
  for (const [edition, mode] of [['standard', 'team'], ['standard', 'multi'], ['yunlu', 'multi']]) {
    const { model: m, d, connect } = rig(edition)
    connect('anchor')
    const selective = edition === 'standard' && mode === 'multi'
    d(VIEWER, 'layout-demo', selective ? 4 : 3)
    d(0, 'prepare-multi', mode)
    if (edition === 'yunlu') {
      d(1, 'kickoff-accept'); d(VIEWER, 'remote-reply', '2:yes')
    } else {
      if (selective) d(0, 'select-member', 1)
      d(0, 'start-multi'); d(0, 'start-multi-confirm')
    }
    const first = m.state.pk
    m.advance()
    if (selective) {
      d(1, 'replay-send')
      assert.equal(m.state.replay, null)
      assert.equal(m.replayRound(1), null)
    }
    d(0, 'replay-send')
    assert.deepEqual(m.state.replay.targets, selective ? [2, 3] : [1, 2])
    d(VIEWER, 'remote-reply', '2:yes')
    assert.equal(m.phase(), 'review')
    if (selective) d(VIEWER, 'remote-reply', '3:yes')
    else d(1, 'replay-accept')
    assert.equal(m.state.pk.id, 2)
    assert.equal(m.state.pk.mode, mode)
    assert.deepEqual(m.state.pk.members, first.members)
    assert.deepEqual(m.state.pk.teams, first.teams)
    assert.equal(m.state.history.length, 1)
  }
})

test('group round and replay wait for every selected member and preserve history', () => {
  const { model: m, d, connect } = rig()
  connect('pk')
  d(0, 'add-host', 2); assert.equal(m.roster().length, 2)
  d(VIEWER, 'remote-reply', '2:yes'); assert.deepEqual(m.roster(), [0,1,2])
  assert.equal(m.phase(), 'link')
  d(0, 'prepare-multi', 'team'); d(1, 'switch-team')
  assert.equal(m.state.draft.teams[1], 1)
  d(1, 'start-multi'); d(1, 'start-multi-confirm'); const round = m.state.pk
  d(0, 'replay-send'); d(1, 'replay-accept')
  assert.equal(m.state.pk, round)
  d(VIEWER, 'remote-reply', '2:no'); assert.equal(m.state.pk, round)
  d(0, 'replay-send'); d(1, 'replay-accept'); d(VIEWER, 'remote-reply', '2:yes')
  assert.notEqual(m.state.pk.id, round.id)
  assert.deepEqual(m.state.pk.teams, round.teams)
  assert.equal(m.state.history.filter(x => x.id === round.id).length, 1)
})

test('组队 PK 主播单独退出，同队主播不被带走且直播不关闭', () => {
  const { model: m, d, connect } = rig()
  connect('anchor')
  d(0, 'add-host', 2); d(VIEWER, 'remote-reply', '2:yes')
  d(0, 'prepare-multi', 'team'); d(0, 'start-multi'); d(0, 'start-multi-confirm')
  const round = m.state.pk
  assert.equal(round.teams[2], round.teams[0])
  d(0, 'open-exit'); d(0, 'unlink')
  assert.equal(m.phase(), 'link')
  assert.deepEqual(m.roster(), [1, 2])
  assert.equal(m.state.result.reason, '主动退出')
  assert.equal(m.state.result.loser, round.teams[0])
  assert.equal(m.state.history.filter(x => x.id === round.id).length, 1)
  assert.deepEqual(m.state.on, [true, true])
})

test('non-competing exit cannot settle a multiplayer round', () => {
  const { model: m, d, connect } = rig()
  connect('anchor')
  for (const h of [2, 3]) { d(0, 'add-host', h); d(VIEWER, 'remote-reply', h + ':yes') }
  d(0, 'prepare-multi', 'multi'); d(0, 'select-member', 1); d(0, 'start-multi'); d(0, 'start-multi-confirm')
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
  d(0, 'start-pk'); d(1, 'kickoff-accept'); d(0, 'peer-sound'); d(0, 'close')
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

test('the first invited anchor inherits all-room spotlight when the original caller leaves', () => {
  for (const edition of ['standard', 'yunlu']) {
    const { model: m, d } = rig(edition)
    // Host 1 initiates; takeover is by join order, not by ID or the large tile.
    d(1, 'open-pk'); d(1, 'send', 'anchor'); d(0, 'accept')
    for (const anchor of [4, 2, 3]) {
      d(1, 'add-host', anchor)
      d(VIEWER, 'remote-reply', anchor + ':yes')
    }
    assert.deepEqual(m.roster(), [1, 0, 4, 2, 3])
    assert.equal(m.isCaller(1), true)
    d(0, 'toggle-focus', 4)
    assert.equal(m.state.link.focus, null)
    d(1, 'toggle-focus', 2)
    d(1, 'remove-host', 3); d(1, 'remove-confirm')
    assert.equal(m.isCaller(1), true)
    d(1, 'unlink')
    assert.deepEqual(m.roster(), [0, 4, 2])
    assert.equal(m.isCaller(0), true)
    assert.equal(m.isCaller(1), false)
    d(1, 'toggle-focus', 4)
    assert.equal(m.focus(0), 2)
    d(0, 'toggle-focus', 2)
    assert.equal(m.focus(0), null)
    d(0, 'toggle-focus', 4)
    assert.equal(m.focus(0), 4)
  }
})

test('guest permissions and video preview never reset a seat or the PK clock', () => {
  const { model: m, d, connect } = rig()
  d(0, 'open-link')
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
  d(0, 'open-link')
  d(0, 'permissions'); d(0, 'permission', 'inviteOnly')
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
    d(owner, 'open-link')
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

test('the audience can visit and return from a third anchor room without opening a new session', () => {
  const { model: m, d, connect } = rig()
  assert.equal(m.watchable(2), false)
  connect('anchor')
  d(0, 'find-more'); d(0, 'add-host', 2); d(VIEWER, 'remote-reply', '2:yes')
  const link = m.state.link
  assert.deepEqual(m.watchRooms(), [0, 1, 2])
  assert.equal(m.live(2), false)
  d(VIEWER, 'peer-card', 2)
  assert.equal(m.view(VIEWER).target, 2)
  d(VIEWER, 'visit', 2)
  assert.equal(m.watch(VIEWER), 2)
  assert.equal(m.state.link, link)
  d(VIEWER, 'peer-card', 1)
  assert.equal(m.view(VIEWER).target, 1)
  d(VIEWER, 'return-room')
  assert.equal(m.watch(VIEWER), 0)
  d(VIEWER, 'return-room')
  d(0, 'remove-host', 2); d(0, 'remove-confirm')
  assert.equal(m.watch(VIEWER), 2)
  assert.equal(m.watchable(2), true)
  assert.equal(m.inLink(2), false)
})

test('adding a third anchor does not end PK or remove guests before affected rooms confirm', () => {
  const { model: m, d, connect, elapse } = rig()
  connect('pk')
  const round = m.state.pk
  d(0, 'invite-viewer'); d(VIEWER, 'guest-accept')
  d(1, 'join-demo-guest', 12)
  const ask = () => {
    d(0, 'find-more'); d(0, 'add-host', 2); d(VIEWER, 'remote-reply', '2:yes')
    for (const h of [0, 1]) assert.equal(m.view(h).panel, 'confirm-add-with-guests')
    assert.equal(m.state.pk, round)
    assert.equal(m.watchable(2), false)
  }
  ask()
  d(0, 'add-guest-confirm')
  assert.equal(m.state.pk, round)
  d(1, 'add-guest-abort')
  assert.equal(m.state.pk, round)
  assert.equal(m.guestSeats(0).length, 1)
  assert.equal(m.guestSeats(1).length, 1)
  ask()
  elapse(10000)
  assert.equal(m.state.addInvite, null)
  assert.equal(m.state.pk, round)
  ask()
  d(0, 'add-guest-confirm'); d(1, 'add-guest-confirm')
  assert.deepEqual(m.roster(), [0, 1, 2])
  assert.equal(m.phase(), 'link')
  assert.equal(m.state.history.filter(r => r.id === round.id).length, 1)
  assert.equal(m.state.guest, null)
  assert.equal(m.guestSeats(1).length, 0)
  assert.equal(m.watch(VIEWER), 0)
  assert.equal(m.view(VIEWER).panel, 'guest-result')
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
  assert.equal(demoHistory.filter(entry => entry.members.includes(0)).length, 4)
  assert.equal(demoHistory.filter(entry => entry.members.includes(1)).length, 4)
  assert.equal(historySummary(demoHistory[0], 0).outcome, '胜利')
  assert.equal(historySummary(demoHistory[0], 1).outcome, '失败')
  const team = historySummary(demoHistory[1], 0)
  assert.deepEqual(team.sides, [
    { id: 1, score: 21550, members: [{ id: 0, score: 21550 }] },
    { id: 0, score: 18300, members: [{ id: 1, score: 11300 }, { id: 2, score: 7000 }] }
  ])
  assert.equal(team.outcome, '胜利')
  assert.equal(historySummary(demoHistory[1], 1).outcome, '失败')
  assert.deepEqual(historySummary(demoHistory[1], 1).sides, [...team.sides].reverse())
  const multi = historySummary(demoHistory[2], 0)
  assert.deepEqual(multi.self, { id: 0, rank: 2, score: 15800 })
  assert.equal(multi.outcome, '失败')
  assert.deepEqual(multi.standings.map(row => row.rank), [1, 2, 3, 3])
})

test('history preserves settled quit outcomes and does not turn scores into a result', () => {
  const team = { ...demoHistory[1], sample: false, loser: 1, result: '提前结束', teamScores: { 0: 0, 1: 0 } }
  assert.equal(historySummary(team, 0).outcome, '失败')
  assert.equal(historySummary(team, 1).outcome, '胜利')
  const multi = { ...demoHistory[2], sample: false, outcomes: undefined, loser: 1, result: '提前结束', reason: '主动退出' }
  assert.equal(historySummary(multi, 1).outcome, '失败')
  assert.equal(historySummary(multi, 0).outcome, '提前结束')
  assert(historySummary(multi, 0).standings.every(row => row.rank === null))
})

test('anchor invitations are not cancellable and report rejection, timeout and acceptance', () => {
  const { model: m, d, send, elapse } = rig()
  send('anchor'); d(0, 'cancel-invite')
  assert.ok(m.state.invite)
  d(1, 'reject')
  assert.equal(m.state.invite, null)
  assert.match(m.state.toast[0].message, /拒绝了你的邀请/)
  send('anchor'); elapse(10_001)
  assert.match(m.state.toast[0].message, /连线邀请已超时/)
  send('anchor'); d(1, 'accept')
  assert.match(m.state.toast[0].message, /已接受连线邀请/)
  assert.equal(m.phase(), 'link')
})

test('linked pair PK does not start on the sender alone, a rejection, or a stale acceptance', () => {
  for (const edition of ['standard', 'yunlu', 'ranlive']) {
    const { model: m, d, connect, elapse } = rig(edition)
    connect('anchor')
    d(0, 'start-pk'); d(0, 'kickoff-accept'); d(0, 'kickoff-cancel')
    assert.equal(m.view(1).panel, 'pk-kickoff-incoming')
    assert.equal(m.state.pk, null)
    d(1, 'kickoff-reject')
    const rejection = m.state.toast[0].message
    assert.match(rejection, /阿澈拒绝了PK邀请/)
    assert.equal(m.state.kickoff, null)
    assert.equal(m.phase(), 'link')
    d(0, 'start-pk'); elapse(9_999)
    assert.ok(m.state.kickoff)
    elapse(1); d(1, 'kickoff-accept')
    assert.equal(m.state.kickoff, null)
    assert.equal(m.state.toast[0].message, rejection)
    assert.equal(m.phase(), 'link')
    d(0, 'start-pk'); d(1, 'kickoff-accept')
    assert.equal(m.state.pk.mode, 'pair')
    assert.match(m.state.toast[0].message, /已接受PK邀请/)
  }
})

test('Yunlu audience mic is floating, voice only and limited to solo rooms', () => {
  const { model: m, d, connect } = rig('yunlu')
  d(0, 'open-link'); d(0, 'guest-settings'); d(0, 'guest-layout')
  assert.equal(m.canSetGuestLayout(0), false)
  assert.equal(m.view(0).panel, 'guest-settings')
  assert.equal(m.state.options[0].layout, 'float')
  d(0, 'permissions'); d(0, 'permission', 'fansOnly'); d(0, 'permission', 'inviteOnly')
  assert.equal(m.state.options[0].fansOnly, false)
  assert.equal(m.state.options[0].inviteOnly, false)
  d(0, 'permission', 'direct'); d(VIEWER, 'apply'); d(VIEWER, 'guest-video')
  assert.equal(m.state.guest.media, 'voice')
  assert.notEqual(m.view(VIEWER).panel, 'guest-preview')
  connect('anchor'); assert.equal(m.state.guest, null); assert.equal(m.canApply(0), false)
  assert.equal(m.view(VIEWER).panel, '')
  d(0, 'start-pk'); d(1, 'kickoff-accept')
  d(0, 'open-link'); d(VIEWER, 'apply'); d(0, 'join-demo-guest', 10)
  assert.equal(m.state.request, null); assert.equal(m.guestSeats(0).length, 0)
  assert.equal(m.canApply(0), false)
  m.advance(); m.advance(); d(0, 'pk-history')
  assert.notEqual(m.view(0).panel, 'pk-history')
  d(0, 'last'); assert.equal(m.view(0).panel, 'last')
})

test('Yunlu removes the guest result, not the confirmation or the room', () => {
  const endMic = [
    ['viewer disconnects', d => {
      d(VIEWER, 'guest-tools'); d(VIEWER, 'guest-down')
      return VIEWER
    }],
    ['host disconnects the viewer', d => {
      d(0, 'guest-seat', VIEWER); d(0, 'guest-down')
      return 0
    }]
  ]
  for (const edition of ['yunlu', 'standard']) for (const [caseName, end] of endMic) {
    const { model: m, d, elapse } = rig(edition)
    d(0, 'open-link')
    d(0, 'invite-viewer'); d(VIEWER, 'guest-accept')
    assert.equal(m.state.guest?.room, 0, caseName)
    elapse(3500)
    const confirmer = end(d)
    assert.equal(m.view(confirmer).panel, 'guest-down', caseName)
    assert.equal(m.state.guest?.room, 0, caseName)
    d(confirmer, 'guest-disconnect')
    assert.equal(m.state.guest, null, caseName)
    assert.equal(m.watch(VIEWER), 0, caseName)
    assert.equal(m.view(VIEWER).panel, edition === 'yunlu' ? '' : 'guest-result', caseName)
    assert.equal(m.view(VIEWER).target, edition === 'yunlu' ? null : 3, caseName)
    if (edition === 'yunlu') {
      d(VIEWER, 'apply')
      assert.equal(m.state.request, 0, caseName)
    }
  }
})

test('eligible rooms receive applications before host interaction, and direct mode skips new applications', () => {
  for (const edition of ['standard', 'yunlu']) {
    const { model: m, d } = rig(edition)
    assert.equal(m.view(0).panel, '')
    d(VIEWER, 'apply')
    assert.equal(m.state.request, 0)
    assert.equal(m.state.guest, null)
    d(0, 'open-link')
    assert.equal(m.view(0).panel, 'requests')
    d(0, 'reject-viewer')
    assert.equal(m.state.request, null)
    d(VIEWER, 'apply')
    d(0, 'guest-settings'); d(0, 'permissions'); d(0, 'permission', 'direct')
    assert.equal(m.state.request, 0)
    assert.equal(m.state.guest, null)
    d(VIEWER, 'withdraw'); d(VIEWER, 'withdraw-confirm')
    d(VIEWER, 'apply')
    assert.equal(m.state.request, null)
    assert.equal(m.state.guest.room, 0)
  }
})

test('Yunlu free-for-all invites all current anchors, handles refusal, and settles on remote exit', () => {
  const { model: m, d, connect, elapse } = rig('yunlu')
  connect('anchor'); d(VIEWER, 'layout-demo', 4)
  d(0, 'prepare-multi', 'team'); assert.equal(m.state.draft, null)
  d(0, 'prepare-multi', 'multi')
  assert.equal(m.state.draft, null)
  assert.deepEqual(m.state.kickoff.targets, [1, 2, 3])
  d(1, 'kickoff-accept'); d(VIEWER, 'remote-reply', '2:yes')
  assert.equal(m.state.pk, null)
  d(VIEWER, 'remote-reply', '3:no'); assert.equal(m.state.kickoff, null)
  assert.equal(m.phase(), 'link')
  d(0, 'prepare-multi', 'multi'); d(1, 'kickoff-accept'); d(VIEWER, 'remote-reply', '2:yes')
  elapse(10_000); d(VIEWER, 'remote-reply', '3:yes')
  assert.equal(m.state.pk, null)
  assert.match(m.state.toast[0].message, /小满拒绝了PK邀请/)
  d(0, 'prepare-multi', 'multi')
  d(1, 'kickoff-accept'); d(VIEWER, 'remote-reply', '2:yes'); d(VIEWER, 'remote-reply', '3:yes')
  assert.deepEqual(m.state.pk.members, [0, 1, 2, 3])
  d(VIEWER, 'remote-exit', 2)
  assert.equal(m.phase(), 'link')
  assert.deepEqual(m.roster(), [0, 1, 3])
  assert.equal(m.state.result.reason, '主动退出')
  d(VIEWER, 'remote-exit', 2); assert.equal(m.state.history.length, 1)
})

test('Ran Live blocks audience and multiplayer but supports random pair PK and replay', () => {
  const { model: m, d, connect, elapse } = rig('ranlive')
  d(0, 'open-link'); d(VIEWER, 'apply')
  assert.equal(m.view(0).panel, ''); assert.equal(m.state.request, null)
  connect('anchor')
  d(0, 'find-more'); d(0, 'add-host', 2); d(VIEWER, 'layout-demo', 9); d(0, 'toggle-focus', 1)
  assert.deepEqual(m.roster(), [0, 1])
  assert.equal(m.state.addInvite, null); assert.equal(m.focus(0), null)
  d(0, 'unlink')
  d(0, 'random-join'); d(1, 'random-join'); d(1, 'random-accept'); d(0, 'random-accept')
  assert.equal(m.state.pk.mode, 'pair')
  const first = m.state.pk
  d(1, 'replay-send'); assert.equal(m.state.replay.to, 0)
  d(0, 'replay-cancel'); assert.equal(m.state.pk, first)
  d(0, 'replay-send'); elapse(60_000); assert.equal(m.state.replay, null)
  d(1, 'replay-accept'); assert.equal(m.state.pk, first)
  d(0, 'replay-send'); d(1, 'replay-accept'); d(1, 'replay-accept')
  assert.equal(m.state.pk.id, 2)
  assert.equal(m.state.pk.end - m.now(), first.duration)
  assert.deepEqual(m.roster(), [0, 1])
  assert.equal(m.state.history.length, 1)
})
