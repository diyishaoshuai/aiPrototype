import '../../styles/live-workspace.css'
import './room.css'
import { createSession, DEVICES, HOSTS, VIEWER, EXTRAS, people, demoGuestIds, PK_GUEST_LIMIT, MATCH_WAIT } from './session.js'
import { applyWalkthroughAction, createWalkthroughClock, walkthroughSteps, editionWalkthroughs } from './walkthrough.js'
import { editions, getEdition } from './editions.js'
import { createWalkthroughPointer, walkthroughCue } from './walkthrough-pointer.js'
import { demoHistory, historySummary, layoutCounts, maxSoloGuests, seatRows } from './presentation.js'
import { createDeveloperPanel } from './developer-panel.js'
import { previewMessages } from '../../utils/prototypePreviewMessages.js'

const root = document.getElementById('live-pk-prototype')
const grid = root.querySelector('#pk-phones')
const picker = root.querySelector('#pk-device-picker')
const demo = root.querySelector('#pk-simulated-controls')
const clockSource = createWalkthroughClock()
const previewParams = new URLSearchParams(location.search)
let edition = getEdition(previewParams.get('edition'))
let game = createSession(clockSource.now, edition.id, Date.now)
const tiles = new Map()
let selected = 0
const walkthrough = { mode: 'guide', scene: null, index: -1, run: 0, busy: false, layoutCount: 3 }
const scenarios = root.querySelector('#pk-scenarios')
const editionPicker = root.querySelector('#pk-editions')
const guide = root.querySelector('#pk-walkthrough-guide')
const layoutPicker = root.querySelector('#pk-layout-pick')
const countLabel = root.querySelector('#pk-step-count')
const titleLabel = root.querySelector('#pk-step-title')
const noteLabel = root.querySelector('#pk-step-note')
const embedded = window.parent !== window
const postWorkspace = (type, chapter) => {
  if (!embedded) return
  const scene = walkthrough.mode === 'guide' ? walkthrough.scene : null
  window.parent.postMessage({
    type, chapter, edition: edition.id, scene: scene?.id, step: walkthrough.index + 1,
    seats: walkthrough.layoutCount, label: scene?.name
  }, window.location.origin)
}
const developerPanel = createDeveloperPanel(root, embedded ? chapter => postWorkspace(previewMessages.openDocument, chapter) : null)
const cueButton = root.querySelector('[data-walkthrough-cue]')
const pointer = createWalkthroughPointer(root.querySelector('.walkthrough-pointer'))
const role = i => i === VIEWER ? '观众端' : '主播 ' + (i === 0 ? 'A' : 'B')
const name = i => people[i]?.name ?? ''
const peer = i => 1 - i
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const btn = (text, op, value = '', classes = '', attrs = '') =>
  `<button type="button" class="${classes}" data-op="${op}" data-value="${value}" ${attrs}>${text}</button>`
const glyph = (text, mode = '') => `<span class="icon ${mode}" aria-hidden="true">${text}</span>`
const avatar = i => `<span class="avatar" style="--tone:${people[i].tone}" aria-hidden="true">${name(i).slice(0, 1)}</span>`
const clock = (end, format) => `<span data-clock="${format}" data-time="${end}"></span>`
const sound = muted => '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>' +
  (muted ? '<path d="m17 9 4 6m0-6-4 6"/>' : '<path d="M16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>') + '</svg>'
const row = (i, detail, action = '') => `<div class="person-row">${avatar(i)}<div><b>${name(i)}</b><small>${detail}</small></div>${action}</div>`
const actions = (...items) => `<div class="actions">${items.join('')}</div>`
const signed = (condition, text) => condition ? `<span class="check">${text}</span>` : ''
const tab = (text, op, val, current) => btn(text, op, val, 'tab', `aria-pressed="${current}"`)
const pairActions = (cancel, accept, op, val = '') => actions(btn('取消', cancel), btn(accept, op, val, 'pink'))
const modeTitle = mode => ({ pair: '常规PK', multi: '多人PK', team: '组队PK' })[mode] ?? '常规PK'
const phaseFor = host => game.inLink(host) ? game.phase() : 'single'
const needed = (holder, i) => holder?.targets.includes(i) && !holder.accepted.includes(i)

editionPicker.innerHTML = '<strong>原型版本</strong>' + Object.values(editions).map(e => `<button type="button" data-edition="${e.id}" aria-pressed="false">${e.label}</button>`).join('')
function paintScenarios() {
  scenarios.innerHTML = editionWalkthroughs(edition.id).map(s => `<button type="button" data-scenario="${s.id}" aria-pressed="false">${s.name}</button>`).join('')
}
paintScenarios()
layoutPicker.innerHTML = '<strong>预览主播人数</strong>' + layoutCounts.map(n => `<button type="button" data-layout-count="${n}" aria-pressed="false">${n}人</button>`).join('')

function renderWalkthrough() {
  const { scene, index, mode, busy } = walkthrough
  root.dataset.mode = mode
  root.dataset.edition = edition.id
  for (const b of editionPicker.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.edition === edition.id))
  guide.hidden = mode !== 'guide'
  // Keep the toolbar's space so changing the scene cannot move or resize the phones.
  layoutPicker.inert = scene?.id !== 'layouts'
  grid.inert = busy
  for (const el of root.querySelectorAll('[data-free-only]')) el.hidden = mode !== 'free'
  for (const button of root.querySelectorAll('[data-mode-pick]')) button.setAttribute('aria-pressed', String(button.dataset.modePick === mode))
  for (const button of scenarios.children) button.setAttribute('aria-pressed', String(button.dataset.scenario === scene?.id))
  for (const button of layoutPicker.querySelectorAll('button')) {
    button.disabled = busy || game.phase() !== 'link'
    button.setAttribute('aria-pressed', String(Number(button.dataset.layoutCount) === game.roster().length))
  }
  const steps = walkthroughSteps(scene, walkthrough.layoutCount)
  const beat = steps[index]
  const count = scene ? (index + 1) + ' / ' + steps.length : '选演示'
  const title = beat?.title ?? '选择上方场景开始'
  const note = beat?.note ?? '每段自动准备关键画面，手机内的操作仍然可以点击。'
  if (countLabel.textContent !== count) countLabel.textContent = count
  if (titleLabel.textContent !== title) titleLabel.textContent = title
  if (noteLabel.textContent !== note) noteLabel.textContent = note
  root.querySelector('[data-step="prev"]').disabled = busy || !scene || index < 1
  root.querySelector('[data-step="replay"]').disabled = busy || !scene
  root.querySelector('[data-step="next"]').disabled = busy || !scene || index >= steps.length - 1
}

const demoElapse = (ms) => { clockSource.elapse(ms); game.tick() }
const demoAction = action => applyWalkthroughAction(game, demoElapse, action)
const hold = ms => new Promise(resolve => setTimeout(resolve, ms))

function chooseWalkthroughTarget(action) {
  const [who, op, arg] = action
  const cue = walkthroughCue(action, game.state)
  cueButton.hidden = !cue
  cueButton.textContent = cue
  if (cue) return cueButton
  if (!DEVICES.includes(who)) return null
  const tile = tiles.get(who).el
  if (!tile.getClientRects().length) { selected = who; render() }
  return Array.from(tile.querySelectorAll('button[data-op]')).find(el =>
    !el.disabled && el.dataset.op === op &&
    (arg === undefined || el.dataset.value === String(arg)) &&
    el.getClientRects().length && !el.closest('.under-sheet, .live-view[inert]')
  ) ?? null
}

