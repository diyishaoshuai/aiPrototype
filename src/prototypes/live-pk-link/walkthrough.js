import { EXTRAS, VIEWER, demoGuestIds } from './session.js'

const A = 0
const B = 1
const W = VIEWER
const guest2 = demoGuestIds[A][0]
const everyone = [A, B, W]
const send = (i, kind) => [i, 'send', kind]
const accept = [B, 'accept']
const anchor = [send(A, 'anchor'), accept]
const directPK = [send(A, 'pk'), accept]
const add = id => [[A, 'add-host', id], [W, 'remote-reply', id + ':yes']]
const advance = ['advance']
const close = i => [i, 'close']
const step = (title, note, focus, actions) => ({ title, note, focus, actions })

export const walkthroughs = [
  {
    id: 'anchor', name: '主播连线 → PK', steps: [
      step('邀请送达', '主播 A 显示「等待对方响应…」，主播 B 收到邀请；观众仍看单播。', [A, B], [[A, 'open-pk'], [A, 'pk-tab', 'anchor'], send(A, 'anchor')]),
      step('普通连线', '主播 B 接受后，主播 A 收到接受提示，三端同步分屏，尚未开打。', everyone, [accept]),
      step('发起双人 PK，等待确认', '主播 A 点「邀请PK」，主播 B 收到确认弹窗。等待时还是普通连线。', [A, B], [[A, 'start-pk']]),
      step('主播 B 接受才开打', '发起方不能撤回。对方接受才开打；拒绝或 10 秒未响应，都按拒绝处理，继续连线。', everyone, [[B, 'kickoff-accept']])
    ]
  },
  {
    id: 'guest', name: '观众上麦', seed: [...directPK, [A, 'permissions'], [A, 'permission', 'fansOnly'], close(A), [W, 'follow-demo']],
    steps: [
      step('非粉丝点连线', '当前房间仅接收粉丝申请；未关注的观众主动点连线会被拦截。', [W], [[W, 'apply']]),
      step('主播主动邀请', '仅粉丝限制针对主动申请；观众可在 10 秒内接受或拒绝本次邀请。', [A, W], [['elapse', 3_300], [A, 'open-link'], [A, 'guest-tab', 'invite'], [A, 'invite-viewer']]),
      step('第一位上麦，占用主播半屏内的区域', '本房主播的画面缩短，腾出的区域分成两格：一格是观众，另一格仍为空。对方主播画面和 PK 总高度不变。', everyone, [[W, 'guest-accept'], close(A)]),
      step('第二位上麦，填入同一侧空位', '从主播端「连线 → 邀请连线」模拟第二位观众上麦。两个麦位并排，不再挤压主播画面。', everyone, [[A, 'open-link'], [A, 'guest-tab', 'invite'], [A, 'join-demo-guest', guest2]]),
      step('请下麦，不影响另一位观众或 PK', '先移除模拟观众，再将第一位观众请下麦。两格都空后，主播画面恢复原高；观众仍留房，PK 继续。', everyone,
        [[A, 'guest-seat', guest2], [A, 'guest-down'], [A, 'guest-disconnect'], [A, 'guest-seat', W], [A, 'guest-down'], [A, 'guest-disconnect'], close(W)]),
      step('再次邀请，观众不应答', '可以等倒计时归零，也可以点「下一步」直接看超时结果。', [A, W],
        [[A, 'open-link'], [A, 'guest-tab', 'invite'], [A, 'invite-viewer']]),
      step('邀请超时，PK 继续', '观众端收起弹窗并留在原房。主播看到超时提示，恢复「邀请」，本局 PK 不受影响。', [A, W], [['guest-timeout']])
    ]
  },
  {
    id: 'guest-controls', name: '上麦后操作', seed: [[A, 'invite-viewer'], [W, 'guest-accept']],
    steps: [
      step('打开观众麦位操作', '本房主播点已上麦观众的小窗，可查看资料卡、静音或断开连线。', [A], [[A, 'guest-seat', W]]),
      step('查看观众资料卡', '显示观众头像、昵称和 ID，连麦保持。', [A], [[A, 'guest-profile']]),
      step('主播静音这位观众', '返回麦位菜单点「静音」；观众端收到提示，小窗保留并显示静音状态。', [A, W], [[A, 'guest-seat'], [A, 'guest-host-mute']]),
      step('解除主播静音', '只解除主播设置的静音，不会取消观众自行设置的静音。', [A, W], [[A, 'guest-host-mute']]),
      step('断开前先确认', '主播点「断开连线」后先确认；取消时观众继续连麦。', [A], [[A, 'guest-down']]),
      step('确认断开，只让观众下麦', '只释放这个麦位，观众留在直播间。标准版显示下麦结果；云麓版直接回直播画面。', [A, W], [[A, 'guest-disconnect']])
    ]
  },
  {
    id: 'fixed', name: '固定小窗', steps: [
      step('选择固定小窗', '主播从底栏「连线 → 连线设置 → 观众麦位布局」选择「固定小窗」。布局不影响申请。', [A],
        [[A, 'open-link'], [A, 'guest-settings'], [A, 'guest-layout'], [A, 'layout', 'fixed']]),
      step('应用布局，还没有人上麦', '左侧是主播画面，右列预留 5 个观众麦位。观众还没上麦，不显示真实头像或摄像头画面。', [A, W], [[A, 'save-guest-layout'], close(A)]),
      step('第一位观众上麦', '主播同意申请后，第一位观众占据右列第一个麦位，其他空位和主画面不跳动。', [A, W], [[W, 'apply'], [A, 'open-link'], [A, 'accept-viewer']])
    ]
  },
  {
    id: 'group', name: '多人组队', seed: [...anchor, ...add(EXTRAS[0]), close(A), close(B)],
    steps: [
      step('从哪里打开组队 PK', '已在三人普通连线中。主播点底栏「PK」，在「组队PK」一行找到「立即开始」。', [A], [[A, 'open-pk']]),
      step('进入分队页，还没开打', '默认按加入连线的席位顺序交替分队，三人时 2 比 1。两位主播看到同一份名单；观众仍看普通连线。', [A, B], [[A, 'prepare-multi', 'team']]),
      step('换队只动本人', '单人队的主播不能换走；两人队的主播可以换到另一队，名单在两台主播端同步。', [A, B], [[B, 'switch-team'], [A, 'switch-team']]),
      step('任一参赛主播可以发起开局', '主播 B 点「开始PK」，在本端确认后，三端同步队色、两队比分和倒计时。', everyone, [[B, 'start-multi'], [B, 'start-multi-confirm']])
    ]
  },
  {
    id: 'layouts', name: '3–9人布局', seed: [...anchor, close(A), close(B)],
    threeSteps: [
      step('三人默认就是一大两小', '每个房间默认把本房主播放在左侧大窗，另外两位在右侧。三人不用再点「对本房放大」。', everyone, []),
      step('全员统一看橙子的主画面', '发起者点橙子的小窗，选择「对全员放大」。三端都把橙子放进大窗，三个窗口的位置和大小不变。', everyone, [[A, 'peer-card', EXTRAS[0]], [A, 'toggle-focus', EXTRAS[0]]]),
      step('直接切换主画面', '点另一位主播的小窗，换成这位主播占大窗。仍是一大两小，不重新排版。', everyone, [[A, 'peer-card', B], [A, 'toggle-focus', B]]),
      step('各房恢复自己的主画面', '点当前大窗，选择「取消全员放大」。各房恢复本房主播在左侧，连线和计时继续。', everyone, [[A, 'peer-card', B], [A, 'toggle-focus', B]]),
      step('观众去橙子的直播间', '观众点橙子的画面打开资料卡，再点「去TA的直播间」。房间换了，还是同一场连线；橙子变成本房主播。', [W],
        [[W, 'peer-card', EXTRAS[0]], [W, 'visit', EXTRAS[0]]]),
      step('观众返回上个直播间', '点右上角「返回上个直播间」回到原房，三位主播仍在同一条连线。', [W], [[W, 'return-room']])
    ],
    steps: [
      step('选择人数看默认分屏', '点上方 3 至 9 人，三台手机同步预览；其余主播使用模拟席位。', everyone, []),
      step('本房放大', '主播 B 点自己的画面，选择「对本房放大」。主播 A 和在 A 房的观众仍看默认分屏。', [B, W], [[B, 'self-tools'], [B, 'toggle-local-focus']]),
      step('发起者对全员放大', '主播 A 点一位连线主播的画面，选择「对全员放大」。三端同时切成一大多小。', everyone, [[A, 'peer-card', EXTRAS[0]], [A, 'toggle-focus', EXTRAS[0]]]),
      step('切换放大对象', '从小窗点另一位主播，直接切换主画面，无需先取消当前放大。', everyone, [[A, 'peer-card', B], [A, 'toggle-focus', B]]),
      step('取消全员放大', '主播 A 点大画面并取消。A 房回默认分屏，B 房恢复自己先前的本房放大。', everyone, [[A, 'peer-card', B], [A, 'toggle-focus', B]]),
      step('取消本房放大', '主播 B 在大画面上点「取消本房放大」。三端都恢复对应人数的默认分屏，连线不中断。', everyone, [[B, 'self-tools'], [B, 'toggle-local-focus']])
    ]
  },
  {
    id: 'history', name: 'PK记录', steps: [
      step('先看本场胜负与比分', '从主播端「PK → PK记录」进入。双人对战一行看清比分；预置条目标记为演示样例。', [A], [[A, 'open-pk'], [A, 'pk-history']]),
      step('组队：队伍总分与个人得分分开', '我方始终在左，保留真实队色。点「查看明细」可逐个核对队员和个人得分。', [A], [[A, 'pk-history-detail', 'demo-2']]),
      step('多人：看自己的排名和全员得分', '各自为战显示个人得分排名。展开后能看到每位主播，包括同分并列的名次。', [A], [[A, 'pk-history-detail', 'demo-multi']])
    ]
  },
  {
    id: 'random', name: '随机匹配',
    steps: [
      step('匹配到对手', 'A 已等待 8 秒，B 加入匹配。两人收到同一轮确认，观众仍看原直播。', [A, B], [[A, 'open-pk'], [A, 'random-join'], ['elapse', 8000], [B, 'open-pk'], [B, 'random-join']]),
      step('A 接受，等待 B 确认', '只有 A 接受，不连线、不开局。', [A, B], [['elapse', 2000], [A, 'random-accept']]),
      step('B 拒绝，A 继续匹配', 'B 退出匹配。A 已等待 8 秒，加上确认的 4 秒，剩余 18 秒。', [A, B], [['elapse', 2000], [B, 'random-cancel']]),
      step('沿用原计时', '再过 3 秒，A 的剩余时间从 18 秒减到 15 秒，仍可取消匹配。', [A], [['elapse', 3000]]),
      step('再次匹配，重新确认', 'B 主动重新发起匹配。上一次的接受已失效，两人都需要重新选择。', [A, B], [[B, 'open-pk'], [B, 'random-join']]),
      step('双方接受才开打', '两位主播都接受后，主播和观众同步进入同一局 PK。', everyone, [[A, 'random-accept'], [B, 'random-accept']])
    ]
  },
  {
    id: 'review', name: 'PK 赛后 60 秒', seed: [...directPK, ['elapse', 292_000]],
    steps: [
      step('PK结束 · 赛后倒计时', '连线保留，旧局停止计分。此时可点「PK → 再来一局」，这里先演示不发邀请、等到期。', everyone, [['advance', '结束本局']]),
      step('60 秒到期 · 回到连线中', '比分、胜负和赛后倒计时收起，三端保持原来的分屏，显示「连线中」，不自动开下一局。', everyone,
        [['advance', '走完赛后60秒']]),
      step('可查看上场结果', '回到连线后，观众可以点「上场结果」回看，不需要重进直播间。', [W], [[W, 'last']])
    ]
  },
  {
    id: 'replay', name: '再来一局', seed: [...directPK, ['elapse', 292_000]],
    steps: [
      step('旧局还在进行', '从本局最后 8 秒开始，不用等完整对战。', everyone, []),
      step('约下一局，不提前停止旧局', '主播 A 发再来一局邀请，主播 B 可以接受或取消，旧局照常。', [A, B], [[A, 'open-pk'], [A, 'replay-send']]),
      step('旧局按时结算', '两端没有提前开新局；旧局先显示平局，原邀请仍可应答。', [A, W], [advance]),
      step('接受后立即开始新一局', '保留原来的主播和房间，不必重新连线，也不用再点开始。', everyone, [[B, 'replay-accept']]),
      step('赛后也能新发邀请', '第 2 局已结算。主播 B 在赛后发起「再来一局」，应答时间不超过赛后剩余时间。', [A, B], [advance, [B, 'open-pk'], [B, 'replay-send']]),
      step('赛后直接开下一局', '主播 A 接受，赛后倒计时立即结束。双方保持连线，直接进入第 3 局。', everyone, [[A, 'replay-accept']]),
      step('赛后查看上场结果', '快进新局和赛后，回普通连线；观众可以从当前房间打开上场结果。', [W], [['batch', [advance, advance], '快进到赛后'], [W, 'last']])
    ]
  },
  {
    id: 'recovery', name: '暂离与恢复', seed: directPK,
    steps: [
      step('主播暂离', '观众和另一位主播看到暂离占位，原 PK 不暂停。', [B, W], [[W, 'away-demo', A]]),
      step('恢复原对局', '几秒后主播返回，占位消失，还是同一局，倒计时继续。', everyone, [['elapse', 8_000], [W, 'away-demo', A]]),
      step('超时则回到当前直播', '再次模拟暂离并快进到超时：原连线解除，观众仍在原房。', everyone, [[W, 'away-demo', A], advance])
    ]
  }
]

