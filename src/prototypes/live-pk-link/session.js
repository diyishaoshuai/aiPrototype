// A single simulated session drives both hosts and the audience. Panels never own a PK or a seat.
export const HOSTS = [0, 1]
export const VIEWER = 9
export const DEVICES = [...HOSTS, VIEWER]
export const PK_GUEST_LIMIT = 2
export const demoGuestIds = [[10, 11], [12, 13]]
export const people = {
  0: { name: '小岚', uid: '920100', tone: '#78546f' },
  1: { name: '阿澈', uid: '920101', tone: '#3d6584' },
  9: { name: '小橙', uid: '920102', tone: '#9a6252' },
  10: { name: '海盐', tone: '#547b88' }, 11: { name: '桃子', tone: '#83576f' },
  12: { name: '小鹿', tone: '#80634e' }, 13: { name: '晚风', tone: '#685b90' }
}
const extraNames = ['橙子', '小满', '一诺', '阿梨', '米粒', '晴川', '北辰']
export const EXTRAS = extraNames.map((person, n) => {
  const id = n + 2
  people[id] = { name: person, uid: String(920110 + id), tone: ['#805166', '#566d85', '#796a49'][n % 3] }
  return id
})
const INVITATION = 10_000
const PK = 300_000
const REVIEW = 60_000
const peer = i => 1 - i
const name = i => people[i].name
const options = () => ({ layout: null, approval: true, fansOnly: false, inviteOnly: false })
const phone = () => ({ panel: '', pkTab: 'pk', guestTab: 'requests', layoutDraft: 'fixed', query: '', searchDone: false, target: null })