async function showBeat(scene, index, animated = true) {
  if (!scene || walkthrough.mode !== 'guide') return
  if (scene.id === 'layouts' && scene !== walkthrough.scene) walkthrough.layoutCount = 3
  const steps = walkthroughSteps(scene, walkthrough.layoutCount)
  const beat = steps[index]
  if (!beat) return
  const run = ++walkthrough.run
  const current = () => walkthrough.run === run
  const doAnimate = animated
  pointer.hide(scene !== walkthrough.scene || index <= 0)
  cueButton.hidden = true
  Object.assign(walkthrough, { scene, index, busy: doAnimate && beat.actions.length > 0 })
  clockSource.reset()
  game.reset()
  for (const action of scene.seed ?? []) demoAction(action)
  if (scene.id === 'layouts') game.dispatch(VIEWER, 'layout-demo', walkthrough.layoutCount)
  for (const prior of steps.slice(0, index)) for (const action of prior.actions) demoAction(action)
  selected = beat.focus[0] ?? 0
  if (walkthrough.busy) render()
  for (const action of beat.actions) {
    if (!current()) return
    if (doAnimate && !['elapse', 'guest-timeout'].includes(action[0])) {
      const target = chooseWalkthroughTarget(action)
      if (target) await pointer.click(target, current)
      else await hold(200)
    }
    if (!current()) return
    demoAction(action)
    if (doAnimate && !['elapse', 'guest-timeout'].includes(action[0])) {
      render()
      await hold(350)
    }
  }
  if (!current()) return
  pointer.hide()
  cueButton.hidden = true
  walkthrough.busy = false
  render()
}

function changeMode(mode) {
  if (mode === walkthrough.mode || !['guide', 'free'].includes(mode)) return
  ++walkthrough.run
  pointer.hide(true)
  cueButton.hidden = true
  walkthrough.mode = mode
  walkthrough.busy = false
  if (mode === 'free') { clockSource.resume(); render() }
  else {
    clockSource.pause()
    if (walkthrough.scene) showBeat(walkthrough.scene, walkthrough.index, false)
    else render()
  }
}

function changeEdition(id) {
  if (!Object.hasOwn(editions, id) || id === edition.id) return
  ++walkthrough.run
  pointer.hide(true); cueButton.hidden = true
  edition = getEdition(id)
  clockSource.reset()
  if (walkthrough.mode === 'free') clockSource.resume()
  game = createSession(clockSource.now, id, Date.now)
  Object.assign(walkthrough, { scene: null, index: -1, busy: false, layoutCount: 3 })
  selected = 0
  paintScenarios(); render()
}

function caption(i) {
  const s = game.state
  if (i === VIEWER) return s.guest ? '已上麦' : s.request !== null ? '等待上麦' : game.watchable(s.room) ? name(s.room) + '的直播间' : '未进房'
  if (!game.live(i)) return '未开播'
  if (s.invite?.from === i) return '等待应答'
  if (s.invite?.to === i || needed(s.replay, i)) return '待应答'
  if (i in s.queueAt || s.match) return '随机匹配'
  return { pk: 'PK中', review: 'PK结束', link: '连线中', single: '单播' }[phaseFor(i)]
}

function videoTile(i, r, who, flat = false) {
  const s = game.state
  const guest = game.guest(who)
  const isGuest = !!guest
  const other = who !== r && !isGuest
  const isViewer = i === VIEWER
  const phase = phaseFor(r)
  const voice = guest?.media === 'voice'
  const muted = !isViewer && other && (who === peer(i) ? s.link?.muted[i] : s.link?.extraMuted[i]?.[who])
  const round = s.pk ?? (s.review ? s.result : null)
  const competing = round?.members.includes(who)
  const away = who in s.away
  let interactive = ''
  if (isGuest && i === guest.room) interactive = btn('', 'guest-seat', who, 'hit', `aria-label="操作${name(who)}的观众麦位"`)
  if (!isGuest && other && s.link) interactive =
    btn('', 'peer-card', who, 'hit', `aria-label="${!isViewer && phase === 'link' ? '操作' : '查看'}${name(who)}${!isViewer && phase === 'link' ? '' : '的资料卡'}"`) +
    (!isViewer && (phase !== 'link' || muted) ? btn(sound(muted), 'peer-sound', who, 'speaker', `aria-label="${muted ? '恢复' : '关闭'}${name(who)}的声音" aria-pressed="${!!muted}"`) : '')
  if (edition.spotlight && !flat && !isGuest && !other && !isViewer && phase === 'link' &&
      (game.roster().length !== 3 || game.isCaller(i))) interactive = btn('', 'self-tools', '', 'hit', 'aria-label="操作本房画面"')
  return `<div class="feed camera-${who}${voice ? ' voice' : ''}${competing && round.mode === 'team' ? ' team-' + round.teams[who] : ''}" style="--feed-tone:${people[who].tone}" data-feed="${who}" aria-label="${name(who)}${voice ? '，语音' : ''}">
    ${voice ? avatar(who) : ''}${away ? '<span class="away-cover">主播暂时离开</span>' : ''}${interactive}
    ${s.link && phase === 'link' && !isGuest ? '<span class="link-value">▣ 0</span>' : ''}
    ${flat ? '' : `<span class="feed-name">${name(who)}${guest?.muted || guest?.hostMuted ? ' · 静音' : ''}${competing && round.mode === 'multi' ? ' · 0' : ''}</span>`}
  </div>`
}

function multiFeeds(i, r, focus) {
  const roster = game.roster()
  const n = roster.length
  if (n === 3) {
    const main = focus ?? r
    return `<div class="multi-grid count-3" data-count="3" data-focus="${focus ?? ''}">${[main, ...roster.filter(h => h !== main)].map(h => videoTile(i, r, h)).join('')}</div>`
  }
  const members = roster
  if (focus != null) {
    const peeks = members.filter(h => h !== focus)
    return `<div class="multi-focus" data-count="${n}" data-focus="${focus}">${videoTile(i, r, focus)}<div class="multi-rail">${feedRows(i, r, peeks, 2)}</div></div>`
  }
  return n <= 4
    ? `<div class="multi-grid count-${n}" data-count="${n}">${members.map(h => videoTile(i, r, h)).join('')}</div>`
    : `<div class="multi-rows" data-count="${n}">${feedRows(i, r, members, 3)}</div>`
}

function feedRows(i, r, members, columns) {
  let offset = 0
  return seatRows(members.length, columns).map(n => {
    const tiles = members.slice(offset, offset + n).map(h => videoTile(i, r, h)).join('')
    offset += n
    return `<div class="feed-row" style="--columns:${columns}">${tiles}</div>`
  }).join('')
}

