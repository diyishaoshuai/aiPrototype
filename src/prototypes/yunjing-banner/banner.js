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
  room: [
    'FR-06', '顶部资料与榜单',
    ['主播与观众', '左侧为主播头像、昵称及 ID、等级标识和关注按钮；右侧为观众头像、在线人数和退出按钮。', '第二排', '左侧为热力榜，中央轮播主播日榜和用户日榜，右侧显示公会。点中间可手动切换。'],
    ['空间不足', '昵称和公会名过长时单行省略，退出入口和关注按钮保持可见。', '展示范围', '未加入公会时不显示公会入口。'],
    ['AC-11 · 顶部布局', '确认头像、人数和退出不重叠。', 'AC-12 · 重新进入', '退出后重新进入直播间，活动入口恢复默认位置。']
  ],
  public: [
    'FR-07', '公屏与操作栏',
    ['发言和送礼', '公屏左上方展示送礼连击。发言依次为等级图标、数字、昵称、正文；进房和送礼消息分行。', '活动位与操作栏', '右侧展示可拖拽的活动入口。底栏依次为输入、连麦、互动玩法、礼物和更多。'],
    ['弹幕避让', '公屏保留整块安全区，拖到这里松手会回到右侧。', '演示边界', '只演示布局和手势，不会发言、关注、充值或赠礼。'],
    ['AC-13 · 消息', '长消息自然换行，不挤入活动区或底部操作栏。', 'AC-14 · 联合验收', '把活动入口拖到左下公屏后松手，确认靠右展开。向外拖可收起。']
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
    const list = $('.catalog > .contents:not(#routes)')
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
  $('.live-phone').classList.remove('empty')
  $('.vacant').hidden=true
  $('.room').inert=false
  stopDemo()
  follow()
  cancel()
  dock = { side:'right', y:null }
  toast.hidden = true
  status.textContent = '右侧 · 默认位置'
  tab = 0
  explain('start')
  settle()
}
function tap(simulated=false) {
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
  if (!simulated) $('.room').dispatchEvent(new Event('yj-event'))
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
  if (busy) {
    stopDemo()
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
        event.clientY >= r.top && event.clientY <= r.bottom) tap(g.id===-1)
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
// 跳步和动画都经过与手动拖拽相同的命中、收起与松手处理。
const root=$('main')
let run=0,busy=false
function stopDemo(){
  if(!busy)return
  run++;busy=false
  const pointer=$('.walkthrough-pointer')
  pointer.hidden=true
  pointer.classList.remove('pressed')
  chat.classList.remove('protected')
  if(gesture?.id===-1)cancel()
}
function drag(step,done){
  stopDemo()
  cancel()
  animation?.cancel()
  settle()
  const cursor=$('.walkthrough-pointer')
  const rect=(dock.folded?handle:banner).getBoundingClientRect()
  const start={pointerId:-1,clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2}
  const max=limits()
  const path=step.drag.map(([x,y,dx=0,dy=0])=>({
    pointerId:-1, clientX:start.clientX+(x-Number(dock.side==='right'))*max.x+dx,
    clientY:start.clientY+y*max.y-(dock.y??max.y)+dy
  }))
  const finishStep=()=>{
    if(step.interrupted)cancel()
    else finish(path.at(-1)||start)
    guide.hidden=true
  }
  if(!done){
    begin(start)
    path.forEach(move)
    finishStep()
    animation?.cancel()
    return
  }
  const token=++run
  busy=true
  const paint=(x,y)=>cursor.style.transform='translate3d('+x+'px,'+y+'px,0)'
  cursor.hidden=false
  cursor.style.transitionDuration='0ms'
  const points=[{clientX:start.clientX+(dock.side==='right'?-48:48),clientY:start.clientY-50},start,...path]
  let pressed=false
  const startAt=performance.now()
  function frame(now){
    if(token!==run)return
    const elapsed=reduced.matches?1200:now-startAt
    const pos=elapsed<320?Math.max(0,elapsed/320):1+path.length*clamp((elapsed-500)/640,1)
    const i=Math.min(points.length-2,Math.floor(pos)),u=pos-i,t=u*u*(3-2*u)
    const a=points[i],b=points[i+1]
    const clientX=a.clientX+(b.clientX-a.clientX)*t,clientY=a.clientY+(b.clientY-a.clientY)*t
    paint(clientX,clientY)
    if(!pressed&&elapsed>=320){
      begin(start)
      pressed=true
      cursor.classList.add('pressed')
      chat.classList.toggle('protected',!!step.chat)
    }
    if(pressed&&path.length&&elapsed>500)move({pointerId:-1,clientX,clientY})
    if(elapsed<(path.length?1180:700))return requestAnimationFrame(frame)
    finishStep()
    chat.classList.remove('protected')
    cursor.classList.remove('pressed')
    cursor.hidden=true
    setTimeout(()=>{if(token===run){busy=false;done()}},260)
  }
  requestAnimationFrame(frame)
}
function follow(){
  pinned=false
  $('#follow').hidden=true
  describe(activeNote,0)
}
window.addEventListener('message',event=>{
  if(event.source===parent&&event.origin===location.origin&&event.data?.type==='prototype-hub:preview-visibility')
    previewVisible=event.data.visible
})
const resize = new ResizeObserver(() => {
  if (busy)return
  else { cancel(); settle() }
})
resize.observe(chat)
resize.observe(area)
resize.observe(banner)

$('#reset').addEventListener('click', reset)
menu.forEach(button => button.addEventListener('click', () => {
  if ($('.live-phone').classList.contains('empty')) enterRoom()
  pinned = true
  $('#follow').hidden = false
  describe(button.dataset.scene,0)
}))
tabs.forEach((button,i) => button.addEventListener('click', () => describe(scene,i)))
if (window.parent !== window) {
  $('#read').addEventListener('click', event => {
    event.preventDefault()
    stopDemo()
    window.parent.postMessage({ type:'prototype-hub:open-requirements', chapter:currentChapter() }, location.origin)
  })
}

let rankIndex = 0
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
const chapterByScene = { room:'live', public:'live' }
function currentChapter() {
  return chapterByScene[scene] ? (tab===2?'layout-checks':chapterByScene[scene]) : chapters[tab]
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
  status.textContent='已退出直播间'
}
function enterRoom() {
  showRank(0)
  startRanks()
  reset()
  explain('room')
}
$('#enter').onclick=enterRoom
enterRoom()

import { mountApp } from './app.js'
mountApp({
  save:()=>({...dock}),
  restore(prev){reset();dock={...prev};settle()},
  start: enterRoom,
  stop() { stopDemo(); cancel(); clearInterval(rankTimer) },
  resume() { startRanks(); settle() },
  reflow() { if(banner.hidden)cancel();else if(!gesture)settle() },
  drag,stopDemo
})