const yunluGuest = {
  id: 'yunlu-guest', name: '单播观众语音连麦',
  steps: [
    step('主播主动邀请，观众不应答', '受邀弹窗显示 10 秒倒计时。可以等归零，或点「下一步」直接看超时结果。', [A, W],
      [[A, 'open-link'], [A, 'guest-tab', 'invite'], [A, 'invite-viewer']]),
    step('邀请超时，仍在原直播间', '观众端收起弹窗，不上麦、不退房；主播收到超时提示，可以再次邀请。', [A, W], [['guest-timeout']]),
    step('可直接发起连麦申请', '单播时观众直接点「连线」，不用主播先开启；默认由主播处理申请。', [A, W], [[W, 'apply'], [A, 'open-link'], [A, 'guest-tab', 'requests']]),
    step('查看申请审批设置', '到「连线设置 → 连线申请权限」可选「需要审批／无需审批」。本次演示保留需要审批。', [A], [[A, 'guest-settings'], [A, 'permissions']]),
    step('主播同意后，观众上麦', '主播在申请列表点「接受」，观众以语音上麦，不提供视频切换。', [A, W], [[A, 'open-link'], [A, 'accept-viewer']]),
    step('主播互连后结束观众连麦', '观众下麦后直接留在原房，不弹下麦结果；主播连线期间不再开放观众连麦。', everyone,
      [[A, 'open-pk'], [A, 'pk-tab', 'anchor'], send(A, 'anchor'), accept, close(A), close(B)])
  ]
}
const yunluMulti = {
  id: 'yunlu-multi', name: '各自为战 PK', seed: [...anchor, ...add(EXTRAS[0]), close(A), close(B)],
  steps: [
    step('一次邀请当前连线里的所有主播', '没有参赛者选择页。邀请同时发给所有同场主播，观众不参加。', [A, B], [[A, 'open-pk'], [A, 'prepare-multi', 'multi']]),
    step('有一人同意，还不开打', '主播 B 接受，仍需等橙子确认；任一人拒绝或 10 秒未响应都不开局。', [A, B], [[B, 'kickoff-accept']]),
    step('最后一人同意，全员同步开打', '模拟橙子接受，三位主播全部同意，进入同一场 PK。', everyone, [[A, 'kickoff-demo-reply', EXTRAS[0] + ':yes']]),
    step('任意主播退出，本局立即结束', '主播 B 退出后，剩余主播继续连线，同时可查看上场结果。', everyone, [[B, 'open-pk'], [B, 'open-exit'], [B, 'unlink']])
  ]
}