function pkSide(i, r, host, phase) {
  const seats = game.guestSeats(host)
  const isLocal = r === host
  const canAct = phase === 'pk' && isLocal
  const empty = () => {
    const mark = '<span aria-hidden="true">＋</span><small>'
    if (canAct && i === host) return btn(mark + '邀请连线</small>', 'pk-guest-invite', '', 'pk-empty-seat')
    if (canAct && i === VIEWER && !game.state.guest) {
      return btn(mark + '申请连线</small>', game.state.request === r ? 'queue' : 'apply', '', 'pk-empty-seat')
    }
    return '<span class="pk-empty-seat">' + mark + '空麦位</small></span>'
  }
  return `<div class="pk-side${seats.length ? ' has-guest-seats' : ''}" data-pk-host="${host}">
    ${videoTile(i, r, host)}
    ${seats.length ? `<div class="pk-guest-seats" aria-label="${name(host)}的观众麦位">${Array.from({ length: PK_GUEST_LIMIT }, (_, k) =>
      seats[k] ? videoTile(i, r, seats[k].id) : empty()).join('')}</div>` : ''}
  </div>`
}

function room(i) {
  const s = game.state, r = game.watch(i), isViewer = i === VIEWER
  const v = game.view(i)
  if (!game.watchable(r)) return `<div class="offline"><strong>${isViewer && !s.viewerEnded ? '直播间列表' : '直播已结束'}</strong>${isViewer ?
    btn('进入直播间', 'rooms', '', 'pink') : btn('开始视频直播', 'start', '', 'pink')}</div>`
  const phase = phaseFor(r), linked = phase !== 'single', focus = game.focus(r)
  const guestPlacement = game.guestPlacement(r)
  const guestOptions = s.options[r]
  const guestAction = s.guest?.room === r ? btn('连线中', 'guest-tools', '', 'tool') : !game.canApply(r) ? '' :
    s.request === r ? btn('等待连线', 'queue', '', 'tool') :
    btn('连线', 'apply', '', 'tool')
  const more = game.canApply(r)
  const toolbar = isViewer
    ? guestAction + (more && !s.guest && s.request !== r ? btn(glyph('···') + '更多', 'viewer-more', '', 'tool') : '')
    : btn(glyph('PK', 'pk-glyph') + 'PK', 'open-pk', '', 'tool') +
      (game.canApply(i)
        ? btn(glyph('↔') + '连线' + (s.request === i ? '<span class="badge">1</span>' : ''), 'open-link', '', 'tool') : '')
  const roster = game.roster(), duoOther = roster.find(h => h !== r)
  const lineup = linked && roster.length === 2 ? videoTile(i, r, r) + videoTile(i, r, duoOther) : ''
  const mode = s.pk?.mode ?? s.result?.mode
  const stripe = (phase === 'pk' || phase === 'review') && mode !== 'multi'
  const timing = phase === 'pk' ? (mode === 'pair' ? 'PK' : modeTitle(mode)) + ' ' + clock(s.pk.end, 'down') :
    phase === 'review' ? 'PK结束 (' + clock(s.review.end, 'seconds') + ')' : '连线中 ' + clock(s.link?.since, 'up')
  const guest = guestPlacement ? `<div class="guest-slot">${videoTile(i, r, VIEWER)}</div>` : ''
  const fixedSeats = !linked && guestOptions?.layout === 'fixed'
    ? Array.from({ length: maxSoloGuests }, (_, k) => k === 0 && guest ? guest :
      '<div class="empty-mic" aria-label="空观众麦位"><span aria-hidden="true">＋</span>' + (k === 0 ? '<small>待上麦</small>' : '') + '</div>').join('')
    : ''
  const pkSides = linked && roster.length === 2 && (phase === 'pk' || phase === 'review') &&
    (s.pk?.mode ?? s.result?.mode) === 'pair'
  const last = phase === 'link' && s.result ? btn('上场结果', 'last', '', 'last-badge') : ''
  const picture = !linked
    ? fixedSeats
      ? `<div class="solo-view fixed-mic"><div class="fixed-stage">${videoTile(i, r, r, true)}<div class="fixed-rail" aria-label="固定小窗，最多5位观众">${fixedSeats}</div></div></div>`
      : `<div class="solo-view">${videoTile(i, r, r, true)}${guest}</div>`
    : roster.length > 2
      ? `<section class="collab multi-collab" aria-label="多人分屏"><div class="clockline" data-phase="${phase}">${timing}</div>${stripe ? '<div class="scores"><span>0</span><span>0</span>' + (phase === 'review' ? '<b>平局</b>' : '') + '</div>' : ''}${multiFeeds(i, r, focus)}${last}</section>`
    : focus == null
      ? `<section class="collab" aria-label="双人分屏"><div class="clockline" data-phase="${phase}">${timing}</div>
        ${stripe ? '<div class="scores"><span>0</span><span>0</span>' + (phase === 'review' ? '<b>平局</b>' : '') + '</div>' : ''}
        <div class="duo-frame">${pkSides ? pkSide(i, r, r, phase) + pkSide(i, r, duoOther, phase) : lineup + guest}${last}</div></section>`
      : `<section class="focus-view" aria-label="连线放大画面">${videoTile(i, r, focus)}<div class="focus-rail">${lineup}</div><span class="focus-clock">${timing}</span>${guest}${last}</section>`
  const head = isViewer
    ? (s.previousRoom !== null && game.watchable(s.previousRoom) ? btn('返回上个直播间', 'return-room', '', 'head-action') : btn('换房', 'rooms', '', 'head-action')) +
      btn('×', 'leave', '', 'head-action close-x', 'aria-label="退出直播间"')
    : btn('⏻', 'open-stop', '', 'head-action close-x', 'aria-label="关闭直播间"')
  return `<div class="live-view"${v.panel ? ' inert' : ''}>${picture}
    <header class="identity">${avatar(r)}<span><b>${name(r)}</b><small>主播ID：${people[r].uid}</small></span></header>
    <div class="head-actions">${head}</div>
    <div class="public-chat" aria-label="公屏">${s.messages[r] ? '<span>' + esc(s.messages[r]) + '</span>' : ''}</div>
    <nav class="room-controls" aria-label="直播间操作">${toolbar}</nav>
  </div>`
}

function invitationRow(i, kind) {
  const s = game.state, to = peer(i)
  const invite = s.invite
  const control = !game.live(to) ? '<span class="muted-text">未开播</span>' :
    game.inLink(to) ? '<span class="muted-text">连线中</span>' :
    invite?.from === i ? (invite.kind === 'anchor' ? '<span class="muted-text" role="status">等待对方响应…</span>' : btn('取消邀请', 'cancel-invite', '', 'outline')) :
    btn(kind === 'anchor' ? '邀请连线' : '邀请PK', 'send', kind, 'pink')
  return row(to, `主播ID：${people[to].uid}`, control)
}

