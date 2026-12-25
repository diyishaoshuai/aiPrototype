import { bindRoomComposer } from './chat-input.js'
import { bindPicture } from './photo-view.js'
import { createDirector } from './director.js'
import { tours } from './walkthrough.js'
import { icon } from './icons.js'
import { groups,entries,entryFor,matchPage,matchStory,normalizeQuery,guildTab } from './directory.js'
import { stories } from './stories.js'
import { createScreens } from './screens.js'

const $ = selector => document.querySelector(selector)
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const goBtn = (key, text=entries[key].name, arg='')=>{
  const label=String(text).startsWith('<svg')&&String(text).endsWith('</svg>')?' aria-label="'+esc(entryFor(key,arg).name)+'"':''
  return `<button data-to="${key}" data-arg="${esc(arg)}"${label}>${text}</button>`
}
const act = (op,text,arg='',cls='',name='')=>{
  const label=name||((op==='back'&&text===icon('back'))?'返回':'')
  return `<button class="${cls}" data-action="${op}" data-arg="${esc(arg)}"${label?' aria-label="'+esc(label)+'"':''}>${text}</button>`
}

// 触屏与滚轮使用原生滚动；鼠标拖动超过阈值后由网格接管，松手不选中礼物。
function bindGiftScroll(root) {
  let drag
  root.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return
    const list=e.target.closest('[data-gift-list]')
    if(!list||list.scrollHeight<=list.clientHeight)return
    drag={list,id:e.pointerId,y:e.clientY,top:list.scrollTop}
    e.target.setPointerCapture(e.pointerId)
  })
  root.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return
    const {list,y,top}=drag
    if(!list.isConnected||!(e.buttons&1)){drag=null;return}
    if(!list.hasPointerCapture(e.pointerId)){
      if(Math.abs(e.clientY-y)<5)return
      list.setPointerCapture(e.pointerId)
    }
    list.scrollTop=top+y-e.clientY
  })
  const end=e=>{if(e.pointerId===drag?.id)drag=null}
  root.addEventListener('pointerup',end)
  root.addEventListener('pointercancel',end)
}