export function editionWalkthroughs(id) {
  if (id === 'ranlive') return walkthroughs.filter(s => ['anchor', 'random', 'review', 'replay'].includes(s.id))
  if (id === 'yunlu') return walkthroughs.flatMap(s => s.id === 'guest' ? [yunluGuest] :
    s.id === 'group' ? [yunluMulti] : ['fixed', 'history'].includes(s.id) ? [] : [s])
  return walkthroughs
}

export function applyWalkthroughAction(game, elapse, action) {
  const [who, op, value] = action
  if (who === 'advance') game.advance()
  else if (who === 'guest-timeout') game.advanceGuestInvite()
  else if (who === 'elapse') elapse(op)
  else if (who === 'batch') for (const item of op) applyWalkthroughAction(game, elapse, item)
  else game.dispatch(who, op, value)
}

export function walkthroughSteps(scene, count) {
  return (count === 3 ? scene?.threeSteps : null) ?? scene?.steps ?? []
}

export function createWalkthroughClock(wall = Date.now) {
  let elapsed = 0
  let started = null
  return {
    now: () => elapsed + (started === null ? 0 : wall() - started),
    reset() { elapsed = 0; started = null },
    elapse(ms) { elapsed += ms },
    resume() { if (started === null) started = wall() },
    pause() { if (started !== null) { elapsed += wall() - started; started = null } }
  }
}