function pkPanel(i, override = false) {
  const s = game.state, v = game.view(i), stage = phaseFor(i), members = game.roster()
  const rule = (title, detail, button) => `<div class="person-row pk-rule"><div><b>${title}</b><small>${detail}</small></div>${button}</div>`
  const settings = btn('⚙', 'pk-length', '', 'plain-icon', 'aria-label="常规PK时长"')
  const history = edition.pkHistory ? btn('PK记录', 'pk-history', '', 'plain-icon') : ''
  if (game.inLink(i)) {
    const title = members.length > 2 ? members.length + '人' + (stage === 'pk' ? 'PK中' : stage === 'review' ? 'PK结束' : '连线中') :
      '与' + name(members.find(h => h !== i)) + (stage === 'pk' ? 'PK中' : stage === 'review' ? 'PK结束' : '连线中')
    const modeChoice = s.kickoff ? rule(modeTitle(s.kickoff.mode), '等待对方确认', btn('查看进度', 'kickoff-status')) :
      stage === 'link' ? (members.length === 2 ? rule('常规PK', '2人 ｜ 时长' + s.duration[i] / 60_000 + '分钟', btn('邀请PK', 'start-pk', '', 'pink')) :
      rule('多人PK', '各自为战 ｜ 时长5分钟', btn(edition.multiApproval ? '邀请全员PK' : '选择参赛者', 'prepare-multi', 'multi', 'pink')) +
      (edition.team ? rule('组队PK', '分成2队PK ｜ 时长5分钟', btn('立即开始', 'prepare-multi', 'team', 'pink', 'aria-label="组队PK：立即开始"')) : '')) :
      rule(modeTitle(s.pk?.mode ?? s.result?.mode), stage === 'pk' ? '进行中' : 'PK 赛后', !game.replayRound(i) ? '' :
        s.replay ? (s.replay.from === i ? btn('取消邀请', 'replay-cancel', '', 'outline') : '<span class="muted-text">等待应答</span>') : btn('再来一局', 'replay-send', '', 'pink'))
    const more = edition.multi && !s.kickoff && members.length < 9 && (stage === 'link' || game.normalPK())
      ? btn('＋ 寻找更多主播', 'find-more', '', 'pink wide find-host') : ''
    return [title, more + modeChoice, history + settings + btn('⏻', 'open-exit', '', 'power', 'aria-label="退出连线"'), 'pk-linked']
  }
  const anchor = v.pkTab === 'anchor'
  const random = !anchor ? `<div class="random-card"><b>随机PK</b><small>为你寻找实力接近的对手</small>${btn('发起随机PK', 'random-join', '', 'pink wide')}</div>` : ''
  return [anchor ? '主播连线' : '发起PK',
    random + `<div class="subhead">互关主播在线 ${game.live(peer(i)) ? '1' : '0'} 人</div>${invitationRow(i, anchor ? 'anchor' : 'pk')}`,
    history + settings + btn('⌕', 'search', '', 'search-tool', 'aria-label="搜索主播"'), override ? 'pk-linked' : 'pk-list',
    tab('主播连线', 'pk-tab', 'anchor', anchor) + tab('发起PK', 'pk-tab', 'pk', !anchor)]
}

const guestBody = i => {
  const s = game.state, v = game.view(i)
  const tabs = tab('申请消息' + (s.request === i ? ' · 1' : ''), 'guest-tab', 'requests', v.guestTab === 'requests') +
    tab('邀请连线', 'guest-tab', 'invite', v.guestTab === 'invite')
  const tools = game.canApply(i) ? btn('⚙', 'guest-settings', '', '', 'aria-label="连线设置"') : ''
  if (v.guestTab === 'invite') {
    const invitation = s.room === i ? row(VIEWER, '房内观众',
      s.guest?.room === i ? '<span class="muted-text">连线中</span>' : s.guestInvite?.room === i ? '<span class="muted-text">已邀请</span>' :
        btn('邀请', 'invite-viewer', '', 'pink', game.guestFull(i) ? 'disabled' : '')) :
      (game.normalPK() ? '' : '<p class="empty">暂无房内观众</p>')
    const simulated = game.normalPK() ? `<div class="subhead">模拟观众 · ${game.guestSeats(i).length}/${PK_GUEST_LIMIT} 麦位</div>` +
      demoGuestIds[i].map(h => row(h, '仅用于原型演示', game.guest(h) ? '<span class="muted-text">连线中</span>' :
        btn('模拟上麦', 'join-demo-guest', h, 'pink', game.guestFull(i) ? 'disabled' : ''))).join('') : ''
    return ['邀请连线', invitation + simulated, tools, 'requests', tabs]
  }
  return ['申请消息', s.request === i && game.canApply(i) ?
    row(VIEWER, '刚刚', actions(btn('拒绝', 'reject-viewer'), btn('接受', 'accept-viewer', '', 'pink'))) : '<p class="empty">暂无申请</p>', tools, 'requests', tabs]
}