export function createSession(getTime = Date.now) {
  const fresh = () => ({
    on: [true, true], room: 0, previousRoom: null,
    screens: Object.fromEntries(DEVICES.map(i => [i, phone()])),
    options: [options(), options()], toast: {}, messages: {},
    invite: null, replay: null, link: null, pk: null, review: null, result: null, seq: 0,
    request: null, guestInvite: null, guest: null, demoGuests: {}, guestOrder: 0, offset: 0,
    follows: [true, true], queueAt: {}, match: null, draft: null,
    addInvite: null, reshape: null, history: [], duration: [PK, PK],
    away: {}, viewerEnded: false
  })
  let s = fresh()
  const now = () => getTime() + s.offset
  const view = i => s.screens[i]
  const open = (i, panel = '', target = null) => Object.assign(view(i), { panel, target })
  const live = i => HOSTS.includes(i) && s.on[i]
  const phase = () => s.pk ? 'pk' : s.review ? 'review' : s.link ? 'link' : 'single'
  const watch = i => i === VIEWER ? s.room : i
  const feedback = (i, message) => { s.toast[i] = { message, expires: now() + 3200 } }
  const say = (i, message) => { s.messages[i] = message }
  const pending = () => [s.invite?.expires, s.guestInvite?.expires, s.pk?.end, s.review?.end,
    s.replay?.expires, s.match?.expires, s.addInvite?.expires, s.reshape?.expires, ...Object.values(s.queueAt), ...Object.values(s.away)].filter(Number.isFinite)
  const roster = () => s.link?.members ?? []
  const inLink = i => roster().includes(i)
  const normalPK = () => s.pk?.mode === 'pair'
  const pairPicture = () => normalPK() || (!!s.review && s.result?.mode === 'pair')
  const guest = id => id === VIEWER ? s.guest : s.demoGuests[id]
  const guestSeats = room => [s.guest, ...Object.values(s.demoGuests)]
    .filter(g => g?.room === room).sort((a, b) => a.order - b.order)
  const guestFull = room => normalPK() && guestSeats(room).length >= PK_GUEST_LIMIT
  const guestPlacement = room => {
    const guest = s.guest
    if (!guest || !live(room)) return null
    const pair = inLink(room) && pairPicture()
    if (pair) return inLink(guest.room) ? (guest.room === room ? 'left' : 'right') : null
    return guest.room === room ? 'local' : null
  }
  const focus = r => inLink(r) && phase() === 'link' ? s.link.focus ?? (roster().length === 3 ? null : s.link.local[r]) : null
  const hasGuestFlow = i => live(i) && (inLink(i) ? normalPK() : s.options[i].layout)
  const canApply = i => live(i) && (!inLink(i) || normalPK())
  const isCaller = i => s.link?.owner === i
  const dismissable = i => !['incoming', 'replay', 'guest-incoming', 'random-confirm', 'reshape-incoming'].includes(view(i).panel)

  function dismissInvite(reason) {
    const inv = s.invite
    s.invite = null
    if (!inv) return
    if (view(inv.to).panel === 'incoming') open(inv.to)
    if (reason === 'cancel') feedback(inv.to, '邀请已被取消')
    if (reason === 'reject' || reason === 'timeout') feedback(inv.from, name(inv.to) + '拒绝了你的邀请')
  }
  function dismissReplay() {
    if (s.replay) for (const i of HOSTS) if (view(i).panel === 'replay') open(i)
    s.replay = null
  }
  function clearMatch(message = '') {
    const involved = s.match ? HOSTS : HOSTS.filter(i => i in s.queueAt)
    s.match = null; s.queueAt = {}
    for (const i of involved) {
      if (view(i).panel.startsWith('random-')) open(i)
      if (message) feedback(i, message)
    }
  }
  function endReshape(message = '') {
    if (message && s.reshape) feedback(s.reshape.from, message)
    s.reshape = null
    for (const i of HOSTS) if (view(i).panel === 'reshape-incoming') open(i)
  }
  function dismissGuestInvite() {
    s.guestInvite = null
    if (view(VIEWER).panel === 'guest-incoming') open(VIEWER)
  }
  function createLink(owner, members = [owner, peer(owner)]) {
    s.link = { owner, members, since: now(), focus: null, local: [null, null], muted: [false, false], extraMuted: [{}, {}] }
  }
  function saveResult(reason, ender = null) {
    if (!s.pk) return
    const p = s.pk
    const loser = ender == null ? null : p.mode === 'team' ? p.teams[ender] : ender
    const item = { id: p.id, own: 0, opponent: 0, result: loser === null ? '平局' : '提前结束',
      mode: p.mode, members: [...p.members], teams: { ...p.teams }, reason, loser }
    s.result = item
    s.history.push(item)
  }
  function startPK(mode = 'pair', members = [...roster()], teams = {}, duration = PK) {
    s.pk = { id: ++s.seq, mode, members, teams, duration, end: now() + duration }
    s.review = null
    s.draft = null; s.addInvite = null
    s.link.focus = null
    s.link.local = [null, null]
    dismissReplay()
    endReshape()
    clearMatch()
    for (const i of HOSTS) { delete s.messages[i]; open(i) }
    // The guest mic, guest panels and room do not belong to the PK lifecycle.
  }
  function unpair(i) {
    const wasActive = s.pk?.members.includes(i)
    delete s.away[i]
    if (wasActive) saveResult('主动退出', i)
    dismissReplay()
    endReshape()
    s.draft = null; s.addInvite = null
    const members = roster().filter(h => h !== i)
    if (pairPicture()) s.demoGuests = {}
    if (members.length >= 2 && members.some(h => HOSTS.includes(h))) {
      const p = s.pk, l = s.link
      l.members = members
      if (l.owner === i) l.owner = members[0]
      if (l.focus === i) l.focus = null
      if (p?.members.includes(i)) {
        s.pk = null; s.review = null; l.since = now()
        for (const h of HOSTS) if (members.includes(h)) say(h, p.mode === 'team' && p.teams[h] !== p.teams[i] ? '由于对方主动结束PK，我方本场PK被判定为胜利' : '本场PK提前结束')
      }
      for (const host of HOSTS) open(host)
      if (i === s.guest?.room && !s.options[i].layout) dropGuest()
      return
    }
    s.link = null; s.pk = null; s.review = null; s.result = null
    for (const host of HOSTS) { delete s.messages[host]; open(host) }
    if (['opponent', 'last'].includes(view(VIEWER).panel)) open(VIEWER)
    if (wasActive && HOSTS.includes(i)) {
      say(i, '由于我方主动结束PK，本场PK被判定为失败')
      say(peer(i), '由于对方主动结束PK，我方本场PK被判定为胜利')
    }
    if (s.guest && !s.options[s.guest.room].layout) dropGuest()
    if (s.guestInvite && !s.options[s.guestInvite.room].layout) dismissGuestInvite()
    if (s.request !== null && !s.options[s.request].layout) {
      s.request = null
      if (['queue', 'withdraw-confirm'].includes(view(VIEWER).panel)) open(VIEWER)
    }
  }
  function joinGuest(room) {
    if (guestFull(room)) {
      if (s.request === room) s.request = null
      dismissGuestInvite()
      if (view(room).panel === 'requests') feedback(room, '观众麦位已满')
      open(VIEWER); feedback(VIEWER, '观众麦位已满')
      return
    }
    s.guest = { id: VIEWER, room, since: now(), order: ++s.guestOrder, media: 'voice', muted: false }
    s.request = null
    dismissGuestInvite()
    const panel = view(room).panel
    if (panel === 'requests') open(room)
    open(VIEWER)
  }
  function dropGuest(showResult = true) {
    if (!s.guest) return
    const seconds = Math.max(0, Math.floor((now() - s.guest.since) / 1000))
    s.guest = null
    open(VIEWER, showResult ? 'guest-result' : '', seconds)
  }
  function changeRoom(room) {
    const old = s.room
    if (old === room) { open(VIEWER); return }
    if (s.guest) dropGuest(false)
    s.request = null
    dismissGuestInvite()
    s.room = room
    s.viewerEnded = false
    s.previousRoom = live(old) && room !== null ? old : null
    delete s.toast[VIEWER]
    open(VIEWER)
  }
  function stop(i) {
    if (s.invite?.to === i || (s.invite?.from === i && s.invite.kind !== 'pk')) dismissInvite()
    if (s.match || i in s.queueAt) clearMatch('对方已不可参与')
    if (inLink(i)) unpair(i)
    if (s.room === i) { changeRoom(null); s.viewerEnded = true }
    s.on[i] = false
    s.options[i] = options()
    open(i)
  }
  function tick() {
    let changed = false
    const t = now()
    if (s.invite && s.invite.expires <= t) { dismissInvite('timeout'); changed = true }
    if (s.guestInvite && s.guestInvite.expires <= t) { dismissGuestInvite(); changed = true }
    if (s.match?.expires <= t) { clearMatch('匹配确认已超时'); changed = true }
    if (Object.values(s.queueAt).some(at => at <= t)) { clearMatch('暂未匹配到合适的主播'); changed = true }
    if (s.replay?.expires <= t) { dismissReplay(); changed = true }
    if (s.addInvite?.expires <= t) { feedback(s.addInvite.from, '连线邀请已超时'); s.addInvite = null; changed = true }
    if (s.reshape?.expires <= t) { endReshape('连线邀请已超时'); changed = true }
    if (s.pk && s.pk.end <= t) {
      saveResult('自然结算')
      s.review = { end: s.pk.end + REVIEW }
      s.pk = null
      changed = true
    }
    if (s.review && s.review.end <= t) {
      if (s.result?.mode === 'pair') {
        s.demoGuests = {}
        for (const h of HOSTS) {
          if (['guest-seat', 'guest-down'].includes(view(h).panel) && view(h).target !== VIEWER) open(h)
        }
      }
      s.link.since = s.review.end
      s.review = null
      dismissReplay()
      changed = true
    }
    for (const [h, deadline] of Object.entries(s.away)) {
      if (deadline > t) continue
      const host = Number(h)
      delete s.away[host]
      if (inLink(host)) {
        unpair(host)
        feedback(host, '连线已断开，当前直播继续')
        changed = true
      }
    }
    for (const i of DEVICES) {
      if (s.toast[i]?.expires <= t) { delete s.toast[i]; changed = true }
    }
    return changed
  }

  function replayReply(i, accept) {
    const replay = s.replay
    if (!replay?.targets.includes(i) || replay.accepted.includes(i)) return
    if (!accept) { feedback(replay.from, name(i) + '拒绝了你的邀请'); dismissReplay(); return }
    replay.accepted.push(i)
    if (HOSTS.includes(i)) open(i)
    if (replay.targets.every(h => replay.accepted.includes(h)) && s.link && (s.pk || s.review)) {
      if (s.pk) saveResult('重新开局')
      startPK(replay.mode, replay.members, replay.teams, replay.duration)
    }
  }

  function reshapeReply(i, accept) {
    const x = s.reshape
    if (!x?.targets.includes(i) || x.accepted.includes(i)) return
    if (!accept) { endReshape(name(i) + '拒绝了你的邀请'); return }
    x.accepted.push(i)
    if (HOSTS.includes(i)) open(i)
    if (!x.targets.every(h => x.accepted.includes(h))) return
    if (s.pk) saveResult(x.kind === 'team' ? '队伍退出' : '重新连线', x.kind === 'team' ? x.from : null)
    s.pk = null; s.review = null; s.result = null; s.draft = null
    dismissReplay()
    const next = [x.from, ...x.targets]
    const retained = roster().filter(h => !next.includes(h))
    // The demo operates one linked group at a time; prefer the group with both visible anchors.
    const visibleGroup = next.some(h => HOSTS.includes(h)) ? next : retained
    createLink(visibleGroup[0], visibleGroup)
    endReshape()
    for (const i of HOSTS) open(i)
  }

  function dispatch(i, op, arg) {
    tick()
    if (i === VIEWER && op === 'layout-demo') {
      if (phase() !== 'link' || !HOSTS.every(inLink) || !Number.isInteger(arg) || arg < 3 || arg > 9) return
      const link = s.link
      const next = [link.owner, ...HOSTS.filter(h => h !== link.owner), ...EXTRAS].slice(0, arg)
      if (next.every((h, k) => h === link.members[k]) && next.length === link.members.length) return
      link.members = next
      if (!next.includes(link.focus)) link.focus = null
      s.draft = null; s.addInvite = null
      for (const h of HOSTS) {
        if (['multi-setup', 'more-hosts'].includes(view(h).panel) ||
            (view(h).target !== null && !next.includes(view(h).target))) open(h)
      }
      if (view(VIEWER).panel === 'opponent' && !next.includes(view(VIEWER).target)) open(VIEWER)
      return
    }
    if (i === VIEWER && op === 'away-demo') {
      if (!HOSTS.includes(arg) || !live(arg) || !inLink(arg)) return
      if (arg in s.away) {
        delete s.away[arg]; feedback(arg, '已恢复连线')
      } else {
        s.away[arg] = now() + 30_000
        open(arg)
      }
      return
    }
    if (i === VIEWER && op === 'remote-reply') {
      const [raw, answer] = String(arg).split(':')
      const h = Number(raw), accept = answer === 'yes'
      if (!EXTRAS.includes(h)) return
      if (s.addInvite?.to === h) {
        const target = s.addInvite; s.addInvite = null
        if (!accept) { feedback(target.from, name(h) + '拒绝了你的邀请'); return }
        if (s.pk) { saveResult('新增主播'); s.pk = null; s.demoGuests = {}; dismissReplay() }
        s.review = null; s.draft = null
        s.link.members.push(h); open(target.from, 'pk')
      } else if (s.replay?.targets.includes(h)) replayReply(h, accept)
      else if (s.reshape?.targets.includes(h)) reshapeReply(h, accept)
      return
    }
    if (!DEVICES.includes(i)) return
    const r = watch(i)
    const v = view(i)
    const audience = i === VIEWER
    const member = !audience && live(i)
    if (!audience && i in s.away) return
    switch (op) {
      case 'close':
        if (dismissable(i)) open(i)
        break
      case 'open-pk':
        if (member) { v.pkTab = 'pk'; open(i, 'pk') }
        break
      case 'pk-tab':
        if (member && !s.link && ['pk', 'anchor'].includes(arg)) { v.pkTab = arg; open(i, 'pk') }
        break
      case 'search':
        if (member && !s.link) { v.query = ''; v.searchDone = false; open(i, 'search') }
        break
      case 'search-submit':
        if (v.panel === 'search') v.searchDone = true
        break
      case 'send':
        if (!member || !live(peer(i)) || inLink(i) || inLink(peer(i)) || s.match || Object.keys(s.queueAt).length || !['pk', 'anchor'].includes(arg)) break
        if (s.invite?.to === i) {
          open(i, 'incoming')
          if (s.invite.kind === 'pk' && arg === 'pk') feedback(i, name(peer(i)) + '正在连线邀请中，请稍后重试')
        } else if (!s.invite) {
          s.invite = { from: i, to: peer(i), kind: arg, starts: now(), expires: now() + INVITATION }
          // The receiving phone immediately shows the invite; an already queued reciprocal tap is still handled.
          open(peer(i), 'incoming')
        }
        break
      case 'cancel-invite':
        if (s.invite?.from === i) dismissInvite('cancel')
        break
      case 'reject':
        if (s.invite?.to === i) dismissInvite('reject')
        break
      case 'accept': {
        const invite = s.invite
        if (invite?.to !== i || !member || inLink(i)) break
        dismissInvite()
        if (!live(invite.from)) { say(i, '由于对方主动结束PK，我方本场PK被判定为胜利'); break }
        createLink(invite.from)
        if (invite.kind === 'pk') startPK('pair', [...roster()], {}, s.duration[invite.from])
        else for (const host of HOSTS) open(host, 'pk')
        break
      }
      case 'start-pk':
        if (member && inLink(i) && roster().length === 2 && phase() === 'link') startPK('pair', [...roster()], {}, s.duration[i])
        break
      case 'pk-length':
        if (member) open(i, 'pk-length')
        break
      case 'set-length':
        if (member && [2, 5, 10, 15].includes(arg)) { s.duration[i] = arg * 60_000; open(i, 'pk') }
        break
      case 'pk-history':
        if (member) open(i, 'pk-history')
        break
      case 'random-join':
        if (!member || inLink(i) || s.invite || s.match || i in s.queueAt) break
        s.queueAt[i] = now() + 30_000; open(i, 'random-wait')
        if (peer(i) in s.queueAt && live(peer(i)) && !inLink(peer(i))) {
          s.match = { owner: peer(i), accepted: [], expires: now() + INVITATION }
          s.queueAt = {}
          for (const h of HOSTS) open(h, 'random-confirm')
        }
        break
      case 'random-cancel':
        if (member && (s.match || i in s.queueAt)) clearMatch(s.match ? '匹配已取消' : '')
        break
      case 'random-accept':
        if (!member || !s.match || s.match.accepted.includes(i)) break
        s.match.accepted.push(i); open(i, 'random-confirm')
        if (s.match.accepted.length === HOSTS.length) {
          const owner = s.match.owner
          if (!HOSTS.every(live) || s.link || s.invite) { clearMatch('对方已不可参与'); break }
          clearMatch(); createLink(owner); startPK('pair', [...roster()], {}, s.duration[owner])
        }
        break
      case 'find-more':
        if (member && inLink(i) && roster().length < 9 && (!s.pk || normalPK()) && !s.review) open(i, 'more-hosts')
        break
      case 'add-host':
        if (member && inLink(i) && EXTRAS.includes(arg) && !inLink(arg) && roster().length < 9 && !s.addInvite && (!s.pk || normalPK())) {
          s.addInvite = { from: i, to: arg, expires: now() + INVITATION }
        }
        break
      case 'cancel-add':
        if (s.addInvite?.from === i) s.addInvite = null
        break
      case 'prepare-multi':
        if (!member || !inLink(i) || roster().length < 3 || phase() !== 'link' || !['multi', 'team'].includes(arg)) break
        if (s.guest) { feedback(i, '请先结束观众连线'); break }
        if (s.draft?.mode !== arg) {
          for (const h of HOSTS) if (view(h).panel === 'multi-setup') open(h)
          s.draft = { mode: arg, members: [...roster()], teams: Object.fromEntries(roster().map((h, ix) => [h, ix % 2])) }
        }
        open(i, 'multi-setup')
        if (arg === 'team') for (const h of HOSTS) if (inLink(h)) open(h, 'multi-setup')
        break
      case 'select-member':
        if (!member || !s.draft || !inLink(arg) || s.draft.mode !== 'multi') break
        s.draft.members = s.draft.members.includes(arg) ? s.draft.members.filter(h => h !== arg) : [...s.draft.members, arg]
        break
      case 'switch-team':
        if (!member || s.draft?.mode !== 'team' || !inLink(i)) break
        if (roster().filter(h => s.draft.teams[h] === s.draft.teams[i]).length < 2) { feedback(i, '双方队伍至少各有1位主播'); break }
        s.draft.teams[i] = 1 - s.draft.teams[i]
        break
      case 'start-multi':
        if (member && inLink(i) && s.draft?.members.length >= 3 && s.draft.members.every(inLink) && phase() === 'link' && !s.guest) {
          startPK(s.draft.mode, [...s.draft.members], { ...s.draft.teams })
        }
        break
      case 'replay-send':
        if (member && s.pk?.members.includes(i) && !s.replay && !s.reshape) {
          const p = s.pk, targets = p.members.filter(h => h !== i)
          s.replay = { from: i, to: targets[0], targets, accepted: [], members: [...p.members], teams: { ...p.teams },
            mode: p.mode, duration: p.duration, expires: Math.min(now() + REVIEW, p.end + REVIEW) }
          open(i)
          for (const h of targets) if (HOSTS.includes(h)) open(h, 'replay')
        }
        break
      case 'replay-cancel':
        if (s.replay?.from === i) dismissReplay(); else replayReply(i, false)
        break
      case 'replay-accept':
        replayReply(i, true)
        break
      case 'reshape-select':
        if (member && inLink(i) && roster().length >= 3) { v.reform = [i]; open(i, 'reshape-select') }
        break
      case 'reshape-toggle':
        if (v.panel === 'reshape-select' && arg !== i && inLink(arg)) v.reform = v.reform.includes(arg) ? v.reform.filter(h => h !== arg) : [...v.reform, arg]
        break
      case 'reshape-send': {
        if (!member || !inLink(i) || s.reshape || s.replay) break
        const team = arg === 'team'
        const targets = team ? (s.pk?.mode === 'team' && s.pk.members.includes(i) ? s.pk.members.filter(h => h !== i && s.pk.teams[i] === s.pk.teams[h]) : []) :
          (v.panel === 'reshape-select' && v.reform.length < roster().length ? v.reform.filter(h => h !== i && inLink(h)) : [])
        if (!targets.length) { feedback(i, team ? '当前没有可邀请的队友' : '请选择要重新连线的主播'); break }
        s.reshape = { from: i, targets, accepted: [], kind: team ? 'team' : 'select', expires: now() + INVITATION }
        open(i)
        for (const host of targets) if (HOSTS.includes(host)) open(host, 'reshape-incoming')
        break
      }
      case 'reshape-accept': case 'reshape-reject':
        reshapeReply(i, op === 'reshape-accept')
        break
      case 'open-exit':
        if (member && s.link) open(i, 'exit')
        break
      case 'unlink':
        if (member && inLink(i)) unpair(i)
        break
      case 'remove-host':
        if (member && isCaller(i) && phase() === 'link' && roster().length > 2 && arg !== i && inLink(arg)) open(i, 'remove-host', arg)
        break
      case 'remove-confirm':
        if (member && v.panel === 'remove-host' && isCaller(i) && phase() === 'link' && inLink(v.target)) unpair(v.target)
        break
      case 'open-stop':
        if (member) open(i, 'stop')
        break
      case 'stop':
        if (member) stop(i)
        break
      case 'start':
        if (!audience && !live(i)) { s.on[i] = true; delete s.messages[i]; open(i) }
        break
      case 'last':
        if (live(r) && phase() === 'link' && s.result) open(i, 'last')
        break
      case 'peer-card':
        if (!inLink(r) || !live(r)) break
        arg = inLink(arg) && arg !== r ? arg : peer(r)
        if (!inLink(arg)) break
        if (audience) open(i, 'opponent', arg)
        else if (phase() === 'link') open(i, 'peer-tools', arg)
        else open(i, 'peer-profile', arg)
        break
      case 'peer-profile':
        if (member && inLink(i)) open(i, 'peer-profile', v.target ?? peer(i))
        break
      case 'self-tools':
        if (member && inLink(i) && phase() === 'link' && (roster().length !== 3 || isCaller(i))) open(i, 'self-tools', i)
        break
      case 'toggle-focus':
        if (member && phase() === 'link' && isCaller(i) && inLink(arg)) {
          const cancel = s.link.focus === arg
          s.link.focus = cancel ? null : arg
          for (const host of HOSTS) feedback(host, '发起者将' + name(arg) + (cancel ? '取消放大' : '对全员放大'))
          if (live(s.room)) feedback(VIEWER, '发起者将' + name(arg) + (cancel ? '取消放大' : '对全员放大'))
          open(i)
        }
        break
      case 'toggle-local-focus':
        if (member && inLink(i) && phase() === 'link' && roster().length !== 3) { s.link.local[i] = s.link.local[i] === i ? null : i; open(i) }
        break
      case 'peer-sound':
        if (member && inLink(i)) {
          const h = inLink(arg) && arg !== i ? arg : v.target ?? peer(i)
          const set = on => h === peer(i) ? s.link.muted[i] = on : s.link.extraMuted[i][h] = on
          if (h === peer(i) ? s.link.muted[i] : s.link.extraMuted[i][h]) { set(false); open(i) }
          else if ((phase() === 'link' && roster().length === 2) || v.skipMute) {
            set(true); feedback(i, '已关闭"' + name(h) + '"的声音'); open(i)
          } else open(i, 'peer-mute', h)
        }
        break
      case 'mute-all': {
        if (!member || !inLink(i) || phase() !== 'link' || roster().length < 3) break
        const remotes = roster().filter(h => h !== i)
        if (remotes.every(h => h === peer(i) ? s.link.muted[i] : s.link.extraMuted[i][h])) {
          s.link.muted[i] = false; s.link.extraMuted[i] = {}; open(i); feedback(i, '已关闭全员静音')
        } else open(i, 'mute-all')
        break
      }
      case 'mute-all-confirm':
        if (member && inLink(i) && v.panel === 'mute-all') {
          for (const h of roster()) if (h !== i) {
            if (h === peer(i)) s.link.muted[i] = true; else s.link.extraMuted[i][h] = true
          }
          open(i); feedback(i, '已开启全员静音')
        }
        break
      case 'peer-mute-confirm':
        if (member && s.link && v.panel === 'peer-mute') {
          if (v.target === peer(i)) s.link.muted[i] = true
          else s.link.extraMuted[i][v.target] = true
          v.skipMute = !!arg
          feedback(i, '已关闭"' + name(v.target) + '"的声音'); open(i)
        }
        break
      case 'follow-demo':
        if (audience && live(r)) {
          s.follows[r] = !s.follows[r]
          if (!s.follows[r] && s.options[r].fansOnly && s.request === r) { s.request = null; open(i) }
        }
        break
      case 'rooms':
        if (audience) open(i, 'rooms')
        break
      case 'visit': case 'return-room': case 'leave': {
        if (!audience) break
        const dest = op === 'leave' ? null : op === 'return-room' ? s.previousRoom : arg
        if (dest !== null && !live(dest)) break
        if (s.guest && dest !== s.room) open(i, 'room-confirm', dest)
        else changeRoom(dest)
        break
      }
      case 'room-confirm':
        if (audience && v.panel === 'room-confirm' && (v.target === null || live(v.target))) changeRoom(v.target)
        break
      case 'open-link':
        if (member) {
          if (inLink(i) && !normalPK()) { feedback(i, '当前玩法不支持观众连线'); break }
          v.guestTab = 'requests'
          if (hasGuestFlow(i)) open(i, 'requests')
          else { v.layoutDraft = 'fixed'; open(i, 'mode') }
        }
        break
      case 'layout':
        if (member && v.panel === 'mode' && ['fixed','float'].includes(arg)) v.layoutDraft = arg
        break
      case 'layout-preview':
        if (member && v.panel === 'mode') open(i, 'layout-preview')
        break
      case 'mode-back':
        if (member && v.panel === 'layout-preview') open(i, 'mode')
        break
      case 'enable':
        if (member && !s.link && ['mode', 'layout-preview'].includes(v.panel)) {
          s.options[i].layout = v.layoutDraft; v.guestTab = 'requests'; open(i, 'requests')
        }
        break
      case 'guest-tab':
        if (member && hasGuestFlow(i) && ['requests','invite'].includes(arg)) { v.guestTab = arg; open(i, 'requests') }
        break
      case 'pk-guest-invite':
        if (member && normalPK() && inLink(i)) { v.guestTab = 'invite'; open(i, 'requests') }
        break
      case 'join-demo-guest':
        if (!member || !normalPK() || !inLink(i) || !demoGuestIds[i].includes(arg) || guest(arg)) break
        if (guestFull(i)) { feedback(i, '观众麦位已满'); break }
        s.demoGuests[arg] = { id: arg, room: i, since: now(), order: ++s.guestOrder, media: 'voice', muted: false }
        open(i)
        break
      case 'guest-settings': case 'permissions':
        if (member && ((!inLink(i) && s.options[i].layout) || normalPK())) open(i, op)
        break
      case 'permission':
        if (member && v.panel === 'permissions') {
          const p = s.options[i]
          if (arg === 'inviteOnly' || arg === 'fansOnly') p[arg] = !p[arg]
          if ((arg === 'required' || arg === 'direct') && !p.inviteOnly) p.approval = arg === 'required'
          if (s.request === i && (p.inviteOnly || (p.fansOnly && !s.follows[i]))) { s.request = null; open(VIEWER); feedback(VIEWER, '连线申请权限已变更') }
        }
        break
      case 'guest-mode-stop':
        if (member && s.options[i].layout) { s.options[i].layout = null; if (s.request === i) s.request = null; if (s.guest?.room === i) dropGuest(); if (s.guestInvite?.room === i) dismissGuestInvite(); open(i) }
        break
      case 'apply': {
        if (!audience || !canApply(r) || s.guest) break
        const p = s.options[r]
        if ((p.layout || s.pk) && p.inviteOnly) { open(i); feedback(i, '只能通过主播邀请连麦哦') }
        else if (p.fansOnly && !s.follows[r]) { open(i); feedback(i, '关注主播后可申请连线') }
        else if (guestFull(r)) { open(i); feedback(i, '观众麦位已满') }
        else if ((p.layout || normalPK()) && !p.approval) joinGuest(r)
        else { s.request = r; open(i, 'queue') }
        break
      }
      case 'queue':
        if (audience && live(r)) open(i, 'queue')
        break
      case 'withdraw':
        if (audience && live(r) && s.request === r) open(i, 'withdraw-confirm')
        break
      case 'withdraw-confirm':
        if (audience && v.panel === 'withdraw-confirm' && live(r) && s.request === r) { s.request = null; open(i, 'queue') }
        break
      case 'accept-viewer':
        if (member && s.room === i && s.request === i && hasGuestFlow(i) && !s.guest && !s.options[i].inviteOnly && (!s.options[i].fansOnly || s.follows[i])) joinGuest(i)
        break
      case 'reject-viewer':
        if (member && s.request === i) { s.request = null; open(VIEWER); feedback(VIEWER, '主播未接受本次连线申请') }
        break
      case 'invite-viewer':
        if (member && s.room === i && hasGuestFlow(i) && !s.guest && !s.guestInvite) {
          if (guestFull(i)) { feedback(i, '观众麦位已满'); break }
          s.guestInvite = { room: i, expires: now() + INVITATION }
          open(VIEWER, 'guest-incoming')
        }
        break
      case 'guest-accept':
        if (audience && s.guestInvite && s.guestInvite.room === r && hasGuestFlow(r)) joinGuest(r)
        break
      case 'guest-reject':
        if (audience && s.guestInvite) dismissGuestInvite()
        break
      case 'guest-tools':
        if (audience && s.guest?.room === r) open(i, 'guest-tools')
        break
      case 'guest-seat': {
        const target = typeof arg === 'number' ? arg : v.target ?? VIEWER
        if (member && guest(target)?.room === i) open(i, 'guest-seat', target)
        break
      }
      case 'guest-video':
        if (audience && s.guest?.room === r && s.guest.media !== 'video') open(i, 'guest-preview')
        break
      case 'guest-video-confirm':
        if (audience && v.panel === 'guest-preview' && s.guest?.room === r) { s.guest.media = 'video'; open(i, 'guest-tools') }
        break
      case 'guest-voice':
        if (audience && s.guest?.room === r) s.guest.media = 'voice'
        break
      case 'guest-mute':
        if (audience && s.guest?.room === r) s.guest.muted = !s.guest.muted
        break
      case 'guest-down': {
        const target = audience ? VIEWER : v.target ?? VIEWER
        if (guest(target)?.room === r) open(i, 'guest-down', target)
        break
      }
      case 'guest-disconnect':
        if (v.panel === 'guest-down' && guest(v.target)?.room === r) {
          if (v.target === VIEWER) dropGuest()
          else delete s.demoGuests[v.target]
          if (!audience) open(i)
        }
        break
    }
  }
  function advance() {
    const deadline = Math.min(...pending())
    if (!Number.isFinite(deadline)) return
    s.offset += Math.max(0, deadline - now()) + 1
    tick()
  }

  return { get state() { return s }, now, phase, view, watch, live, focus, roster, inLink, normalPK, guestPlacement, guest, guestSeats, guestFull, isCaller, dismissable, pending, hasGuestFlow, canApply,
    dispatch, tick, advance, reset() { s = fresh() } }
}
