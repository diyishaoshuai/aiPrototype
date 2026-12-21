const $ = selector => document.querySelector(selector)
const banner = $('#banner')
const area = $('.bounds')
const chat = $('.chat')
const handle = $('.handle')
const hint = $('#hint')
const fullHint = hint.textContent
const fullLabel = banner.getAttribute('aria-label')
const FOLD_DISTANCE = 20
const DRAG_DISTANCE = 8
const guide = $('.guide')
const status = $('#status')
const toast = $('#toast')
const tabs = [...document.querySelectorAll('.tabs button')]
const menu = [...document.querySelectorAll('[data-scene]')]
let pinned = false
let activeNote = 'start'
function explain(key) {
  activeNote = key
  if (!pinned) describe(key)
}
const chapters = ['gestures', 'limits', 'checks']
const notes = {
  home: [
    'FR-06', '首页与频道',
    ['顶部导航', '搜索框右侧为历史记录和开播入口。频道横排，选中项加粗并在右下角显示粉色弧线。', '内容顺序', '推荐页先展示横幅，再展示双列主播卡片。底部固定直播、发现、开播、消息、我的。'],
    ['滚动范围', '滚动卡片列表时，搜索栏、频道和底部导航留在原位，横幅随列表上移。', '运营内容', '横幅按运营配置显示，没有投放时列表上移。原型只模拟频道和进房。'],
    ['AC-11 · 频道切换', '点击「热门」再回到「推荐」，核对高亮、列表与横幅。', 'AC-12 · 滚动', '滚至列表底部，最后一行不被导航遮住。']
  ],
  cards: [
    'FR-07', '主播卡片与标识',
    ['左下两行', '第一行是等级图标、等级数字和城市，第二行是主播昵称，右下角显示人数。', '状态与进房', '正在 PK 的主播在右上角显示「PK 对抗」。点击整张卡片，直播间切换至该主播。'],
    ['长昵称', '昵称单行省略，优先留出完整人数。城市按已有隐私状态展示，不补造位置。', '不同房间', '切换时更新主播信息，清除上个房间的活动位置和收起状态。'],
    ['AC-13 · 标签', '对比普通卡、PK 卡和长昵称卡，核对图标在前、数字在后。', 'AC-14 · 联动', '点不同主播，核对两端头像、昵称、等级和人数。PK 标签仅演示样式。']
  ],
  room: [
    'FR-08', '顶部资料与榜单',
    ['主播与观众', '左侧为主播头像、昵称、等级标识和关注按钮；右侧为观众头像、在线人数和退出按钮。', '第二排', '左侧为热力榜，中央轮播主播日榜和用户日榜，右侧显示公会。点中间可手动切换。'],
    ['空间不足', '昵称和公会名过长时单行省略，退出入口和关注按钮保持可见。', '展示范围', '首页与直播间的主播等级一致，未加入公会时不显示公会入口。'],
    ['AC-15 · 顶部布局', '切换长昵称主播，确认头像、人数和退出不重叠。', 'AC-16 · 返回首页', '点右上角退出，左侧列表保留频道和浏览位置。']
  ],
  public: [
    'FR-09', '公屏与操作栏',
    ['发言和送礼', '公屏左上方展示送礼连击。发言依次为等级图标、数字、昵称、正文；进房和送礼消息分行。', '活动位与操作栏', '右侧展示可拖拽的活动入口。底栏依次为输入、连麦、消息、更多和礼物。'],
    ['弹幕避让', '公屏保留整块安全区，拖到这里松手会回到右侧。', '演示边界', '只演示布局和手势，不会发言、关注、充值或赠礼。'],
    ['AC-17 · 消息', '长消息自然换行，不挤入活动区或底部操作栏。', 'AC-18 · 联合验收', '把活动入口拖到左下公屏后松手，确认靠右展开。向外拖可收起。']
  ],

  start: [
    'FR-01', '默认展示',
    ['初始位置', '进入直播间时，Banner 靠右下方显示，与底部操作栏及右边界保持 8 个逻辑像素的间距。', '展示范围', '仅对原本能看到 Banner 的用户生效。不会遮住弹幕区。'],
    ['画面边界', '避开顶部主播信息和底部操作栏，空间不足时暂时隐藏。', '房间切换', '切房或重新进房后恢复默认位置。'],
    ['AC-01 · 默认位置', '检查 Banner 完整露出，不遮挡底部按钮。', 'AC-06 · 重新进房', '拖动后点「恢复默认位置」，模拟重新进房。']
  ],
  move: [
    'FR-02', '跟手拖拽',
    ['拖动判定', '从按下点移动达到 8 个逻辑像素即跟手移动，无需长按。', '活动范围', '可上下、左右或斜向移动。虚线标出活动范围和中线，仅供演示。'],
    ['边界处理', '可拖过弹幕区但不能停在其中。到达顶部或底部后停止纵向移动。', '手势中断', '切到后台或取消手势时，回到拖动前的停靠位置。'],
    ['AC-04 · 上下限位', '向上或向下拖到底，确认不遮挡主播信息和底部操作栏。', 'AC-05 · 手势冲突', '从画面其他位置滑过 Banner，不会带动它。']
  ],
  dock: [
    'FR-03', '松手吸附',
    ['弹幕区优先', '松手时，Banner 或它的左侧停靠位置与弹幕区重叠，就回到同高度的右侧，不收起。', '普通吸附', '其他位置按 Banner 中心就近贴左或贴右。正好在中线时回原侧。'],
    ['同一直播间', '从活动返回或轮播切换时，保持当前停靠位置。', '区域变化', '保留停靠侧，超出可用区域时就近收回。'],
    ['AC-03 · 同侧与跨侧', '沿右侧上移到弹幕上方，再拖到左半区松手，核对高度和停靠侧。', 'AC-08 · 避开弹幕', '拖到左下方压住弹幕，向外拖再松手，仍应在右侧展开。']
  ],
  fold: [
    'FR-05', '贴边收起与展开',
    ['向外拖收起', '到达左边或右边后，再向外拖 20 个逻辑像素并松手，边缘只留竖排「活动」。', '恢复展示', '轻触标签或向内拖动即可原位展开。再次轻触完整 Banner 才打开活动。'],
    ['避让优先', '在弹幕区松手时优先回到右侧，不收起。', '撤销收起', '松手前往回拉到阈值内，按普通吸附处理；若手势中断，恢复原状。'],
    ['AC-09 · 左右收起', '在右侧向右拖，或移至弹幕上方的左侧再向左拖，核对竖排标签。', 'AC-10 · 恢复', '分别点击标签和向内拖动，确认展开位置不变且不跳转。']
  ],
  tap: [
    'FR-02', '点击与防误触',
    ['轻触打开', '移动始终不足 8 个逻辑像素并在 Banner 内松手，只打开一次原活动。', '演示反馈', '原型只提示已模拟打开活动，不跳转真实页面。'],
    ['防止误触', '进入拖拽后即使回到按下点也不触发点击。手势中断或在入口外松手不打开活动。', '入口下线', '活动下线立即取消手势，不保留隐藏点击区。'],
    ['AC-02 · 临界距离', '从中心移动 7 个逻辑像素后松手应触发点击，移动 8 个则只吸附。', 'AC-06 · 保留位置', '拖至左侧，吸附完成后点一次，检查位置不变。']
  ]
}
let scene = 'start'
let tab = 0
let dock = { side:'right', y:null }
let gesture = null
let toastTimer
let animation