function sheet(i) {
  const s = game.state, v = game.view(i), r = game.watch(i), stage = phaseFor(r)
  switch (v.panel) {
    case 'pk': return pkPanel(i)
    case 'search': {
      const guest = peer(i), q = v.query.trim()
      const input = `<form data-search-form><input name="search" aria-label="搜索主播" placeholder="输入昵称或主播ID" value="${esc(v.query)}">${btn('搜索', 'search-submit', '', 'pink')}</form>`
      const matches = q && (name(guest).includes(q) || people[guest].uid.includes(q))
      return ['搜索主播', input + (v.searchDone ? (matches ? invitationRow(i, v.pkTab) : '<p class="empty">未找到该主播</p>') : ''), btn('‹', 'back-pk', '', '', 'aria-label="返回PK面板"'), 'search']
    }
    case 'incoming': {
      const x = s.invite
      if (x?.to !== i) return
      return [x.kind === 'anchor' ? name(x.from) + '邀请你加入连线' : '来自「互相关注」主播的PK邀请',
        `<div class="invite-card">${avatar(x.from)}<b>${name(x.from)}</b><small>${x.kind === 'anchor' ? '连线后可开启PK' : (s.room === x.from ? '1' : '0') + '观众'}</small></div>` +
        actions(btn('拒绝(' + clock(x.expires, 'raw') + ')', 'reject', '', '', 'aria-label="拒绝"'), btn('接受', 'accept', '', 'pink')), '', 'incoming']
    }
    case 'pk-kickoff-incoming': {
      const x = s.kickoff
      if (!needed(x, i)) break
      return [name(x.from) + '邀请你进行' + modeTitle(x.mode),
        '<p class="plain-status">' + (x.mode === 'multi' ? '同场主播全部同意后才开打。' : '接受后从当前连线进入PK。') + '10秒未响应视为拒绝，继续连线。</p>' +
        actions(btn('拒绝(' + clock(x.expires, 'raw') + ')', 'kickoff-reject'), btn('接受', 'kickoff-accept', '', 'pink')), '', 'request-modal']
    }
    case 'pk-kickoff-wait': {
      const x = s.kickoff
      if (!x) break
      const isSender = i === x.from
      return ['等待PK确认', '<p class="plain-status">已同意 ' + (x.accepted.length + 1) + '/' + x.members.length + ' · ' + clock(x.expires, 'seconds') + '</p>' +
        x.targets.map(h => row(h, x.accepted.includes(h) ? '已同意' : '待确认',
          isSender && EXTRAS.includes(h) && !x.accepted.includes(h) ? actions(btn('模拟接受', 'kickoff-demo-reply', h + ':yes', 'pink'), btn('模拟拒绝', 'kickoff-demo-reply', h + ':no')) : '')).join(''), '', 'requests']
    }
    case 'replay': return ['邀请你来一局PK', pairActions('replay-cancel', '接受', 'replay-accept'), '', 'replay']
    case 'random-wait': {
      const deadline = s.queueAt[i]
      return ['正在匹配', `<p class="plain-status match-time">已等待 ${clock(deadline - MATCH_WAIT, 'up')} · 剩余 ${clock(deadline, 'down')}</p>` +
        btn('取消匹配', 'random-cancel', deadline, 'wide'), '', 'request-modal']
    }
    case 'random-confirm': {
      if (!s.match) break
      const accepted = s.match.accepted.includes(i)
      return ['已匹配到对手', `<div class="invite-card">${avatar(peer(i))}<b>${name(peer(i))}</b><small>确认剩余 ${clock(s.match.expires, 'seconds')}</small></div>` +
        actions(btn(accepted ? '取消匹配' : '拒绝', 'random-cancel', s.match.id), accepted ? '<span class="muted-text">等待对方确认</span>' : btn('接受', 'random-accept', s.match.id, 'pink')), '', 'request-modal']
    }
    case 'pk-length':
      return ['常规PK时长', '<div class="option-stack">' + [2, 5, 10, 15].map(n => btn(n + '分钟' + (s.duration[i] === n * 60000 ? ' ✓' : ''), 'set-length', n)).join('') + '</div>',
        btn('‹', 'back-pk', '', '', 'aria-label="返回PK面板"')]
    case 'pk-history': {
      const records = [...s.history.slice().reverse(), ...demoHistory].filter(entry => entry.members.includes(i))
      const display = n => Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—'
      const personLine = ({ id, score, rank }) => `<li class="history-person${id === i ? ' self' : ''}">
        ${rank != null ? `<span class="history-rank">${rank}</span>` : ''}${avatar(id)}
        <span class="history-person-name">${esc(name(id))}${id === i ? ' <em>我</em>' : ''}</span><b>${display(score)}</b></li>`
      return ['PK记录', records.map(entry => {
        const h = historySummary(entry, i)
        const tone = h.outcome === '胜利' ? 'win' : h.outcome === '失败' ? 'loss' : 'neutral'
        const expanded = v.target === entry.id
        let summary, detail = ''
        if (entry.mode === 'team') {
          const teamName = id => id === 0 ? '红队' : '蓝队'
          const teamMembers = members => [members.find(person => person.id === i), ...members.filter(person => person.id !== i)].filter(Boolean)
          summary = `<div class="history-matchup">${h.sides.map((side, n) => {
            const members = teamMembers(side.members)
            const preview = members.slice(0, 2).map(person => person.id === i ? '我' : esc(name(person.id))).join('、')
            return `<div class="history-team team-${side.id}"><span>${n === 0 ? '我方' : '对方'} · ${teamName(side.id)}</span>
              <strong>${display(side.score)}</strong><small>${preview}${members.length > 2 ? '等' + members.length + '人' : ''}</small></div>`
          }).join('')}</div>`
          if (expanded) detail = `<div class="history-detail">${h.sides.map((side, n) =>
            `<section><div class="history-detail-title"><b>${n === 0 ? '我方' : '对方'} · ${teamName(side.id)}</b><span>个人得分</span></div>
              <ul>${teamMembers(side.members).map(personLine).join('')}</ul></section>`).join('')}</div>`
        } else if (entry.mode === 'multi') {
          const { self, standings } = h
          summary = `<div class="history-ffa"><div><span>我的得分</span><strong>${display(self?.score)}</strong></div>
            <div><span>${self?.rank == null ? '参赛人数' : '我的得分排名'}</span>
              <b>${self?.rank == null ? standings.length + ' 人' : '第 ' + self.rank + ' / ' + standings.length + ' 名'}</b></div></div>`
          if (expanded) detail = `<section class="history-detail"><div class="history-detail-title">
            <b>${self?.rank == null ? '结束时得分' : '全员得分排名'}</b><span>个人得分</span></div>
            <ul>${standings.map(personLine).join('')}</ul></section>`
        } else summary = `<div class="history-main"><span>对阵 ${h.others.map(h => esc(name(h))).join('、')}</span>
          <b>${display(h.own)} : ${display(h.opponent)}</b></div>`
        const toggle = entry.mode === 'pair' ? '' : btn(expanded ? '收起明细 ⌃' : '查看明细 ›', 'pk-history-detail', entry.id, 'history-toggle', `aria-expanded="${expanded}"`)
        return `<article class="history-row" data-history-mode="${entry.mode}"><div class="history-top">
          <div><b>${modeTitle(entry.mode)}</b>${entry.mode === 'multi' ? ' <span class="history-mode-note">各自为战</span>' : ''}</div>
          <span class="history-result ${tone}">${h.outcome}</span></div>${summary}
          <div class="history-meta"><small>${entry.date ?? '本次演示'} · ${entry.sample ? '演示样例' : entry.reason}</small>${toggle}</div>${detail}</article>`
      }).join(''), btn('‹', 'back-pk', '', '', 'aria-label="返回PK面板"'), 'history']
    }
    case 'more-hosts':
      return ['寻找更多主播', (stage === 'pk' ? '<p class="empty">新主播加入会结束当前PK</p>' : '') + EXTRAS.filter(h => !game.inLink(h)).map(h => row(h, '模拟主播',
        s.addInvite?.to === h ? '<span class="muted-text" role="status">' + (s.addInvite.confirm ? '对方已接受，等待确认' : '等待对方响应…') + '</span>' : btn('邀请连线', 'add-host', h, 'pink', s.addInvite ? 'disabled' : ''))).join(''),
        btn('‹', 'back-pk', '', '', 'aria-label="返回PK面板"'), 'requests']
    case 'confirm-add-with-guests':
      return ['当前有观众正在连麦', '<p class="empty">加入' + name(v.target) + '后将进入多人连线。' +
        (stage === 'pk' ? '当前PK会结束，' : '') + '已上麦的观众将下麦，但不会退出直播间。</p>' +
        (s.addInvite.confirm.approved.includes(i) ? '<p class="empty" role="status">已确认，等待其他主播响应…</p>' :
          pairActions('add-guest-abort', '结束观众连麦并加入', 'add-guest-confirm')), '', 'request-modal']
    case 'multi-setup': {
      const d = s.draft
      if (!d) break
      const team = d.mode === 'team'
      const peopleRows = team ? [0, 1].map(t => {
        const members = d.members.filter(h => d.teams[h] === t)
        return `<section class="team-stack team-${t}" aria-label="${t === 0 ? '红队' : '蓝队'}"><div class="subhead team-name">${t === 0 ? '红队' : '蓝队'} · ${members.length}人</div>
          ${members.map(h => `<div class="team-seat">${avatar(h)}<strong>${name(h)}</strong>${h === i ? '<small>本人</small>' + btn('换队伍', 'switch-team') : ''}</div>`).join('')}</section>`
      }).join('') :
        game.roster().map(h => row(h, d.members.includes(h) ? '已选中' : '未参赛', btn(d.members.includes(h) ? '取消选择' : '选择', 'select-member', h))).join('')
      const body = team ? '<p class="team-note">按席位顺序交替分队 · 仅可切换自己的队伍</p><div class="team-board">' + peopleRows + '</div>' : peopleRows
      return [team ? '组队PK' : '选择参赛主播', body + '<div class="setup-footer">' + btn('开始PK', 'start-multi', '', 'pink wide', d.members.length < 3 ? 'disabled' : '') + '</div>',
        btn('‹', 'back-pk', '', '', 'aria-label="返回PK面板"'), team ? 'team-setup' : 'requests']
    }
    case 'multi-start-confirm':
      if (s.draft) return ['确认开始' + modeTitle(s.draft.mode) + '？',
        '<p class="plain-status">本场共 ' + s.draft.members.length + ' 位参赛主播。</p>' +
        pairActions('back-multi', '确认开始', 'start-multi-confirm'), '', 'request-modal']
      break
    case 'exit':
      return ['退出连线', `<div class="option-stack">${btn('确认退出', 'unlink')}${btn('取消', 'back-pk')}</div>`, '', 'exit']
    case 'remove-host':
      return ['将「' + name(v.target) + '」移出连线', pairActions('close', '确定', 'remove-confirm'), '', 'request-modal']
    case 'stop':
      return [stage === 'pk' ? '当前处于PK状态，请确认是否需要…' : stage === 'link' || stage === 'review' ? '当前处于连线状态，请确认是否需要…' : '关播提示',
        `<div class="option-stack">${stage === 'pk' ? btn('断开PK', 'unlink') : ''}${btn('关闭直播间', 'stop')}${btn('再想想', 'close')}</div>`, '', 'stop']
    case 'last':
      if (s.result) return ['上场PK结果', '<div class="results"><b>0</b><span>' + s.result.result + '</span><b>0</b></div>' +
        s.result.members.map(h => row(h, h === r ? '本房主播' : s.result.mode === 'team' ? (s.result.teams[h] === 0 ? '红队' : '蓝队') : '参赛主播', '0 分')).join('') + '<p class="empty">上场PK无人助力</p>']
      break
    case 'rooms':
      return ['直播间列表', game.watchRooms().map(host => row(host, `主播ID：${people[host].uid}`,
        host === r ? '<span class="muted-text">当前直播间</span>' : btn('进入', 'visit', host, 'pink'))).join('') || '<p class="empty">暂无直播</p>']
    case 'opponent':
    case 'peer-profile': {
      const target = v.target
      if (!game.watchable(target)) return
      return ['主播资料', `<div class="profile">${avatar(target)}<div><b>${name(target)}</b><small>主播ID：${people[target].uid}</small></div></div>` +
        (i === VIEWER ? btn('去TA的直播间', 'visit', target, 'pink wide') : '<div class="profile-meta">主播资料</div>'), '', 'profile']
    }
    case 'peer-tools':
      return ['对 ' + name(v.target), actions(
        ...(edition.spotlight && game.isCaller(i) ? [btn(s.link.focus === v.target ? '取消全员放大' : '对全员放大', 'toggle-focus', v.target)] : []),
        ...(game.isCaller(i) && game.roster().length > 2 ? [btn('移出连线', 'remove-host', v.target)] : []),
        ...(game.roster().length > 2 ? [btn(game.roster().filter(h => h !== i).every(h => h === peer(i) ? s.link.muted[i] : s.link.extraMuted[i][h]) ? '取消全员静音' : '全员静音', 'mute-all')] : []),
        btn((v.target === peer(i) ? s.link.muted[i] : s.link.extraMuted[i][v.target]) ? '取消静音' : '静音', 'peer-sound', v.target), btn('查看资料', 'peer-profile')), '', 'peer-tools']
    case 'mute-all':
      return ['是否关闭所有其他主播的声音？', pairActions('close', '确定', 'mute-all-confirm'), '', 'request-modal']
    case 'self-tools':
      return ['本房画面', actions(...(game.roster().length === 3 ? [] : [btn(s.link.local[i] === i ? '取消本房放大' : '对本房放大', 'toggle-local-focus')]),
        ...(game.isCaller(i) ? [btn(s.link.focus === i ? '取消全员放大' : '对全员放大', 'toggle-focus', i)] : []))]
    case 'peer-mute':
      return ['是否关闭"' + name(v.target) + '"声音？', pairActions('close', '确定', 'peer-mute-confirm') +
        '<label class="checkbox"><input type="checkbox" name="skipMute">不再提醒</label>', '', 'peer-mute']
    case 'viewer-more':
      return ['更多', btn('↔ 连线', 'apply', '', 'tool-choice')]
    case 'guest-layout': {
      const layoutOption = (text, key) => btn('<span class="layout-icon ' + key + '" aria-hidden="true"></span>' + text,
        'layout', key, 'layout-option', `aria-pressed="${v.layoutDraft === key}"`)
      return ['观众麦位布局',
        '<p class="empty">最多支持同时连线' + maxSoloGuests + '名观众。更换布局不影响连麦权限。</p>' +
        btn('预览布局 ›', 'layout-preview', '', 'mode-preview-link') +
        '<div class="layout-options">' + edition.guestLayouts.map(key => layoutOption(key === 'float' ? '浮动小窗' : '固定小窗', key)).join('') + '</div>' +
        btn('应用布局', 'save-guest-layout', '', 'pink wide'), btn('‹', 'guest-settings', '', '', 'aria-label="返回连线设置"'), 'mode']
    }
    case 'layout-preview': {
      const floating = v.layoutDraft === 'float'
      const seats = ['#896688', '#4d7398', '#9e6270', '#437f77', '#875c50']
        .slice(0, maxSoloGuests).map(tone => '<i style="--sample-seat:' + tone + '"></i>').join('')
      return [(floating ? '浮动' : '固定') + '小窗布局预览',
        '<div class="layout-photo' + (floating ? ' float' : '') + '" role="img" aria-label="主播主画面与右列嘉宾小窗示意">' +
        '<div class="layout-photo-seats" aria-hidden="true">' + seats + '</div></div>',
        btn('‹', 'mode-back', '', 'preview-back', 'aria-label="返回麦位布局"') + btn('应用布局', 'save-guest-layout', '', 'preview-enable'), 'layout-preview']
    }
    case 'requests': return guestBody(i)
    case 'guest-settings':
      return ['观众连线设置', btn('连线申请权限 ›', 'permissions', '', 'tool-choice') +
        (game.canSetGuestLayout(i) ? btn('观众麦位布局 ›', 'guest-layout', '', 'tool-choice') : ''),
        btn('‹', 'guest-back', '', '', 'aria-label="返回申请消息"')]
    case 'permissions': {
      const p = s.options[i]
      const choice = (text, key, on, disabled = false) => btn(text + signed(on && !disabled, '✓'), 'permission', key, 'permission', `aria-pressed="${on}" ${disabled ? 'disabled' : ''}`)
      const toggle = (text, key) => btn(text + '<span aria-hidden="true" class="switch"></span>', 'permission', key, 'permission', `aria-pressed="${p[key]}"`)
      return ['连线申请权限', choice('无需审批', 'direct', !p.approval, p.inviteOnly) + choice('需要审批', 'required', p.approval, p.inviteOnly) +
        (edition.advancedGuestPermissions ? toggle('仅接收粉丝的连线申请', 'fansOnly') + toggle('仅允许通过邀请连线', 'inviteOnly') : ''),
        btn('‹', 'guest-settings', '', '', 'aria-label="返回连线设置"')]
    }
    case 'queue': {
      const waiting = s.request === r
      return [waiting ? '1人正在等待' : '0人正在等待', (waiting ? row(VIEWER, '刚刚') : '<p class="empty">暂无申请</p>'),
        waiting ? btn('撤回申请', 'withdraw') : btn('再次申请', 'apply'), 'queue']
    }
    case 'withdraw-confirm':
      return ['确认取消申请吗？', pairActions('queue', '确定', 'withdraw-confirm')]
    case 'guest-incoming': {
      const inv = s.guestInvite
      if (!inv) return
      return [s.link ? '主播邀请你加入连线' : '主播邀请你连线', `<div class="invite-card">${avatar(inv.room)}<b>${name(inv.room)}</b></div>` +
        '<div class="guest-invite-actions">' + btn('接受', 'guest-accept', '', 'pink') +
        btn('拒绝（' + clock(inv.expires, 'guest-seconds') + '）', 'guest-reject', '', 'guest-invite-reject') +
        '</div>', '', 'incoming']
    }
    case 'guest-tools':
      if (s.guest?.room === r) return ['连线互动',
        (edition.visitorVideo ? actions(tab('语音聊天', 'guest-voice', '', s.guest.media === 'voice'),
          tab('视频聊天', 'guest-video', '', s.guest.media === 'video')) : '') +
        (s.guest.hostMuted ? '<p class="empty" role="status">已被主播静音</p>' : '') +
        actions(btn('查看资料卡', 'guest-profile'), btn(s.guest.muted ? '解除静音' : '静音', 'guest-mute', '', '', `aria-pressed="${s.guest.muted}"`)),
        btn('断开连线', 'guest-down', '', 'power'), 'guest-tools']
      break
    case 'guest-preview':
      return ['美颜预览', '<div class="video-preview camera-9" aria-label="摄像头仅本机预览"></div>' +
        pairActions('guest-tools', s.link ? '开启视频连线' : '确定', 'guest-video-confirm'), '', 'guest-preview']
    case 'guest-seat': {
      const guest = game.guest(v.target)
      if (guest?.room !== i) break
      return ['对 ' + name(guest.id),
        (guest.muted ? '<p class="empty" role="status">观众已自行静音</p>' : '') +
        '<div class="option-stack">' + btn('查看资料卡', 'guest-profile', '', 'tool-choice') +
        btn(guest.hostMuted ? '解除静音' : '静音', 'guest-host-mute', '', 'tool-choice', `aria-pressed="${guest.hostMuted}"`) +
        btn('断开连线', 'guest-down', '', 'tool-choice power') + '</div>', '', 'guest-seat']
    }
    case 'guest-profile': {
      const isViewer = i === VIEWER
      if (isViewer ? s.guest?.room !== r : game.guest(v.target)?.room !== i) break
      const person = v.target
      const label = isViewer ? '主播' : '观众'
      return [label + '资料卡', `<div class="profile">${avatar(person)}<div><b>${esc(name(person))}</b>
        ${people[person].uid ? '<small>' + label + 'ID：' + people[person].uid + '</small>' : ''}</div></div>`,
        btn('‹', isViewer ? 'guest-tools' : 'guest-seat', '', '', 'aria-label="返回连线操作"'), 'profile']
    }
    case 'guest-down':
      return ['确认要与 ' + name(i === VIEWER ? r : v.target ?? VIEWER) + '断开连线吗？',
        pairActions(i === VIEWER ? 'guest-tools' : 'guest-seat', '断开', 'guest-disconnect'), '', 'guest-down']
    case 'guest-result':
      return ['已断开连线', `<div class="guest-stats"><div><b>0</b>收获音浪</div><div><b>0</b>新增粉丝</div><div><b>${v.target}秒</b>连线时长</div></div>` +
        btn('关闭', 'close', '', 'pink wide'), '', 'guest-result']
    case 'room-confirm':
      return ['当前正在连线，是否退出直播间？', pairActions('close', '确认退出', 'room-confirm'), '', 'guest-down']
  }
}