export function mountApp(banner) {
  const el = $('main'), phone = $('.live-phone'), room = $('.room')
  bindRoomComposer(el)
  bindGiftScroll(el)
  const screen = $('#screen'), layer = $('#layer'), routes = $('#routes')
  let current, past=[], future=[], lab=false, lastRoom='', noticeTimer
  // 底部四个主页各自保存视图位置；只缓存导航状态，不缓存页面内容。
  const roots=new Set(['home','feed','messages','me'])
  const savedTabs=new Map()
  function switchTab(key){
    if(!roots.has(key))return
    if(current.key===key){
      current.y=0
      return refresh(false)
    }
    if(roots.has(current.key))savedTabs.set(current.key,snapshot())
    past=[]
    future=[]
    move(savedTabs.get(key)||page(key))
  }
  let director
  const picture=bindPicture(el,feedback,(op,point)=>director?.photoGesture(op,point))
  const api = {picture,now:()=>director?.now()??Date.now(),finishFlow,switchTab,icon,esc,goBtn,act,go,back,refresh,feedback,home,replace,openRoom,
    get base(){return basePage()},switchRoom,sameRoom,
    get page(){return current}, get prev(){return past.at(-1)}, get isLab(){return lab}}
  const app = createScreens(api)
  const initial=app.capture()
  let walk, checkpoint, advance
  function pause(){
    clearTimeout(advance)
    advance=undefined
    const b=$('[data-action="auto-walk"]')
    if(b)b.textContent='连续播放'
  }
  function autoplay(){
    if(advance)return pause()
    if(walk.n===walk.tour.steps.length-1)play(walk.index,0)
    const next=()=>{
      if(!walk||lab||walk.n>=walk.tour.steps.length-1)return pause()
      $('[data-action="auto-walk"]').textContent='暂停播放'
      advance=setTimeout(()=>{
        play(walk.index,walk.n+1)
        next()
      },4000)
    }
    next()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  el.addEventListener('pointerdown',e=>{if(advance&&!e.target.closest('[data-action="auto-walk"]'))pause()},true)
  el.addEventListener('keydown',e=>{if(advance&&!e.target.closest('[data-action="auto-walk"]'))pause()},true)
  function rememberOrigin(){
    if(!checkpoint){
      checkpoint={current:snapshot(),past,future,tabs:new Map(savedTabs),frame:app.capture(),scroll:routes.scrollTop,
        query:$('#route-filter').value,open:[...routes.querySelectorAll('details')].map(d=>d.open)}
    }
  }
  function startFrame(item){
    savedTabs.clear()
    past=[]
    future=[]
    app.restore(initial,item.seed)
    const next={...page(item.key),...item.page,scene:undefined}
    if(next.sheet)past.push(page(item.under||app.under(item.key)))
    move(next)
  }
  function play(index,n=0){
    director.stop()
    const tour=tours[index], item=tour.steps[n]
    rememberOrigin()
    walk={index,n,tour,item}
    savedTabs.clear()
    past=[]
    future=[]
    app.restore(initial,item.seed)
    const next={...page(item.key),...item.page,scene:undefined}
    if(next.sheet)past.push(page(item.under||app.under(item.key)))
    if(next.key==='match'&&next.pair){
      next.deadline=Date.now()+22000
      next.confirm=Date.now()+10000
    }
    header()
    move(next)
  }
  // 只有从房间内发起并主动返回时才携带房间进度；侧栏独立场景始终还原快照。
  function roomOrigin(viewer){
    const base=basePage()
    if(!app.rooms.has(base?.key)||director.active||walk)return null
    const {S}=app.cast()
    return structuredClone({viewer,session:base.session,phase:current.key==='result'?'review':base.key,remaining:Math.max(0,((current.key==='result'?current.until:base.end)||0)-Date.now()),
      progress:viewer?S.progress:null,wallet:viewer?{gold:S.gold,stock:S.stock,teen:S.teen}:null,goal:viewer?S.progress[S.host]:base.session?.goal,
      muted:S.mute,guest:base.key==='onmic'||(!viewer&&S.seats.includes(9))})
  }
  function returnRoom(out){
    const base=basePage(),{S}=app.cast()
    if(!app.rooms.has(base?.key))return
    if(current.sheet&&!current.scene){
      while(past.at(-1)?.sheet)past.pop()
      if(past.at(-1)===base)past.pop()
    }
    future=[]
    if(out.viewer){
      S.gold=out.gold;S.stock=out.stock;Object.assign(S.progress,out.progress)
      S.mute=out.muted
      for(const {yuan,channel} of out.topups)S.charges.unshift([channel+' · ￥'+yuan,new Date().toLocaleString('zh-CN'),'+'+yuan+'万金币','YJC'+(1001+S.charges.length)])
    }else{
      S.opponent=out.other
      if(out.phase!=='single'){S.seats=[];S.requests=[];S.seatMuted={}}
      S.seats=S.seats.filter(id=>id!==9)
      if(out.guest)S.seats.push(9)
    }
    if(!out.live){
      current=out.viewer?page('liveEnded',base.arg):reportPage(base,out.received)
      return
    }
    const key=out.viewer?(out.guest?'onmic':out.phase==='pk'?'viewerPK':'room'):({pk:'playing',link:'linked',review:'linked'}[out.phase]||'host')
    const session={...base.session,messages:out.messages,goal:out.goal,received:out.received,scores:out.scores,cast:out.cast}
    current={...base,key,session,end:out.phase==='pk'?Date.now()+out.remaining:undefined}
    if(!out.viewer&&out.phase==='review'){
      past.push(current)
      current={...page('result'),until:Date.now()+out.remaining}
    }
  }
  function leave(out){
    pause()
    director.stop()
    const held=checkpoint
    walk=checkpoint=null
    past=held.past
    future=held.future
    savedTabs.clear()
    held.tabs.forEach((v,k)=>savedTabs.set(k,v))
    app.restore(held.frame)
    current=held.current
    if(out) returnRoom(out)
    header()
    $('#route-filter').value=held.query
    directory(held.query.trim())
    move(current)
    routes.querySelectorAll('details').forEach((d,i)=>d.open=held.open[i])
    routes.scrollTop=held.scroll
  }
  function sceneList(){
    const {index}=walk
    $('#route-head').innerHTML=`<div class="scene-mode"><b>状态速查</b><button id="scene-exit" data-action="leave">${icon('back')} 页面目录</button></div>
      <p>预设画面，切换后重置。</p><button class="start-scenes" data-show="0">返回交互演示</button>`
    routes.innerHTML=[...new Set(tours.map(v=>v.group))].map(group=>`<h4>${group}</h4>`+
      tours.map((v,i)=>v.group!==group?'':`<button class="scene-name" data-play="${i}" ${i===index?'aria-current="page"':''}>${v.title}<small>${v.steps.length} 步</small></button>`).join('')).join('')
    routes.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
  }
  function sceneNotes(){
    const {index,n,tour,item}=walk
    const last=n===tour.steps.length-1
    return `<div class="scene-steps"><strong>${tour.title}</strong><span>${n+1} / ${tour.steps.length}</span>
     <div>${tour.steps.map((v,i)=>`<button title="${entries[v.key].name}" aria-label="第 ${i+1} 步 ${entries[v.key].name}" data-step="${i}" ${i===n?'aria-current="step"':''}>${i+1}</button>`).join('')}</div>
     <p>${item.hint}</p><div>
     <button data-action="auto-walk">${advance?'暂停播放':'连续播放'}</button>
     <button data-step="0">重播</button><button data-step="${n-1}" ${n?'':'disabled'}>上一步</button>
     ${last?index<tours.length-1?`<button data-play="${index+1}">下一场景</button>`:'<button data-action="leave">结束演示</button>':`<button data-step="${n+1}">下一步</button>`}
     </div></div>`
  }
  function feedback(txt) {
    const n=$('#notice')
    clearTimeout(noticeTimer)
    n.textContent=txt
    n.hidden=!txt
    if(txt) noticeTimer=setTimeout(()=>n.hidden=true,1600)
  }
  function header() {
    if(walk&&!lab)return sceneList()
    $('#route-head').innerHTML=lab?act('exit-lab',icon('back')+' 返回'+(director.active?'场景演示':'页面目录'),'','go-demo'):`<div class="lc-tabs"><button data-show="0">${icon('play')}场景演示</button><button aria-pressed="true" disabled>${icon('list')}页面目录</button></div>
    <div class="yj-tools"><label>${icon('search')}<input id="route-filter" type="search" placeholder="搜索页面或场景" aria-label="搜索页面或场景"></label><button data-action="confirm-reset" title="恢复初始状态">重置</button></div>
    <div class="yj-reset" hidden><span>恢复初始状态？</span><button data-action="cancel-reset">取消</button><button data-action="reset-all">确认</button></div>`
    if(lab)return
    const filter=$('#route-filter')
    filter.oninput=()=>directory(filter.value.trim())
    filter.onkeydown=e=>{
      if(e.isComposing)return
      if(e.key==='Enter'&&filter.value.trim()){
        const hits=routes.querySelectorAll('[data-route],[data-show]')
        if(hits.length===1)hits[0].click()
      }
    }
    directory()
  }
  function directory(filter=''){
    const q=normalizeQuery(filter)
    const matches=q?stories.flatMap((s,i)=>matchStory(s,q)?[i]:[]):[]
    const scenes=matches.length?'<details open><summary>'+icon('play')+'相关场景<span>'+matches.length+'</span>'+icon('more')+'</summary><section>'+matches.map(i=>'<button data-show="'+i+'">'+stories[i].title+'</button>').join('')+'</section></details>':''
    const pages=groups.map(([group,symbol,list])=>{
      const views=list.filter(([key])=>matchPage(key,q))
      if(!views.length)return ''
      return `<details ${q||views.some(([key])=>key===current?.key)?'open':''}>
        <summary>${icon(symbol)}${group}<span>${views.length}</span>${icon('more')}</summary>
        <section>${views.map(([key,name])=>`<button data-route="${key}">${name}</button>`).join('')}</section></details>`
    }).join('')
    routes.innerHTML=pages+scenes||'<p class="not-found">未找到页面或场景，换个关键词试试</p>'
    mark(false)
  }
  function mark(reveal=true){
    if(director.active)return
    if(walk)return
    routes.querySelector('[aria-current]')?.removeAttribute('aria-current')
    const active=current?.key==='share'&&current.arg?basePage().key:current?.fromMe?'me':current?.key
    const item=routes.querySelector('[data-route="'+active+'"]')
    if(!item)return
    item.setAttribute('aria-current','page')
    if(!reveal)return
    item.closest('details').open=true
    const p=item.getBoundingClientRect(),b=routes.getBoundingClientRect()
    if(p.top<b.top+34)routes.scrollTop+=p.top-b.top-48
    if(p.bottom>b.bottom)routes.scrollTop+=p.bottom-b.bottom+18
  }
  function pageInfo(p){
    if(p.key==='messages'&&p.tab===1)return {...entries.messages,name:'好友',description:'当前互关人数与好友名单。',
      rule:'按昵称、ID 或靓号搜索互关好友，人数显示全部互关人数。点击好友进入个人主页，取关仅更新演示名单。右上角「投诉与建议」返回后保留当前页签。',links:['feedback']}
    if(p.key==='anchor'&&p.leader){
      const origin=p.fromMe?'me':'anchor'
      return {...entries[origin],name:'贡献榜单',description:'切换趣味榜与推荐榜，查看对应的礼物贡献流水。',
        rule:p.fromMe?'从「我的」进入，返回时直接回到「我的」。':'沿用主播中心所选周期，返回后保留选择。',links:[origin]}
    }
    if(p.key==='terms'&&p.arg)return {...entries.terms,name:p.arg}
    return entryFor(p.key,p.arg)
  }
  function panel(){
    const info=director?.bannerScene&&current.key==='room'?entries.demo:pageInfo(current)
    const {name,group,description,rule,links,chapter}=info
    $('#journey').replaceChildren()
    $('#page-notes').innerHTML=`${walk?sceneNotes():''}<header><small>开发说明　/　${group}</small><h2>${name}</h2><p>${description}</p></header>
    <section class="contents">${chapter==='broadcast'?'<p class="note-state">仅使用演示数据，不会真实开播或发送邀请</p>':''}${current.fromMe?'':app.states(current)}<h3>交互规则</h3><p>${rule}</p>
    <h3>关联页面</h3>${links.map(key=>goBtn(key,entryFor(key,current.key==='profile'?current.arg||'1':'').name+icon('more'))).join('')}
    <div class="note-state">${past.length?'返回至：'+pageInfo(past.at(-1)).name:'当前为演示起点'}<br>数据仅在本次演示中生效</div></section>
    <footer><a href="./yunjing-guide.md" data-chapter="${chapter}" target="_blank" rel="noopener">查看对应需求${icon('doc')}</a></footer>`
    if(director.active&&!lab)director.paint()
  }
  // 切房替换当前观看槽位，避免关闭后倒序穿过浏览过的房间。
  function basePage(){
    if(!current?.sheet)return current
    return current.scene||past.findLast(item=>!item.sheet)
  }
  function switchRoom(key,arg,options={}){
    const base=basePage()
    if(!base||!app.rooms.has(base.key))return go(key,arg,options)
    if(current.sheet){
      while(past.at(-1)?.sheet)past.pop()
      if(past.at(-1)===base)past.pop()
    }
    future=[]
    move({...page(key,arg),...options})
  }
  function sameRoom(key){
    const base=basePage()
    if(!base||!app.rooms.has(base.key))return
    const {arg,session,sequence,channel,mode,noEvent}=base
    switchRoom(key,arg,{session,sequence,channel,mode,noEvent,dock:banner.save()})
  }
  function snapshot(){
    if(current?.key==='reward'&&current.stage===3)return page('invite')
    const scroll = (current?.sheet?layer:screen).querySelector('.j-scroll')
    const notes=$('#page-notes .contents')
    if(current&&notes){current.noteY=notes.scrollTop;current.noteFrame=$('#page-notes').scrollTop}
    const active=basePage()
    if(active && app.rooms.has(active.key) && !lab)active.dock=banner.save()
    if(scroll && current)current.y=scroll.scrollTop
    return current
  }
  function page(key,arg=''){
    if (!entries[key]) throw new Error('Unknown route: '+key)
    const sheet=app.sheets.has(key)
    return {key,arg:String(arg),y:0,tab:key==='bag'?3:key==='level'&&arg==='host'?1:0,sheet,scene:sheet?current?.scene:undefined}
  }
  function refresh(keep=true) {
    if(keep)snapshot()
    const base=basePage()||page(app.under(current.key))
    const isLive=app.rooms.has(base.key)
    const rid=isLive?base:null
    room.hidden=!isLive
    screen.hidden=isLive
    if(isLive){
      if(screen.firstChild)screen.replaceChildren()
      const changed=lastRoom!==rid
      if(changed&&lastRoom)banner.stop()
      if(changed&&base.dock)banner.restore(base.dock)
      else if(changed)banner.start()
      app.drawRoom(base,changed)
      if(changed)banner.resume()
      else banner.reflow()
    }else{
      if(lastRoom)banner.stop()
      screen.dataset.page=base.key
      screen.innerHTML=app.draw(base)
      const sc=screen.querySelector('.j-scroll')
      if(sc)sc.scrollTop=base.y
    }
    lastRoom=rid
    layer.hidden=!current.sheet
    layer.innerHTML=current.sheet?app.drawSheet(current):''
    if(layer.querySelector('.j-scroll'))layer.querySelector('.j-scroll').scrollTop=current.y
    room.inert=!isLive||current.sheet
    screen.inert=isLive||current.sheet
    phone.setAttribute('aria-label',pageInfo(current).name)
    panel()
    if(!keep)$('#page-notes').scrollTop=current.noteFrame||0
    $('#page-notes .contents').scrollTop=current.noteY||0
    if(!keep)mark()
    picture.mount()
    app.after?.()
  }
  function move(item) {
    feedback('')
    current=item
    if($('#route-filter')?.value&&!routes.querySelector('[data-route="'+item.key+'"]')){
      $('#route-filter').value=''
      directory()
    }
    refresh(false)
  }
  function go(key,arg='',options={}){
    if(key==='demo')return demo(true)
    if(current?.key===key&&current.arg===String(arg))return
    if(key==='share'&&current?.menu)current.menu=false
    if(current) past.push(snapshot())
    future=[]
    move({...page(key,arg),...options})
  }
  // 只消耗刚完成的表单，不把已提交页面或退出前的管理台留在前进栈。
  function finishFlow(key,steps){
    while(past.length&&steps.includes(past.at(-1).key))past.pop()
    future=[]
    move(past.at(-1)?.key===key?past.pop():page(key))
  }
  function replace(key,arg='',options={}){ future=[];move({...page(key,arg),...options}) }
  function back({completed=false}={}){
    if(current?.key==='reward'&&current.stage===3)return finishFlow('invite',['reward'])
    if(current?.key==='feedback'&&(current.picker||current.history))return app.handle('account','feedback-back')
    if(current?.key==='noble'&&current.rules)return app.handle('noble-rules','')
    if(current?.key==='numberShop'){
      if(current.confirm)return app.handle('flow','cancelConfirm')
      if(current.rules)return app.handle('flow','rules')
      if(current.preview!=null)return app.handle('flow','closeNo')
    }
    if(current?.key==='picture'&&picture.options)return picture.command('cancel')
    if(current?.key==='gift'&&current.boxLayer)return app.handle('box-back','')
    if(['tools','miniApps'].includes(current?.key)&&current.stage)return app.handle('play-back','')
    if(current?.key==='gift'&&current.charge){
      if(current.charge.read)return app.handle('charge-return','')
      current.charge=null
      completed=true
    }
    if(current?.key==='requests'&&current.confirmSeat)return app.handle('keep-seat','')
    if(current?.key==='guildDesk'&&current.edit!=null)return app.handle('flow','gcCancel')
    if(current?.key==='guildDesk'&&current.tab)return app.handle('tab','0')
    if(current?.key==='anchor'&&current.leader&&!current.fromMe)return app.handle('flow','leader')
    if(current?.orderId)return app.handle('bill-close','')
    if(current?.key==='complaint'&&current.describe){current.describe=false;return refresh(false)}
    if(current?.key==='tagEdit'&&current.adding){current.adding=false;return refresh(false)}
    if(current?.menu){current.menu=false;return refresh()}
    if(current?.key==='result')return sameRoom('linked')
    if(!past.length)return home('home')
    if(completed||['coHost','giftEntry','hostCard'].includes(current.key)||current.key==='match'||(current.key==='mic'&&current.waiting))future=[]
    else future.push(snapshot())
    move(past.pop())
  }
  function reportPage(base,records=base?.session?.received||[]){
    const report=page('report')
    if(!director.active&&!walk&&base?.session){
      report.summary={start:base.session.startedAt,end:api.now(),gifts:records.length}
    }
    return report
  }
  function home(key='home',arg='') {
    if(key==='login'||['login','register','code','pwdLogin'].includes(current?.key))savedTabs.clear()
    if(roots.has(key))savedTabs.delete(key)
    const target=key==='report'?reportPage(basePage()):page(key,arg)
    past=[]
    future=[]
    move(target)
  }
  function openRoom(id=0){ go('room',id) }
  // 右侧关联页面和左侧目录共用入口。按上下文补齐需要直播间的面板。
  function jump(key,fromDirectory,query=''){
    if(fromDirectory&&key==='messages'){
      const tab=/好友|互关/.test(query)?1:0
      if(current.key!=='messages')return go(key,'',{tab})
      return app.handle('tab',String(tab))
    }
    if(fromDirectory&&['newGuild','applyGuild'].includes(key)&&app.cast().S.guildMode>=3)return go(key,'',{preview:true})
    if(fromDirectory&&key==='guildDesk'&&guildTab(query)){
      if(current.key!=='guildDesk')return go(key,'',{tab:guildTab(query)})
      Object.assign(current,{tab:guildTab(query),edit:null,q:'',mode:0})
      return refresh(false)
    }
    if(!director.active&&!walk&&['pk','coHost','requests','match'].includes(key)){
      const {S}=app.cast()
      const [flow,op]={pk:['random','A:pk'],coHost:['link','A:anchorTab'],requests:['voice','A:voice'],match:['random','A:match']}[key]
      rememberOrigin()
      return director.open(flow,{op,a:S.cover,name:S.name})
    }
    if(key==='demo')return demo(true)
    if(current.key===key)return
    if(!app.sheets.has(key))return go(key)
    const under=app.under(key)
    const base=basePage()
    const live=app.rooms.has(under)
    if(!fromDirectory&&key==='share'&&base.key==='profile')return go(key,base.arg||'1')
    if(base.key===under||(!fromDirectory&&(!live||app.rooms.has(base.key))))return go(key)
    if(!fromDirectory){
      // 关联面板需要房间作为背景，但关闭后仍应回到点击入口的页面。
      const origin=past.at(-1)
      const scene=app.rooms.has(origin?.key)?{...origin}:page(under)
      return go(key,'',{scene})
    }
    past.push(snapshot(),page(under))
    future=[]
    move({...page(key),scene:undefined})
  }
  function demo(){
    rememberOrigin()
    walk=null
    return director.start(stories.findIndex(s=>s.steps[0]?.drag))
  }
  el.addEventListener('click',e=>{
    const t=e.target.closest('button,a,[data-action],[data-to]')
    if(!t)return
    const {route,action,to,arg,chapter}=t.dataset
    if(lab)return
    if(((!director.active||director.manual)&&!walk||action==='voice-room')&&phone.contains(t)){
      // 从页面内发起多人操作：保留当前页作为返回点，不要求再去侧栏重走一遍。
      let flow,op,b
      const {S}=app.cast()
      if(action==='resume-cast'||action==='last-round'){
        const saved=basePage().session?.cast
        if(!saved)return
        const viewer=saved.viewer
        const code=(viewer?'V:':'A:')+(action==='last-round'?'last':'resume')
        const origin=roomOrigin(viewer)
        rememberOrigin()
        return director.open(saved.flow,{op:code,b:saved.other,origin,a:saved.people[0].photo,name:viewer?'':S.name})
      }
      if(action==='host-pk'){
        flow=current.key==='linked'?'link':current.key==='playing'?'rematch':'random'
        op=current.key==='linked'?'A:linkedPK':'A:pk'
        b=S.opponent
      }
      if(action==='voice-room'||(action==='nav'&&arg==='requests'&&t.closest('.yj-dock'))){b=S.opponent;flow='voice';op='A:voice'}
      if(action==='seat-tools'&&Number(arg)===9&&current.session?.cast?.data.guest){
        flow='voice';op='A:guest-seat:9';b=S.opponent
      }
      if(action==='room-tile'&&current.session?.cast?.data.link){
        const saved=current.session.cast
        rememberOrigin()
        const seat=saved.viewer?'V':'A'
        const cmd=arg==='0'?'self-tools':'peer-card:'+arg
        return director.open(saved.flow,{op:seat+':'+cmd,origin:roomOrigin(saved.viewer),a:saved.people[0].photo,b:saved.other,name:saved.viewer?'':S.name})
      }
      if(action==='nav'&&arg==='mic'){
        if(current.session?.cast?.data.request===0){
          rememberOrigin()
          return director.open('mic',{op:'V:queue',a:S.host,origin:roomOrigin(true)})
        }
        flow='mic';op=basePage().key==='onmic'?'V:guestTools':'V:apply'
      }
      if(action==='match'){flow='random';op='A:match'}
      if(action==='challenge'){
        flow=current.key==='linked'?'link':'direct'
        op=flow==='link'?'A:challenge':'A:direct'
        b=Number(arg)
      }
      if(action==='studio'&&arg?.startsWith('invite:')){
        flow='link';op='A:link';b=Number(arg.slice(7))
      }
      if(action==='requestMic'){flow='mic';op='V:apply'}
      if(action==='invite-again'){flow='rematch';op='A:again';b=S.opponent}
      if(flow){
        rememberOrigin()
        return director.open(flow,{op,b,origin:roomOrigin(flow==='mic'),a:flow==='mic'?S.host:S.cover,name:flow==='mic'?'':S.name})
      }
    }
    if(t.dataset.show!=null){
      pause()
      rememberOrigin()
      walk=null
      return director.start(+t.dataset.show)
    }
    if(action==='quick-views')return play(0)
    if(t.hasAttribute('data-guide'))return
    if(action==='auto-walk')return autoplay()
    if(advance)pause()
    if(t.dataset.play!=null)return play(+t.dataset.play)
    if(t.dataset.step!=null)return play(walk.index,+t.dataset.step)
    if(action==='leave')return leave()
    if(chapter&&window.parent!==window){
      e.preventDefault()
      return parent.postMessage({type:'prototype-hub:open-requirements',chapter},location.origin)
    }
    if(action==='confirm-reset'){
      $('#route-head .yj-reset').hidden=false
      return
    }
    if(action==='cancel-reset'){$('#route-head .yj-reset').hidden=true;return}
    if(action==='reset-all'){
      savedTabs.clear()
      restoreAccount()
      header();home();routes.scrollTop=0
      return feedback('已恢复初始演示状态')
    }
    if(route){
      const query=normalizeQuery($('#story-filter')?.value||$('#route-filter')?.value||'')
      if(director.active||walk)leave()
      return jump(route,true,query)
    }
    if(to&&t.closest('#page-notes'))return jump(to,false)
    if(to){
      if(current.key==='search' && to==='profile')app.remember(current.q)
      if(current.key==='inboxSearch'&&to==='chat')return go(to,arg,{find:current.q||''})
      return go(to,arg)
    }
    if(action==='photo-cancel'||action==='photo-save')return picture.command(action.slice(6))
    if(action==='lab')return demo(true)
    if(action==='first')return home()
    if(action==='back')return back()
    if(action==='forward'&&future.length){ past.push(snapshot());return move(future.pop()) }
    if(action)app.handle(action,arg,t)
  })
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.isComposing)return
    if(e.target.matches?.('input[type=search]')&&e.target.value){
      e.preventDefault()
      e.target.value=''
      e.target.dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    if(!director.live&&past.length)back()
  })
  director=createDirector({banner,el,phone,app,api,startFrame,leave,icon,panel})
  // 演示仍从自己的初始快照开始；普通浏览使用已认证、可开播的公会长。
  function restoreAccount(){app.restore(initial,{verified:true,reviewMode:2,guildMode:4})}
  restoreAccount()
  header()
  home()
}
