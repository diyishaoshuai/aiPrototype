// 云鲸的多端视图：沿用直播间重构的房间、面板和指令名，保留云鲸头像、礼物和公屏。
import { giftArt } from './item-art.js'
import { scoreSplit } from './room-state.js'
import { VIEWER, EXTRAS, MATCH_WAIT, seatRows } from './link-core.js'
import { roomDock } from './room-dock.js'
import { chatLine } from './chat-input.js'
export const seats = {A:0,B:1,V:VIEWER}
export const side = i => i===0?'A':i===1?'B':i===VIEWER?'V':String.fromCharCode(65+i)
export function createRoomView(game,people,assets,esc,grid) {
const edition=game.edition
const statusBar=assets.stateBar()
const name=i=>esc(people[i]?.name??"")
const image=i=>assets.pic(people[i].photo)
const avatar=i=>assets.face(people[i].photo,9)
const points=i=>(game.state.points[i]||0).toLocaleString('zh-CN')
const role = i => i === VIEWER ? '观众端' : '主播 ' + (i === 0 ? 'A' : 'B')
const peer = i => 1 - i
const btn = (text, op, value = '', classes = '', attrs = '') =>
  `<button type="button" class="${classes}" data-op="${op}" data-value="${value}" ${attrs}>${text}</button>`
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
    ${voice ? avatar(who) : image(who)}${away ? '<span class="away-cover">主播暂时离开</span>' : ''}${interactive}
    ${flat ? '' : `<span class="feed-name">${name(who)}${guest?.muted || guest?.hostMuted ? ' · 静音' : ''}${competing && round.mode === 'multi' ? ' · '+points(who) : ''}</span>`}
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

function room(i, blocked) {
  const s = game.state, r = game.watch(i), isViewer = i === VIEWER
  const v = game.view(i)
  if (!game.watchable(r)) {
    const ended=isViewer?s.endedHost:r
    const info=isViewer? (s.viewerEnded&&ended!=null?name(ended)+' 已下播':'请选择直播间') :
      name(r)+' · 本场收到 '+(s.received[r]?.length||0)+' 笔礼物'
    return `<div class="offline"><strong>${isViewer && !s.viewerEnded ? '直播间列表' : '直播已结束'}</strong>
      <small>${info}</small>${isViewer?btn('进入直播间', 'rooms', '', 'pink'):btn('开始视频直播', 'start', '', 'pink')}</div>`
  }
  const phase = phaseFor(r), linked = phase !== 'single', focus = game.focus(r)
  const guestPlacement = game.guestPlacement(r)
  const toolbar = roomDock({
    viewer:isViewer, canLink:game.canApply(r), onMic:s.guest?.room===r,
    waiting:s.request===r, pending:s.request===i,
    draw:(op,content,label,cls)=>op==='host-more'?'':btn(content,op,'',cls,'aria-label="'+label+'" title="'+label+'"')
  })
  const roster = game.roster(), duoOther = roster.find(h => h !== r)
  const lineup = linked && roster.length === 2 ? videoTile(i, r, r) + videoTile(i, r, duoOther) : ''
  const mode = s.pk?.mode ?? s.result?.mode
  const stripe = (phase === 'pk' || phase === 'review') && mode !== 'multi'
  const timing = phase === 'pk' ? (mode === 'pair' ? 'PK' : modeTitle(mode)) + ' ' + clock(s.pk.end, 'down') :
    phase === 'review' ? 'PK结束 (' + clock(s.review.end, 'seconds') + ')' : '连线中 ' + clock(s.link?.since, 'up')
  const guest = guestPlacement ? `<div class="guest-slot">${videoTile(i, r, VIEWER)}</div>` : ''


  const last = phase === 'link' && s.result?.members.includes(r) ? btn('上场结果', 'last', '', 'last-badge') : ''
  const picture = !linked
    ? '<div class="solo-view">'+videoTile(i,r,r,true)+guest+'</div>'
    : roster.length > 2
      ? `<section class="collab multi-collab" aria-label="多人分屏"><div class="clockline" data-phase="${phase}">${timing}</div>${stripe ? '<div class="scores" style="--portion:'+scoreSplit(s.points[r],s.points[duoOther])+'%"><span>'+points(r)+'</span><span>'+points(duoOther)+'</span>' + (phase === 'review' ? '<b>'+esc(s.result.result)+'</b>' : '') + '</div>' : ''}${multiFeeds(i, r, focus)}${last}</section>`
    : focus == null
      ? `<section class="collab" aria-label="双人分屏"><div class="clockline" data-phase="${phase}">${timing}</div>
        ${stripe ? '<div class="scores"><span>'+points(r)+'</span><span>'+points(duoOther)+'</span>' + (phase === 'review' ? '<b>'+esc(s.result.result)+'</b>' : '') + '</div>' : ''}
        <div class="duo-frame">${lineup}${last}</div></section>`
      : `<section class="focus-view" aria-label="连线放大画面">${videoTile(i, r, focus)}<div class="focus-rail">${lineup}</div><span class="focus-clock">${timing}</span>${guest}${last}</section>`
  const head = isViewer
    ? (s.previousRoom !== null && game.watchable(s.previousRoom) ? btn('返回上个直播间', 'return-room', '', 'head-action') : btn('换房', 'rooms', '', 'head-action')) +
      btn('×', 'leave', '', 'head-action close-x', 'aria-label="退出直播间"')
    : btn('下播', 'open-stop', '', 'head-action close-x', 'aria-label="关闭直播间"')
  return `<div class="live-view"${blocked || v.addon ? ' inert' : ''}>${picture}
    <header class="identity">${avatar(r)}<span><b>${name(r)}</b><small>ID ${people[r].uid}</small></span></header>
    <span class="yj-goal"><b aria-label="亲吻">${giftArt('亲吻')}</b><span>${s.goals[r]||0}/12</span></span>
    <div class="head-actions">${head}</div>
    <div class="public-chat" aria-label="公屏"><span>${esc(s.messages[r]||'欢迎来到 '+people[r].name+' 的直播间')}</span>${(s.chats[r]||[]).slice(-2).map(m=>'<span>'+chatLine(m,esc)+'</span>').join('')}</div>
    <div role="group" class="room-controls yj-dock" aria-label="直播间操作">${toolbar}</div>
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
  const history = ''
  if (game.inLink(i)) {
    const title = members.length > 2 ? members.length + '人' + (stage === 'pk' ? 'PK中' : stage === 'review' ? 'PK结束' : '连线中') :
      '与' + name(members.find(h => h !== i)) + (stage === 'pk' ? 'PK中' : stage === 'review' ? 'PK结束' : '连线中')
    const modeChoice = s.kickoff ? rule(modeTitle(s.kickoff.mode), '等待对方确认', btn('查看进度', 'kickoff-status')) :
      stage === 'link' ? (members.length === 2 ? rule('常规PK', '2人 ｜ 时长' + s.duration[i] / 60_000 + '分钟', btn('邀请PK', 'start-pk', '', 'pink')) :
      rule('多人PK', '各自为战 ｜ 时长5分钟', btn(edition.multiApproval ? '邀请全员PK' : '选择参赛者', 'prepare-multi', 'multi', 'pink')) +
      (edition.team ? rule('组队PK', '分成2队PK ｜ 时长5分钟', btn('立即开始', 'prepare-multi', 'team', 'pink', 'aria-label="组队PK：立即开始"')) : '')) :
      rule(modeTitle(s.pk?.mode ?? s.result?.mode), stage === 'pk' ? '进行中' : '赛后阶段', !edition.replay || !(s.pk??s.result)?.members.includes(i) ? '' :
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
    return ['邀请连线', invitation, tools, 'requests', tabs]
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
    case 'replay': return ['邀请你来一局PK', '<p class="plain-status">'+name(s.replay.from)+' 邀请你再来一局 · '+clock(s.replay.expires,'seconds')+'</p>'+actions(btn('拒绝','replay-cancel'),btn('接受','replay-accept','','pink')), '', 'replay']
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
    case 'more-hosts':
      return ['寻找更多主播', (stage === 'pk' ? '<p class="empty">新主播加入会结束当前PK</p>' : '') + EXTRAS.filter(h => !game.inLink(h)).map(h => row(h, '模拟主播',
        s.addInvite?.to === h ? '<span class="muted-text" role="status">' + (s.addInvite.confirm ? '对方已接受，等待确认' : '等待对方响应…') + '</span>' : btn('邀请连线', 'add-host', h, 'pink', s.addInvite ? 'disabled' : ''))).join(''),
        btn('‹', 'back-pk', '', '', 'aria-label="返回PK面板"'), 'requests']
    case 'confirm-add-with-guests':
      return ['当前有观众正在连麦', '<p class="empty">加入' + name(v.target) + '后将进入多人连线。' +
        (stage === 'pk' ? '当前PK会结束，' : '') + '已上麦的观众将下麦，但不会退出直播间。</p>' +
        (s.addInvite.confirm.approved.includes(i) ? '<p class="empty" role="status">已确认，等待其他主播响应…</p>' :
          pairActions('add-guest-abort', '结束观众连麦并加入', 'add-guest-confirm')), '', 'request-modal']
    case 'exit':
      return ['退出连线', `<div class="option-stack">${btn('确认退出', 'unlink')}${btn('取消', 'back-pk')}</div>`, '', 'exit']
    case 'remove-host':
      return ['将「' + name(v.target) + '」移出连线', pairActions('close', '确定', 'remove-confirm'), '', 'request-modal']
    case 'stop':
      return [stage === 'pk' ? '当前处于PK状态，请选择操作' : stage === 'link' || stage === 'review' ? '当前处于连线状态，请选择操作' : '关播提示',
        `<div class="option-stack">${stage === 'pk' ? btn('断开PK', 'unlink') : ''}${btn('关闭直播间', 'stop')}${btn('再想想', 'close')}</div>`, '', 'stop']
    case 'last':
      if (s.result) return ['上场PK结果', '<div class="results"><b>'+esc(s.result.result)+'</b></div>' +
        s.result.members.map(h => row(h, h===r?'本房主播':'参赛主播', (s.result.scores[h]||0).toLocaleString()+' 分')).join('')]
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
    case 'viewer-more': {
      const link=game.canApply(r)&&s.request!==r&&s.guest?.room!==r
      return ['更多', (link?btn('连线', 'apply', '', 'tool-choice'):'')+btn('互动玩法', 'game', '', 'tool-choice')]
    }
    case 'requests': return guestBody(i)
    case 'guest-settings':
      return ['观众连线设置', btn('连线申请权限 ›', 'permissions', '', 'tool-choice') +
        '',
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
function renderPhone(i,display){
 const s=game.state
 const data = sheet(i)
    const v = game.view(i)
    const backup = v.panel === 'exit' ? panelMarkup(i, pkPanel(i, true)) : ''
    const overlay = data ? `<div class="shade" data-dismiss></div>${backup ? '<div class="under-sheet" inert>' + backup + '</div><div class="sub-shade" data-dismiss></div>' : ''}${panelMarkup(i, data)}` : ''
 return '<div class="yj-room">'+statusBar+room(i, !!data)+overlay+
  (s.toast[i]?'<span class="toast" role="status">'+esc(display(s.toast[i].message))+'</span>':'')+'<span class="home-bar"></span></div>'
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
return {renderPhone,caption,updateClocks}
}