function panelMarkup(i, data) {
  const [title, body, tools, type = 'default', tabs] = data
  const modal = ['replay', 'peer-mute', 'guest-down', 'stop', 'request-modal'].includes(type)
  const hideClose = ['incoming', 'replay', 'exit', 'stop', 'peer-mute', 'guest-down', 'guest-result', 'layout-preview', 'request-modal'].includes(type)
  return `<section class="sheet ${modal ? 'dialog' : ''}" data-screen="${type}" role="dialog" aria-label="${esc(title)}">
    <header>${tabs ? '<div class="panel-tabs">' + tabs + '</div>' : '<b>' + esc(title) + '</b>'}
    <div class="panel-actions">${tools ?? ''}${hideClose ? '' : btn('×', 'close', '', 'close-x', 'aria-label="关闭面板"')}</div></header>${body}</section>`
}

function render() {
  const s = game.state
  renderWalkthrough()
  postWorkspace(previewMessages.context)
  developerPanel.sync(edition.id, walkthrough)
  picker.innerHTML = DEVICES.map(i => `<button type="button" data-pick="${i}" aria-pressed="${i === selected}">${role(i)}</button>`).join('')
  root.querySelector('[data-deck="advance"]').disabled = !game.pending().length
  const pendingReply = s.kickoff ?? s.replay
  const remoteQueue = s.addInvite ? (s.addInvite.confirm ? [] : [s.addInvite.to]) : pendingReply?.targets.filter(h => EXTRAS.includes(h) && !pendingReply.accepted.includes(h)) ?? []
  const demoMarkup = (edition.advancedGuestPermissions && game.live(s.room) ? '<button type="button" data-deck="follow" aria-pressed="' + s.follows[s.room] + '">观众：' + (s.follows[s.room] ? '已关注' : '未关注') + '</button>' : '') +
    (edition.multi && game.inLink(0) ? '<button type="button" data-deck="away" aria-pressed="' + (0 in s.away) + '">' + (0 in s.away ? '恢复主播 A' : '模拟主播 A 暂离') + '</button>' : '') +
    remoteQueue.map(h => '<span class="remote-answer"><b>模拟主播 · ' + name(h) + '</b><button type="button" data-remote="' + h + ':yes">接受</button><button type="button" data-remote="' + h + ':no">拒绝</button></span>').join('') +
    (edition.multiApproval && s.pk?.mode === 'multi' ? (s.pk.members.filter(h => EXTRAS.includes(h)).slice(0, 1).map(h =>
      '<button type="button" data-remote-exit="' + h + '">模拟' + name(h) + '退出</button>').join('')) : '')
  if (demo.innerHTML !== demoMarkup) demo.innerHTML = demoMarkup
  const active = document.activeElement
  for (const i of DEVICES) {
    const tile = tiles.get(i)
    const data = sheet(i)
    const v = game.view(i)
    const backup = v.panel === 'exit' ? panelMarkup(i, pkPanel(i, true)) : ''
    const overlay = data ? `<div class="shade" data-dismiss></div>${backup ? '<div class="under-sheet" inert>' + backup + '</div><div class="sub-shade" data-dismiss></div>' : ''}${panelMarkup(i, data)}` : ''
    const html = `<div class="device-label"><b>${role(i)}${i !== VIEWER ? ' · ' + name(i) : ''}</b><span>${caption(i)}</span></div>
      <div class="phone"><div class="system-bar" aria-hidden="true"><span>14:39</span><span>▮▮ ▱</span></div>
      ${room(i)}${overlay}${s.toast[i] ? '<span class="toast" role="status">' + esc(s.toast[i].message) + '</span>' : ''}<span class="home-bar" aria-hidden="true"></span></div>`
    tile.el.classList.toggle('picked', i === selected)
    tile.el.classList.toggle('guided-focus', walkthrough.mode === 'guide' && !!walkthroughSteps(walkthrough.scene, walkthrough.layoutCount)[walkthrough.index]?.focus.includes(i))
    if (tile.html !== html) {
      const restoreFocus = tile.el.contains(active) ? { op: active.dataset.op, payload: active.dataset.value, search: active.name === 'search' } : null
      tile.el.innerHTML = html
      tile.html = html
      if (restoreFocus) {
        const e = restoreFocus.search ? tile.el.querySelector('[name="search"]') :
          [...tile.el.querySelectorAll('[data-op]:not([disabled])')].find(b => b.dataset.op === restoreFocus.op && b.dataset.value === restoreFocus.payload && !b.closest('[inert]'))
        const fallback = tile.el.querySelector('.sheet button:not([disabled])') ?? tile.el.querySelector('.room-controls button')
        ;(e ?? fallback)?.focus({ preventScroll: true })
      }
    }
  }
  updateClocks()
}

