import { createSession, VIEWER, EXTRAS, demoGuestIds, PK_GUEST_LIMIT, GUEST_INVITE_TIMEOUT_TEXT } from './session.js'

const A = 0, B = 1, C = EXTRAS[0]
const anchor = id => '主播 ' + String.fromCharCode(65 + id)
const phaseName = { single: '单播', link: '普通连线', pk: 'PK 中', review: '赛后 60 秒' }
const action = (id, label, run) => ({ id, label, run })

export const demoSections = Object.freeze({
  'anchor-link': 'invite', 'fr-01': 'invite', 'fr-03': 'focus',
  'fr-04': 'audience', pk: 'kickoff', 'fr-05': 'kickoff', 'fr-06': 'random', 'fr-07': 'review'
})

export function createWorkbenchDemo(id, editionId, wall = Date.now) {
  // The same state machine as the full prototype, with its own clock and room.
  const model = createSession(id === 'random' ? wall : () => 100_000, editionId, wall)
  const d = model.dispatch
  let feedback = ''
  const connect = kind => { d(A, 'send', kind); d(B, 'accept') }
  const nextPK = () => d(A, 'start-pk')
  const advance = () => model.advance()
  const timeout = action('timeout', '快进到超时', advance)
  const takeover = () => model.roster().find(model.isCaller)
  const guestCount = () => model.guestSeats(A).length
  const { edition } = model
  const scenes = {
    invite: {
      title: '主播发起普通连线', init() {},
      state: () => ({
        description: '观察发送、接受或拒绝后，直播间是否进入分屏。',
        status: model.state.invite ? 'A 等待 B 响应；观众还在看单播。' : model.phase() === 'link' ? '双方已连线；不进入 PK。' : model.state.toast[A]?.message || '两位主播都在单播。',
        actions: model.state.invite ? [
          action('accept', 'B 接受连线', () => d(B, 'accept')),
          action('reject', 'B 拒绝', () => d(B, 'reject')), timeout
        ] : model.phase() === 'single' ? [action('send', 'A 邀请 B 连线', () => d(A, 'send', 'anchor'))] : []
      })
    },
    focus: {
      title: '全员放大权限接管',
      init() {
        if (edition.multi) { connect('anchor'); d(VIEWER, 'layout-demo', 4) }
      },
      state: () => {
        if (!edition.spotlight) return { available: false, status: '燃 Live 版不开放多人连线和全员放大。' }
        const owner = takeover()
        const focused = model.state.link?.focus
        return {
          description: '初始 A 发起，B、C、D 依次接通。用同一场连线观察权限交接。',
          layout: model.roster().length === 3 ? 'three' : 'grid',
          status: focused === C ? `${anchor(owner)} 已将 ${anchor(C)} 对全员放大。` :
            owner === B ? '主播 B（第 2 位接通）已接管全员放大权限。' : '当前只有主播 A 可对全员放大。',
          actions: owner === A ? [action('exit-a', '模拟 A 退出', () => d(A, 'unlink'))] : [
            action('focus-c', focused === C ? 'B 取消全员放大' : 'B 将 C 对全员放大', () => d(B, 'toggle-focus', C))
          ]
        }
      }
    },
    kickoff: {
      title: '连线中邀请 PK', init() { connect('anchor') },
      state: () => {
        const pending = model.state.kickoff
        return {
          description: '先有普通连线，B 同意后才开局；发起人没有取消入口。',
          status: pending ? `等待 B 确认（${Math.ceil((pending.expires - model.now()) / 1000)} 秒），此时仍为普通连线。` :
            model.phase() === 'pk' ? 'B 已接受，沿用原连线开启双人 PK。' : feedback || 'A 和 B 正在普通连线。',
          actions: pending ? [
            action('accept', 'B 接受 PK', () => d(B, 'kickoff-accept')),
            action('reject', 'B 拒绝', () => { d(B, 'kickoff-reject'); feedback = '对方拒绝，保持原普通连线。' }),
            action('timeout', '快进 10 秒', () => { advance(); feedback = '10 秒未应答按拒绝处理，保持原普通连线。' })
          ] : model.phase() === 'link' ? [action('request', 'A 邀请 B 打 PK', () => { feedback = ''; nextPK() })] : []
        }
      }
    },
    audience: {
      title: '观众上麦与麦位',
      init() {
        if (edition.pkMic) connect('pk')
      },
      state: () => {
        if (!edition.spectatorMic) return { available: false, status: '燃 Live 版不开放观众上麦。' }
        const count = guestCount()
        const solo = !edition.pkMic
        const linked = model.inLink(A)
        const actions = []
        const remaining = model.guestInviteRemaining()
        if (model.state.request === A) actions.push(action('approve', 'A 同意上麦', () => d(A, 'accept-viewer')))
        else if (model.state.guestInvite) actions.push(
          action('accept', '观众接受邀请', () => d(VIEWER, 'guest-accept')),
          action('reject', '观众拒绝邀请', () => d(VIEWER, 'guest-reject')),
          action('timeout', '快进到邀请超时', model.advanceGuestInvite)
        )
        else if (!model.state.guest && (!solo || !linked)) {
          actions.push(action('apply', '观众申请上麦', () => d(VIEWER, 'apply')))
          actions.push(action('invite', 'A 邀请观众', () => d(A, 'invite-viewer')))
        }
        if (count && solo) actions.push(action('link-host', 'A 与 B 建立主播连线', () => connect('anchor')))
        if (count && !solo) actions.push(action('other-guest', count === PK_GUEST_LIMIT ? '尝试让第 3 位上麦' : '让第 2 位观众上麦',
          () => d(A, 'join-demo-guest', demoGuestIds[A].find(guest => !model.guest(guest)))))
        return {
          description: solo ? '单播可直接申请语音连麦，不用主播先开启；主播连线后，观众下麦但不退房。' :
            `双人 PK 中，每房最多 ${PK_GUEST_LIMIT} 位观众。只占所属主播的半屏，不新增一整排。`,
          status: solo && linked ? '主播连线已开始，观众已下麦，仍留在直播间。' :
            model.state.request === A ? '观众申请已送达，等待主播审批。' : model.state.guestInvite ? '主播显示「已邀请」，等待观众应答。' :
              model.state.toast[A]?.message === GUEST_INVITE_TIMEOUT_TEXT ? '邀请已结束，观众留在原直播间。主播恢复「邀请」，收到「' + GUEST_INVITE_TIMEOUT_TEXT + '」。' :
              model.state.toast[A]?.message.endsWith('未接受连线邀请') ? '观众已拒绝，本次邀请结束，直播状态不变。' :
              model.state.toast[A]?.message === '观众麦位已满' ? '本房麦位已满，第 3 位未上麦，PK 继续。' :
                count ? (solo ? '观众已语音上麦。' : `A 房已上麦 ${count} / ${PK_GUEST_LIMIT}，PK 状态不变。`) :
                  (solo ? '单播中，观众可发起语音连麦。' : '双人 PK 进行中，当前没有观众上麦。'),
          guestCount: count,
          countdown: remaining === null ? null : Math.ceil(remaining / 1000),
          actions
        }
      }
    },
    random: {
      title: '随机 PK 双方确认', init() {},
      state: () => {
        const match = model.state.match
        const pk = model.phase() === 'pk'
        const waiting = [A, B].find(h => h in model.state.queueAt)
        const deadline = match?.expires ?? model.state.queueAt[waiting]
        const unconfirmed = [A, B].filter(h => !match?.accepted.includes(h))
        return {
          description: '双方接受才开局。试试 A 确认、B 拒绝，观察 A 的匹配时间。',
          countdown: deadline == null ? null : Math.max(0, Math.ceil((deadline - model.now()) / 1000)),
          countdownLabel: match ? '确认剩余' : '匹配剩余',
          status: pk ? '双方已确认，双人 PK 开始。' : match ?
            `已匹配：${match.accepted.length} / 2 位主播确认。` : waiting != null ?
            `${anchor(1 - waiting)} 已退出，${anchor(waiting)} 按原计时继续匹配。` :
            model.state.toast[A]?.message || model.state.toast[B]?.message || '两位主播尚未开始匹配。',
          actions: pk ? [] : match ? [
            ...unconfirmed.map(host => action('accept-' + host, anchor(host) + '确认', () => d(host, 'random-accept', match.id))),
            ...unconfirmed.map(host => action(host === B ? 'decline' : 'decline-a', anchor(host) + '拒绝', () => d(host, 'random-cancel', match.id)))
          ] : waiting != null ? [
            action('rejoin', anchor(1 - waiting) + '重新匹配', () => d(1 - waiting, 'random-join')),
            action('cancel', anchor(waiting) + '取消匹配', () => d(waiting, 'random-cancel', deadline)),
            timeout
          ] : [action('match', 'A、B 加入匹配', () => { d(A, 'random-join'); d(B, 'random-join') })]
        }
      }
    },
    review: {
      title: '赛后与上场结果', init() { connect('pk') },
      state: () => {
        const phase = model.phase()
        const hasLast = phase === 'link' && !!model.state.result
        const pendingNext = !!model.state.kickoff
        if (phase === 'review') {
          const waiting = !!model.state.replay
          return {
            description: 'PK 已结算，连线保留。赛后可直接发起「再来一局」，邀请最晚在倒计时归零时失效。',
            status: waiting ? '等待 B 应答，赛后倒计时继续。' : feedback || '本局停止计分，两位主播可直接约下一局。',
            actions: [
              ...(waiting ? [
                action('replay-accept', 'B 接受并开局', () => d(B, 'replay-accept')),
                action('replay-reject', 'B 拒绝', () => { d(B, 'replay-cancel'); feedback = 'B 已拒绝，赛后倒计时继续，仍可再次邀请。' })
              ] : [action('replay-send', 'A 邀请再来一局', () => d(A, 'replay-send'))]),
              action('review-end', '快进到赛后结束', advance)
            ]
          }
        }
        return {
          description: '赛后最长 60 秒。回到普通连线后才能查看「上场结果」，下一局正式开始时隐藏。',
          status: hasLast ? (pendingNext ? '下一局等待确认，「上场结果」仍可看。' : '已回到普通连线，可查看上场结果。') :
              model.state.seq > 1 ? '下一局正式开始，「上场结果」入口已隐藏。' : '当前 PK 进行中，未显示赛后结果。',
          result: model.view(VIEWER).panel === 'last' && hasLast ? model.state.result.result : null,
          actions: phase === 'pk' ? (model.state.seq === 1 ? [action('settle', '快进到 PK 结束', advance)] : []) :
              hasLast ? [action('last', '观众查看上场结果', () => d(VIEWER, 'last')),
                pendingNext ? action('next-accept', 'B 接受并开启下一局', () => d(B, 'kickoff-accept')) :
                  action('next-request', 'A 发起下一局邀请', nextPK)] : []
        }
      }
    }
  }
  const scene = scenes[id]
  if (!scene) return null
  function reset() { model.reset(); feedback = ''; scene.init() }
  function tiles() {
    const roster = model.roster()
    const focus = model.state.link?.focus
    const ids = roster.length === 3 && focus != null ? [focus, ...roster.filter(i => i !== focus)] : roster
    return (ids.length ? ids : id === 'audience' && !edition.pkMic ? [A] : [A, B]).map(i => ({
      id: i, label: anchor(i), owner: id === 'focus' && model.isCaller(i),
      large: id === 'focus' && ids.length === 3 && i === ids[0],
      guests: id === 'audience' ? model.guestSeats(i).map((_, index) => '观众 ' + (index + 1)) : []
    }))
  }
  reset()
  return {
    getSnapshot() {
      model.tick()
      const state = scene.state()
      const phase = model.phase()
      return {
        title: scene.title, phase: phaseName[phase], phaseId: phase, available: state.available !== false,
        description: state.description, status: state.status, layout: state.layout ?? 'grid',
        result: state.result, countdown: state.countdown ?? null, countdownLabel: state.countdownLabel,
        tiles: state.available === false ? [] : tiles(),
        actions: (state.actions ?? []).map(({ id, label }) => ({ id, label }))
      }
    },
    dispatch(id) { model.tick(); scene.state().actions?.find(item => item.id === id)?.run() },
    reset
  }
}