function describe(next = scene, index = tab) {
  const changed = next !== scene || index !== tab
  root.dataset.section = next
  scene = next
  tab = index
  const [ref, title, ...groups] = notes[scene]
  $('#ref').textContent = ref
  $('#topic').textContent = title
  for (const item of menu) {
    if (item.dataset.scene === scene) item.setAttribute('aria-current','step')
    else item.removeAttribute('aria-current')
  }
  tabs.forEach((btn,i) => btn.setAttribute('aria-pressed', i === tab))
  const [a,b,c,d] = groups[tab]
  $('#notes').replaceChildren(...[[a,b],[c,d]].map(([heading,text]) => {
    const p = document.createElement('p')
    const strong = document.createElement('b')
    strong.textContent = heading
    p.append(strong,text)
    return p
  }))
  if (changed) {
    $('.spec .contents').scrollTop = 0
    // 只在目录内部跟随当前项，不带动演示画布和外层页面。
    const list = $('.catalog .contents')
    const item = list.querySelector('[aria-current]').getBoundingClientRect()
    const frame = list.getBoundingClientRect()
    if (item.top < frame.top) list.scrollTop += item.top - frame.top
    else if (item.bottom > frame.bottom) list.scrollTop += item.bottom - frame.bottom
  }
  guide.hidden = !gesture?.moving && scene !== 'move'
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (n,max) => Math.max(0,Math.min(n,max))
const sideLabel = side => side === 'left' ? '左侧' : '右侧'
function limits() {
  const zone = area.getBoundingClientRect()
  const rect = banner.getBoundingClientRect()
  const text = chat.getBoundingClientRect()
  return {
    x:zone.width - rect.width, y:zone.height - rect.height,
    // 将弹幕容器按 Banner 的宽高向左、上扩展，后续只需判断 Banner 左上角。
    hitsChat:(x,y) => x > text.left - zone.left - rect.width && x < text.right - zone.left &&
      y > text.top - zone.top - rect.height && y < text.bottom - zone.top
  }
}
function position(x,y) {
  banner.style.transform = 'translate(' + x + 'px,' + y + 'px)'
}
function settle(animate = false) {
  animation?.cancel()
  if (!area.getClientRects().length) return
  const max = limits()
  banner.style.visibility = max.x < 0 || max.y < 0 ? 'hidden' : ''
  if (max.x < 0 || max.y < 0) return
  const before = banner.style.transform
  if (dock.y !== null) dock.y = clamp(dock.y,max.y)
  const y = dock.y ?? max.y
  if (dock.side === 'left' && max.hitsChat(0,y)) dock.side = 'right'
  const right = dock.side === 'right'
  if (dock.folded) {
    banner.dataset.fold = dock.side
    // 整张卡片移出直播画面，只露出紧邻卡片内侧的竖排标签。
    const width = banner.getBoundingClientRect().width
    const gap = area.getBoundingClientRect().left - $('.room').getBoundingClientRect().left
    position(right ? max.x + width + gap : -width - gap, y)
  } else {
    delete banner.dataset.fold
    position(right ? max.x : 0,y)
  }
  banner.setAttribute('aria-label',dock.folded ? '活动，点击或向内拖动展开' : fullLabel)
  hint.textContent = dock.folded ? '点击「活动」或向内拖动，展开 Banner' : fullHint
  if (animate && !reduced.matches && before !== banner.style.transform) {
    animation = banner.animate([{transform:before},{transform:banner.style.transform}],
      {duration:200,easing:'cubic-bezier(.2,.7,.25,1)'})
  }
}
function reset() {
  const selected = $('.cards [data-host="'+current+'"]')
  if (selected) selected.setAttribute('aria-pressed',true)
  $('.live-phone').classList.remove('empty')
  $('.vacant').hidden=true
  $('.room').inert=false
  stopDemo()
  route = ''
  step = 0
  follow()
  renderGuide()
  cancel()
  dock = { side:'right', y:null }
  toast.hidden = true
  status.textContent = '右侧 · 默认位置'
  tab = 0
  explain('start')
  settle()
}
function tap() {
  if (dock.folded) {
    dock.folded = false
    settle(true)
    explain('fold')
    status.textContent = sideLabel(dock.side) + ' · 已展开'
    return
  }
  explain('tap')
  status.textContent = sideLabel(dock.side) + ' · 触发点击'
  clearTimeout(toastTimer)
  toast.hidden = false
  toastTimer = setTimeout(() => { toast.hidden = true },1400)
}

function begin(event) {
  const rect = banner.getBoundingClientRect()
  const zone = area.getBoundingClientRect()
  animation?.cancel()
  const x = rect.left - zone.left, y = rect.top - zone.top
  position(x,y)
  gesture = { id:event.pointerId, startX:event.clientX, startY:event.clientY,
    x,y, max:limits(), moving:false }
  if (event.pointerId !== -1) banner.setPointerCapture(event.pointerId)
  toast.hidden = true
}
banner.addEventListener('pointerdown',event => {
  if (!event.isPrimary || event.button !== 0) return
  // 保持画布不动，直接在指针此刻的位置接手，不改变手机的尺寸。
  if (busy || playing) {
    if (gesture?.id === -1) release()
    stopDemo()
    renderGuide()
  }
  if (!gesture) begin(event)
})

function move(event) {
  const g = gesture
  if (!g || event.pointerId !== g.id) return
  const dx = event.clientX - g.startX, dy = event.clientY - g.startY
  if (!g.moving && Math.hypot(dx,dy) < DRAG_DISTANCE) return
  if (dock.folded) {
    g.moving = true
    g.open = (dock.side === 'right' ? -dx : dx) >= DRAG_DISTANCE
    status.textContent = g.open ? '松手展开' : '保持收起'
    return
  }
  if (!g.moving) {
    g.moving = true
    banner.classList.add('dragging')
    guide.hidden = false
    explain('move')
  }
  const raw = g.x + dx
  const x = clamp(raw,g.max.x)
  g.top = clamp(g.y + dy,g.max.y)
  const delta = x - g.max.x / 2
  g.target = delta === 0 ? dock.side : delta < 0 ? 'left' : 'right'
  g.avoid = g.max.hitsChat(x,g.top) || (g.target === 'left' && g.max.hitsChat(0,g.top))
  if (g.avoid) g.target = 'right'
  const overflow = raw - x
  g.folded = !g.avoid && Math.abs(overflow) >= FOLD_DISTANCE
  position(x + (g.avoid ? 0 : Math.sign(overflow)*Math.min(Math.abs(overflow),FOLD_DISTANCE)),g.top)
  status.textContent = g.avoid ? '避开弹幕 · 靠右' : g.folded ? '松手收起' : '松手将贴至' + sideLabel(g.target)
}

function release() {
  const id = gesture.id
  gesture = null
  banner.classList.remove('dragging')
  guide.hidden = true
  if (id !== -1 && banner.hasPointerCapture(id)) banner.releasePointerCapture(id)
}
function cancel() {
  if (!gesture) return
  release()
  settle()
  explain(dock.folded ? 'fold' : 'dock')
  status.textContent = '已取消 · 恢复原位'
}
banner.addEventListener('pointermove',move)
function finish(event) {
  if (event.pointerId !== gesture?.id) return
  move(event)
  const g = gesture
  release()
  if (!g.moving) {
    const r = (dock.folded ? handle : banner).getBoundingClientRect()
    if (event.clientX >= r.left && event.clientX <= r.right &&
        event.clientY >= r.top && event.clientY <= r.bottom) tap()
    else settle(true)
  } else if (dock.folded) {
    if (g.open) tap()
    else status.textContent = sideLabel(dock.side) + ' · 已收起'
  } else {
    dock = {side:g.target, y:g.top, folded:g.folded}
    settle(true)
    explain(dock.folded ? 'fold' : 'dock')
    status.textContent = g.avoid ? '避开弹幕 · 已靠右' :
      sideLabel(dock.side) + (dock.folded ? ' · 已收起' : ' · 已吸附')
  }
}
banner.addEventListener('pointerup',finish)
// 触摸和鼠标已在松手时判定，只响应额外的键盘或辅助技术激活。
banner.addEventListener('click',event => {
  if (event.detail === 0 && !event.pointerType && !gesture) tap()
})
banner.addEventListener('contextmenu',event => event.preventDefault())
for (const type of ['pointercancel','lostpointercapture']) {
  banner.addEventListener(type,event => { if (event.pointerId === gesture?.id) cancel() })
}
// 起始停靠状态用于直接跳步；手势路径为可拖范围的比例，偏移量为逻辑像素。
const bottom = { side:'right', height:1 }
const right = { side:'right', height:.36 }
const left = { side:'left', height:.36 }
const scenes = {
  snap: ['左右吸附', [
    [bottom, 'move', '沿右侧向上拖', '松手后保留新高度，仍靠右显示。', [[.89,.36]]],
    [right, 'dock', '拖过中线', '中心进入左半区，松手贴左。', [[.26,.36]]],
    [left, 'dock', '回到右侧', '在右半区松手，水平吸附到右侧。', [[.73,.56]]]
  ]],
  chat: ['弹幕避让', [
    [bottom, 'dock', '放到弹幕上', '即使已过中线，也会在松手高度靠右展开。', [[.16,.91]]],
    [bottom, 'dock', '在弹幕区向左拖出边缘', '避让优先，不会收成左侧标签。', [[0,.94,-26]]],
    [bottom, 'dock', '经过弹幕再向上拖', '离开弹幕区再松手，可以正常贴左。', [[.19,.93],[.15,.36]]]
  ]],
  fold: ['收起与展开', [
    [bottom, 'fold', '向右拖出边缘', '越过停靠线 20 个逻辑像素，只留竖排「活动」。', [[1,1,26]]],
    [{...bottom,folded:true}, 'fold', '轻触右侧标签', '只展开，不进入活动。', []],
    [bottom, 'fold', '移到弹幕上方，再向左收起', '同一次拖动也可以直接收起到另一侧。', [[1,.36],[0,.36,-26]]],
    [{...left,folded:true}, 'fold', '向内拖出左侧标签', '回到原侧、原高度，保持展开。', [[0,.36,32]]]
  ]],
  tap: ['点击与防误触', [
    [right, 'tap', '轻触 Banner', '轻触完整入口，模拟打开活动一次。', []],
    [right, 'tap', '拖动后回到起点', '即使回到原位，也不触发点击。', [[.42,.42],[1,.36]]],
    [right, 'tap', '达到拖动临界距离', '移动 8 个逻辑像素，松手只吸附。', [[1,.36,-8]]]
  ]],
  limits: ['边界与中断', [
    [right, 'move', '上移到顶部', '不遮挡主播信息。', [[1,0,0,-24]]],
    [{...right,height:0}, 'move', '下移到底部', '不遮挡操作栏，不触发收起。', [[1,1,0,24]]],
    [bottom, 'move', '拖动中被打断', '取消本次拖动，恢复原位置。', [[.24,.35]], true]
  ]]
}
const root = $('main')
const finger = $('#finger')
const names = Object.keys(scenes)
const btn = action => $('[data-step="'+action+'"]')
let route = '', step = 0, run = 0, playing = false, busy = false
function follow() {
  pinned = false
  $('#follow').hidden = true
  describe(activeNote,0)
}
function renderGuide() {
  const free = root.dataset.mode === 'free'
  $('#demo-guide').hidden = free
  document.querySelectorAll('[data-mode-pick]').forEach(el => el.setAttribute('aria-pressed',el.dataset.modePick === root.dataset.mode))
  for (const el of $('#scenarios').children) el.setAttribute('aria-pressed',el.dataset.scenario === route)
  const list = scenes[route]?.[1] ?? []
  $('#step-count').textContent = route ? (step+1)+' / '+list.length : '选演示'
  $('#step-title').textContent = list[step]?.[2] ?? '点击首页卡片切换主播'
  $('#step-note').textContent = list[step]?.[3] ?? '直播间可拖动活动入口，也可选上方场景演示。'
  btn('prev').disabled = !route || !step
  btn('next').disabled = !route || step === list.length-1
  btn('replay').disabled = !route
  btn('auto').textContent = playing ? '暂停' : '连续播放'
}
function stopDemo() {
  ++run
  playing = busy = false
  finger.hidden = true
  finger.classList.remove('pressed')
  chat.classList.remove('protected')
  if (gesture?.id === -1) cancel()
}
function switchMode(mode) {
  if (gesture?.id === -1 && gesture.moving) {
    const g = gesture
    release()
    if (!dock.folded) dock = {side:g.target,y:g.top,folded:g.folded}
    settle()
    status.textContent = sideLabel(dock.side) + (dock.folded ? ' · 已收起' : ' · 已吸附')
  }
  stopDemo()
  root.dataset.mode = mode
  renderGuide()
  if (mode === 'guide' && route) show(route,step,false)
}

// 用相同的按下、移动、释放判定执行演示，坐标只相对当前手机画面计算。
function cursor(x,y) {
  const r = root.getBoundingClientRect()
  finger.style.transform = 'translate('+(x-r.left)+'px,'+(y-r.top)+'px)'
}
const wait = ms => new Promise(resolve => setTimeout(resolve,ms))
async function glide(id,from,to,onMove,duration) {
  if (reduced.matches) duration = 1
  const start = performance.now()
  let t = 0
  while (t < 1) {
    const now = await new Promise(requestAnimationFrame)
    if (id !== run) return
    t = Math.max(0,Math.min(1,(now-start)/duration))
    const ease = t*t*(3-2*t)
    const x = from.clientX + ease*(to.clientX-from.clientX)
    const y = from.clientY + ease*(to.clientY-from.clientY)
    cursor(x,y)
    if (onMove) move({pointerId:-1,clientX:x,clientY:y})
  }
}
function nextBeat() {
  if (!route) return [names[0],0]
  if (step+1 < scenes[route][1].length) return [route,step+1]
  const next = names[names.indexOf(route)+1]
  return next ? [next,0] : null
}
async function show(key,n,animate=true,auto=false) {
  if ($('.live-phone').classList.contains('empty')) enterRoom(current,'room')
  stopDemo()
  cancel()
  const id = run
  route = key
  step = n
  playing = auto
  busy = true
  const [start,section,,,path,interrupted] = scenes[key][1][n]
  renderGuide()
  const max = limits()
  dock = {side:start.side,y:start.height*max.y,folded:start.folded}
  toast.hidden = true
  settle()
  status.textContent = sideLabel(dock.side)+(dock.folded ? ' · 已收起' : ' · 准备演示')
  explain(section)
  chat.classList.toggle('protected',key === 'chat' && animate)
  const r = (dock.folded ? handle : banner).getBoundingClientRect()
  const x0 = r.left+r.width/2, y0 = r.top+r.height/2
  let point = {pointerId:-1,clientX:x0,clientY:y0}
  if (animate) {
    finger.hidden = false
    await glide(id,{clientX:x0+(dock.side==='right'?-58:58),clientY:y0-38},point,false,370)
    if (run !== id) return
    finger.classList.add('pressed')
    await wait(220)
    if (run !== id) return
  }
  begin(point)
  for (const [x,y,dx=0,dy=0] of path) {
    const to = {pointerId:-1,clientX:x0+(x-Number(start.side==='right'))*max.x+dx,
      clientY:y0+(y-start.height)*max.y+dy}
    if (animate) {
      const distance = Math.hypot(point.clientX-to.clientX,point.clientY-to.clientY)
      await glide(id,point,to,true,Math.min(1100,500+distance*1.4))
      if (id !== run) return
    } else move(to)
    point = to
  }
  if (animate) {
    await wait(path.length ? 380 : 120)
    if (id !== run) return
  }
  if (interrupted) cancel()
  else finish(point)
  explain(section)
  guide.hidden = true
  if (!animate) animation?.cancel()
  finger.hidden = true
  finger.classList.remove('pressed')
  chat.classList.remove('protected')
  busy = false
  if (auto) {
    await wait(1400)
    if (id !== run) return
    const next = nextBeat()
    if (next) show(...next,true,true)
    else { playing=false; renderGuide() }
  }
}
function pause() {
  if (busy) show(route,step,false)
  else { stopDemo(); cancel(); renderGuide() }
}
for (const key of names) {
  const button = document.createElement('button')
  button.dataset.scenario = key
  button.textContent = scenes[key][0]
  button.onclick = () => { follow(); show(key,0) }
  $('#scenarios').append(button)
}
btn('auto').onclick = () => {
  if (playing) return pause()
  follow()
  const next = busy ? [route,step] : nextBeat() ?? [names[0],0]
  show(...next,true,true)
}
btn('prev').onclick = () => show(route,step-1,false)
btn('next').onclick = () => show(route,step+1)
btn('replay').onclick = () => show(route,0)
document.querySelectorAll('[data-mode-pick]').forEach(button => {
  button.onclick = () => { if (button.dataset.modePick !== root.dataset.mode) switchMode(button.dataset.modePick) }
})
$('#follow').onclick = follow
window.addEventListener('blur',pause)
window.addEventListener('keydown',event => { if (event.key === 'Escape') pause() })
document.addEventListener('visibilitychange',() => { if (document.hidden) pause() })
window.addEventListener('message',event => {
  if (event.source === parent && event.origin === location.origin &&
      event.data?.type === 'prototype-hub:preview-visibility') {
    previewVisible = event.data.visible
    if (!previewVisible) pause()
  }
})
const resize = new ResizeObserver(() => {
  if (busy && area.getClientRects().length) show(route,step,false)
  else { cancel(); settle() }
})
resize.observe(chat)
resize.observe(area)
resize.observe(banner)

$('#reset').addEventListener('click', reset)
menu.forEach(button => button.addEventListener('click', () => {
  if ($('.live-phone').classList.contains('empty') && !['home','cards'].includes(button.dataset.scene)) enterRoom(current,'room')
  pinned = true
  $('#follow').hidden = false
  describe(button.dataset.scene,0)
}))
tabs.forEach((button,i) => button.addEventListener('click', () => describe(scene,i)))
if (window.parent !== window) {
  $('#read').addEventListener('click', event => {
    event.preventDefault()
    pause()
    window.parent.postMessage({ type:'prototype-hub:open-requirements', chapter:currentChapter() }, location.origin)
  })
}

// 两个页面只共享演示数据；频道顺序、样例值不代表推荐算法。
const hosts = [
  ['小满同学',8,'杭州',18,'星海公会',-1],
  ['一只南风',6,'合肥',22,'微风公会',0,true],
  ['小眠电台',11,'重庆',21,'声浪公会',1],
  ['晴天里的海盐汽水',16,'保密',1256,'晴空之下音乐公会',2],
  ['可乐不加冰',5,'上海',14,'山海公会',3],
  ['橘子汽水',12,'长沙',38,'音符公会',4,true],
  ['一颗小梨',7,'成都',27,'春日公会',5],
  ['小南弹唱',9,'广州',10,'拾光公会',6],
  ['元气桃桃',3,'北京',17,'拾光公会',7],
  ['海边日落',4,'苏州',9,'',8]
]
const channels = {
  '附近':[0,2,8,9], '关注':[1,4,0,7], '推荐':hosts.map((_,i)=>i),
  '热门':[3,5,6,1,2,0,8,4], '才艺':[2,7,6,5], '自推':[6,0,1,9], '新秀':[8,9,4,1]
}
const spot = n => n%3*50+'% '+Math.floor(n/3)*50+'%'
let station = '推荐', current = 0, rankIndex = 0
const rankLabels = ['主播日榜 第9名 ›','用户日榜 第12名 ›']
const rankButton = $('#rank-pick')
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
let rankTimer, previewVisible = true
function showRank(index) {
  rankIndex = index % rankLabels.length
  rankButton.textContent = rankLabels[rankIndex]
}
function startRanks() {
  clearInterval(rankTimer)
  rankTimer = setInterval(() => {
    if (document.hidden || !previewVisible || reduceMotion.matches || !rankButton.getClientRects().length) return
    if (!rankButton.matches(':hover, :focus-visible')) showRank(rankIndex+1)
  },4000)
}
const levelClass = level => level>=14?'ruby':level>=10?'gold':''
const chapterByScene = { home:'homepage', cards:'homepage', room:'live', public:'live' }
function currentChapter() {
  return chapterByScene[scene] ? (tab===2?'layout-checks':chapterByScene[scene]) : chapters[tab]
}

function fillCards() {
  for (const b of $('.channels').children) b.setAttribute('aria-pressed',b.textContent===station)
  $('.promo').hidden = station !== '推荐'
  $('.cards').replaceChildren(...channels[station].map(id=>{
    const [name,level,city,people,,photo,pk] = hosts[id]
    const card = document.createElement('button')
    card.className = 'card'
    card.dataset.host = id
    card.setAttribute('aria-label','进入'+name+'的直播间')
    card.setAttribute('aria-pressed',current===id && !$('.live-phone').classList.contains('empty'))
    card.style.setProperty('--pos',spot(photo))
    card.innerHTML = (photo<0 ? '<img src="'+$('.portrait').src+'" alt="">' : '<span class="photo"></span>') +
      (pk ? '<span class="pk"><b>PK</b> 对抗</span>' : '') +
      '<span class="place"><span class="level '+levelClass(level)+'"><i class="medal"></i>'+level+'</span>'+city+'</span>'+
      '<span class="identity"><b>'+name+'</b><span>'+people.toLocaleString('en-US')+'</span></span>'
    card.onclick = () => enterRoom(id,'cards')
    return card
  }))
  $('.scroll-list').scrollTop=0
}

function enterRoom(id,page) {
  current=id
  const [name,level,,people,club,photo]=hosts[id]
  for(const card of $('.cards').children) card.setAttribute('aria-pressed',Number(card.dataset.host)===id)
  $('.live-phone').classList.remove('empty')
  $('.vacant').hidden=true
  $('.room').inert=false
  $('.stream-photo').hidden=photo<0
  $('.room').style.setProperty('--pos',spot(photo))
  $('.current-face').classList.toggle('xiaoman',photo<0)
  $('#host-name').textContent=name
  $('#host-level').textContent=level
  $('#room-level').className='level '+levelClass(level)
  $('.guild').hidden=!club
  $('#guild').textContent=club
  $('#watching').textContent=people.toLocaleString('en-US')
  showRank(0)
  startRanks()
  reset()
  explain(page)
  status.textContent='正在看 · '+name
}
for(const channel of Object.keys(channels)) {
  const el=document.createElement('button')
  el.textContent=channel
  el.onclick=()=>{
    station=channel
    fillCards()
    pinned=false
    $('#follow').hidden=true
    explain('home')
    status.textContent=channel+' · '+channels[station].length+' 位主播'
  }
  $('.channels').append(el)
}
rankButton.onclick=()=>{
  showRank(rankIndex+1)
  startRanks()
  follow()
  explain('room')
  status.textContent='已切换榜单'
}
$('#leave').onclick=()=>{
  clearInterval(rankTimer)
  reset()
  $('.live-phone').classList.add('empty')
  $('.vacant').hidden=false
  $('.room').inert=true
  for(const b of $('.cards').children) b.setAttribute('aria-pressed',false)
  explain('home')
  status.textContent='已返回首页'
}
$('#enter').onclick=()=>enterRoom(current,'room')
fillCards()
enterRoom(0,'home')