function updateClocks() {
  const t = game.now()
  for (const el of grid.querySelectorAll('[data-clock]')) {
    const kind = el.dataset.clock, at = Number(el.dataset.time)
    const seconds = Math.max(0, kind === 'guest-seconds' ? Math.ceil(game.guestInviteRemaining() / 1000) :
      kind === 'up' ? Math.floor((t - at) / 1000) : Math.ceil((at - t) / 1000))
    const value = kind === 'raw' ? String(seconds) : kind === 'seconds' || kind === 'guest-seconds' ? seconds + 's' :
      String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
    if (el.textContent !== value) el.textContent = value
  }
}

for (const i of DEVICES) {
  const el = document.createElement('section')
  el.className = 'device'
  el.setAttribute('aria-label', role(i))
  el.dataset.device = i
  grid.append(el)
  tiles.set(i, { el, html: '' })
}

function act(i, op, value) {
  const v = game.view(i)
  if (op === 'back-pk') v.panel = 'pk'
  else if (op === 'back-multi' && game.state.draft) v.panel = 'multi-setup'
  else if (op === 'viewer-more') v.panel = 'viewer-more'
  else if (op === 'guest-back') game.dispatch(i, 'open-link')
  else if (op === 'close' && v.panel === 'exit') v.panel = 'pk'
  else game.dispatch(i, op, value)
  render()
}

root.addEventListener('click', event => {
  const el = event.target
  const card = el.closest('[data-device]')
  const b = el.closest('button')
  if (el.matches('[data-dismiss]') && card) { act(Number(card.dataset.device), 'close'); return }
  if (!b || b.disabled) return
  if (b.dataset.edition) changeEdition(b.dataset.edition)
  else if (b.dataset.modePick) changeMode(b.dataset.modePick)
  else if (b.dataset.scenario) showBeat(editionWalkthroughs(edition.id).find(s => s.id === b.dataset.scenario), 0)
  else if (b.dataset.layoutCount) {
    const count = Number(b.dataset.layoutCount)
    if (walkthrough.mode !== 'guide' || walkthrough.scene?.id !== 'layouts' || walkthrough.busy || !layoutCounts.includes(count)) return
    const crossesThree = (count === 3) !== (walkthrough.layoutCount === 3)
    walkthrough.layoutCount = count
    if (crossesThree) { showBeat(walkthrough.scene, 0, false); return }
    game.dispatch(VIEWER, 'layout-demo', count)
    render()
  }
  else if (b.dataset.step) {
    const { scene, index } = walkthrough
    const target = b.dataset.step === 'replay' ? 0 : index + (b.dataset.step === 'prev' ? -1 : 1)
    showBeat(scene, target, b.dataset.step !== 'prev')
  } else if (b.dataset.pick !== undefined) {
    selected = Number(b.dataset.pick)
    render()
    picker.querySelector(`[data-pick="${selected}"]`)?.focus({ preventScroll: true })
  } else if (b.dataset.deck === 'advance') { game.advance(); render() }
  else if (b.dataset.deck === 'reset') { game.reset(); selected = 0; render() }
  else if (b.dataset.deck === 'follow') { game.dispatch(VIEWER, 'follow-demo'); render() }
  else if (b.dataset.deck === 'away') { game.dispatch(VIEWER, 'away-demo', 0); render() }
  else if (b.dataset.remote) { game.dispatch(VIEWER, 'remote-reply', b.dataset.remote); render() }
  else if (b.dataset.remoteExit) { game.dispatch(VIEWER, 'remote-exit', Number(b.dataset.remoteExit)); render() }
  else if (b.dataset.op && card) {
    const i = Number(card.dataset.device)
    const value = /^\d+$/.test(b.dataset.value) ? Number(b.dataset.value) : b.dataset.value
    const skip = b.dataset.op === 'peer-mute-confirm' && card.querySelector('[name="skipMute"]')?.checked
    act(i, b.dataset.op, skip || value)
  }
})
root.addEventListener('input', event => {
  const field = event.target
  if (field.name !== 'search') return
  const i = Number(field.closest('[data-device]').dataset.device)
  const v = game.view(i)
  v.query = field.value
})
root.addEventListener('submit', event => {
  if (!event.target.matches('[data-search-form]')) return
  event.preventDefault()
  act(Number(event.target.closest('[data-device]').dataset.device), 'search-submit')
})
root.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  const card = event.target.closest('[data-device]')
  if (card) { event.preventDefault(); act(Number(card.dataset.device), 'close') }
})

const linkedScene = editionWalkthroughs(edition.id).find(s => s.id === previewParams.get('scene'))
if (linkedScene) {
  const seats = Number(previewParams.get('seats'))
  if (linkedScene.id === 'layouts' && layoutCounts.includes(seats)) {
    walkthrough.scene = linkedScene
    walkthrough.layoutCount = seats
  }
  const step = Number(previewParams.get('step')) - 1
  const steps = walkthroughSteps(linkedScene, walkthrough.layoutCount)
  showBeat(linkedScene, Number.isInteger(step) && steps[step] ? step : 0, false)
} else render()
window.addEventListener('message', event => {
  if (!embedded || event.source !== window.parent || event.origin !== window.location.origin ||
      event.data?.type !== previewMessages.visibility || typeof event.data.visible !== 'boolean') return
  if (!event.data.visible) {
    if (walkthrough.busy) showBeat(walkthrough.scene, walkthrough.index, false)
    clockSource.pause()
  } else if (walkthrough.mode === 'free') {
    clockSource.resume()
  }
})
const timer = setInterval(() => { if (game.tick()) render(); else updateClocks() }, 150)
window.addEventListener('pagehide', e => { if (!e.persisted) clearInterval(timer) })
