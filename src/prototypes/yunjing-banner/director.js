import { stories } from './stories.js'
import {normalizeQuery,matchStory,matchPage,entries} from './directory.js'
import { mountCast } from './cast.js'
import { createDemoPointer } from './demo-pointer.js'

// 多端场景共用一间直播，其他页面按真实按钮逐步演示。

export function createDirector({banner,el,phone,app,api,startFrame,leave,icon,panel}){
 const $=s=>document.querySelector(s)
 const devices=$('.devices'),routes=$('#routes'),notes=$('#page-notes')
 const pointer=createDemoPointer($('.walkthrough-pointer'))
 const marker=document.createElement('div')
 marker.className='guide-cue'
 marker.setAttribute('aria-hidden','true')
 marker.hidden=true
 marker.innerHTML='<i></i><svg viewBox="0 0 24 24"><path d="M3 2 21 14l-8 1 4 7-4 2-4-8-6 6Z"/></svg>'
 document.body.append(marker)
 const control=(cmd,text,cls='')=>'<button class="'+cls+'" data-guide="'+cmd+'">'+text+'</button>'
 let story,index,position,path,forkAt,manual,nowAt,offset=0,auto=false,acting=false,rootTime,query='',fault=''
 const now=()=>!story?Date.now():manual?Date.now()+offset:nowAt
 const current=()=>path[position]
 const last=()=>path[position-1]
 let cast,entry
 function clean(){
   marker.hidden=true
   document.querySelectorAll('.guide-focus').forEach(b=>b.classList.remove('guide-focus'))
 }
 function pause(){
   banner.stopDemo()
   if(auto)pointer.cancel()
   auto=false
   const b=$('[data-guide="auto"]')
   if(b)b.textContent=position===path?.length?'再次播放':'自动演示'
 }
 function hide(){
   pause();clean()
   cast?.stop()
   cast=null
   el.classList.remove('directing','multi')
   devices.querySelectorAll('.guide-peer,.guide-name').forEach(b=>b.remove())
   delete devices.dataset.role
 }
 function stop(){
   hide()
   story=null
   manual=false
   offset=0
 }
 function open(key,entry){return start(stories.findIndex(x=>x.live===key),entry)}
 function start(id,options){
   entry=options
   hide()
   if(!story)query=''
   story=stories[id];index=id
   forkAt=null
   rootTime=Date.now()
   position=0
   manual=false
   path=story.steps.slice()
   directory()
   if(story.live){
     nowAt=rootTime
     execute(()=>startFrame({key:'home'}))
     return
   }
   seek(0)
 }
 function directory(){
   $('#route-head').innerHTML='<div class="lc-tabs"><button aria-pressed="true" disabled>'+icon('play')+'场景演示</button><button data-guide="exit">'+icon('list')+'页面目录</button></div>'+
     '<label>'+icon('search')+'<input id="story-filter" type="search" placeholder="搜索场景或页面" aria-label="搜索场景或页面"></label>'
   const filter=$('#story-filter')
   filter.value=query
   filter.oninput=()=>{query=filter.value;list()}
   filter.onkeydown=e=>{
     if(e.key==='Enter'&&!e.isComposing&&routes.querySelectorAll('button').length===1)routes.querySelector('button').click()
   }
   list()
   routes.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
 }
 function list(){
   const text=normalizeQuery(query)
   const grouped=new Map()
   stories.forEach((s,i)=>{
     if(!matchStory(s,text))return
     if(!grouped.has(s.group))grouped.set(s.group,[])
     grouped.get(s.group).push('<button class="scene-name" data-show="'+i+'" '+(index===i?'aria-current="page"':'')+'>'+s.title+'</button>')
   })
   const menu=[...grouped].map(([name,items])=>'<details '+(text||name===story.group?'open':'')+'><summary>'+icon(name===stories[0].group?'tv':'list')+name+'<span>'+items.length+'</span>'+icon('more')+'</summary><section>'+items.join('')+'</section></details>').join('')
   const matches=text?Object.keys(entries).filter(k=>matchPage(k,text)):[]
   const pages=matches.length?'<details open><summary>'+icon('list')+'相关页面<span>'+matches.length+'</span>'+icon('more')+'</summary><section>'+matches.map(k=>'<button data-route="'+k+'">'+entries[k].name+'</button>').join('')+'</section></details>':''
   routes.innerHTML=((menu+pages)||'<p class="not-found">没有匹配的场景或页面</p>')+
     (!text?'<button class="lc-shortcut" data-action="quick-views">'+icon('history')+'查看预设画面</button>':'')
 }
 function selector(command){
   if(command==='$#banner')return $('#banner[data-fold]')?'#banner .handle':'#banner'
   if(command.startsWith('$'))return command.slice(1)
   if(command.startsWith('#'))return command.split('=')[0]
   const [key,...args]=command.split(':')
   return (key.startsWith('>')?'[data-to="'+key.slice(1)+'"]':'[data-action="'+key+'"]')+
    (args.length?'[data-arg="'+args.join(':')+'"]':'')
 }
 function target(cmd){
   if(!cmd)return null
   if(cmd.startsWith('@'))return $('[data-guide="time"]')
   const outside=cmd.startsWith('!')
   const scope=outside?notes:api.page.sheet?$('#layer'):app.rooms.has(api.page.key)?$('.room'):$('#screen')
   return [...scope.querySelectorAll(selector(outside?cmd.slice(1):cmd))].find(b=>b.getClientRects().length&&!b.disabled&&!b.closest('[inert]'))
 }
 function focus(scroll=false){
   clean()
   if(!story||auto||manual||api.isLab||!current()||fault||document.hidden)return
   const button=target(current().cmd)
   if(!button)return
   if(scroll)button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
   const r=button.getBoundingClientRect()
   if(!r.width||!r.height)return
   button.classList.add('guide-focus')
   marker.hidden=false
   // 优先靠近按钮边缘；圆形控件或关闭蒙层只标在真正能点击的位置。
   const probes=r.height>260?[[.5,.24],[.5,.12],[.5,.5]]:[[.83,.7],[.7,.65],[.5,.5]]
   const spot=probes.map(([x,y])=>[r.left+x*r.width,r.top+y*r.height])
     .find(([x,y])=>button.contains(document.elementFromPoint(x,y)))
   if(!spot){clean();return}
   marker.style.left=spot[0]+'px'
   marker.style.top=spot[1]+'px'
 }
 const follow=()=>{if(story&&!cast&&!auto&&!manual&&!api.isLab)focus()}
 new ResizeObserver(follow).observe(devices)
 el.addEventListener('scroll',follow,true)
 function apply(step,point){
   const cmd=step.cmd
   const b=target(cmd)
   if(!b&&!cmd.startsWith('@'))throw Error('未找到可操作的控件：'+cmd)
   if(step.photo)return api.picture.command(step.photo,point)
   if(step.drag)return banner.drag(step)
   if(cmd.startsWith('@')){
     nowAt+=Number(cmd.slice(1))*1000
     if(api.page.key==='code'&&api.page.sent)app.handle('account','expire')
     app.tick()
   }else if(cmd.startsWith('#')){
     b.value=cmd.slice(cmd.indexOf('=')+1)
     b.dispatchEvent(new Event('input',{bubbles:true}))
     if(b.tagName==='SELECT')b.dispatchEvent(new Event('change',{bubbles:true}))
   }else b.click()
   if(step.expect&&step.expect!==api.page.key)throw Error(cmd+' → '+api.page.key+'，应为 '+step.expect)
 }

 function execute(job){
   clean()
   acting=true;fault=''
   try{job()}catch(err){
     pause()
     fault='此步未完成，请重播或接手操作。'
     console.error(story.title,position,err)
   }finally{
     acting=false
     panel()
   }
 }
 function seek(n){
   if(forkAt!=null&&n<=forkAt){path=story.steps.slice();forkAt=null}
   pause()
   manual=false
   nowAt=rootTime
   position=0
   execute(()=>{
     startFrame(story.start)
     // 跳步前先占好控制栏高度，避免按临时放大的手机尺寸计算停靠坐标。
     if(path[0]?.drag){el.classList.add('directing');drawHeader();banner.start()}
     while(position<n){
       apply(current())
       position++
     }
   })
 }
 function forward(branch){
   if(!story||!current()||manual)return
   if(branch){forkAt=position;path=path.slice(0,position).concat(branch)}
   if(current().drag){
     clean()
     return banner.drag(current(),()=>{
       execute(()=>{position++})
       if(auto)schedule()
     })
   }
   execute(()=>{
     apply(current())
     position++
   })
   if(auto)schedule()
 }
 function schedule(){
   if(!current()||fault)return pause()
   if(current().drag)return forward()
   pointer.play(()=>target(current().cmd),()=>forward(),pause,current().photo)
 }
 function toggle(){
   if(auto)return pause()
   if(!current()||fault){path=story.steps.slice();seek(0)}
   clean()
   auto=true
   $('[data-guide="auto"]').textContent='暂停播放'
   schedule()
 }
 function take(){
   if(manual||!story)return
   pause();clean()
   offset=nowAt-Date.now()
   manual=true
   panel()
 }
 function drawHeader(){
   const end=!current()
   const prev=control('prev',icon('back')+'上一步','guide-prev')
   const prompt=manual?'可直接操作手机':end?'演示完成':current().title
   $('#journey').innerHTML='<div class="guide-heading"><small>'+story.title+(manual?'':'　'+position+' / '+path.length)+'</small><strong>'+prompt+'</strong></div>'+
    (manual?control('resume','回到演示','guide-primary'):
      prev+(end?control('another','下一场景'):control('next','下一步'+icon('more')))+
      control('replay','重新开始')+control('auto',auto?'暂停播放':end?'再次播放':'自动演示','guide-primary'))
   if(!manual)$('#journey .guide-prev').disabled=!position
 }
 function paint(){
   if(!story||acting||api.isLab)return
   el.classList.add('directing')
   if(story.live){
     if(!cast)cast=mountCast({pointer,el,devices,notes,story,entry,assets:app.cast(),esc:api.esc})
     else cast.draw()
     return
   }
   drawHeader()
   const step=current()
   const next=manual?null:step
   const shortcuts=next?.branches||[]
   const timeline=path.map((s,i)=>'<button data-guide="seek:'+ (i+1)+'" class="'+(i<position?'passed':'')+'" '+(position===i+1?'aria-current="step"':'')+'><span>'+(i+1)+'</span>'+s.title+'</button>').join('')
   const detail=manual?'手机已交给你操作，点「回到演示」可恢复接手前的步骤。':fault||last()?.result||story.goal
   const skip=next?.cmd.startsWith('@')?control('time','快进 '+next.cmd.slice(1)+' 秒','guide-tick'):''
   const branchButtons=shortcuts.length?
     '<div class="guide-branch"><h4>换个结果试试</h4>'+shortcuts.map((s,i)=>control('branch:'+i,s[0].title)).join('')+'</div>':''
   notes.insertAdjacentHTML('afterbegin','<section class="guide-info">'+
     '<small>'+(manual?'自由操作':fault?'操作中断':last()?'本步结果':'演示目标')+'</small><p>'+detail+'</p>'+
     (next?'<div class="guide-next"><b>下一步</b>'+next.title+skip+'</div>':manual?'':'<div class="guide-next">✓ 已完成，可回看任一步</div>')+
     branchButtons+'<details><summary>查看全部步骤</summary><div class="guide-path" aria-label="演示步骤">'+timeline+'</div></details></section>')
   const pathEl=notes.querySelector('.guide-path'),selected=pathEl.querySelector('[aria-current]')
   if(selected)pathEl.scrollTop=selected.offsetTop-30
   if(!manual){
     notes.scrollTop=0
     focus(true)
     if(!auto&&next&&marker.hidden)requestAnimationFrame(follow)
   }
 }
 function photoGesture(op,point){
   if(!story||cast||manual)return false
   pause()
   if(current()?.photo!==op){take();return false}
   execute(()=>{apply(current(),point);position++})
   return true
 }
 function command(op){
   const [k,v]=op.split(':')
   if(k==='auto')return toggle()
   pause()
   switch(k){
    case 'exit':return leave()
    case 'take':return take()
    case 'resume':return seek(position)
    case 'another':return start((index+1)%stories.length)
    case 'seek':return seek(+v)
    case 'prev':return seek(Math.max(position-1,0))
    case 'next':case 'time':return forward()
    case 'branch':return forward(current().branches[+v])
    case 'replay':path=story.steps.slice();return seek(0)
   }
 }

 el.addEventListener('click',e=>{
   if(!story||api.isLab||acting)return
   const hit=e.target.closest('[data-guide],[data-live],[data-remote],[data-show],button,a,[data-action],[data-to],select,input,textarea,.bio')
   if(!hit)return
   const {guide,show,live,action,chapter}=hit.dataset
   if(live!=null&&cast){e.stopPropagation();return cast.click(live)}
   if(guide!=null){
     e.stopPropagation()
     if(cast)return guide==='exit'?leave(hit.closest('#journey')?cast.snapshot():null):cast.click('reset')
     return command(guide)
   }
   pause()
   if(show!=null||action==='quick-views'||action==='lab'||chapter||cast||hit.closest('#route-head,#routes'))return
   if(!manual){
     const matches=cmd=>!cmd.startsWith('#')&&target(cmd)?.contains(e.target)
     const step=current()
     const branch=step?.branches?.find(s=>matches(s[0].cmd))
     if(branch||step&&matches(step.cmd)){
       e.preventDefault()
       e.stopPropagation()
       return forward(branch)
     }
     take()
   }
 },true)
 el.addEventListener('pointerdown',e=>{
   if(story&&auto&&!e.target.closest('[data-guide="auto"]'))pause()
   if(story?.steps[0]?.drag&&!manual&&e.target.closest('#banner'))take()
 },true)
 el.addEventListener('input',e=>{
   if(story&&!acting&&phone.contains(e.target))take()
 },true)
 function pausePreview(){
   if(cast)cast.pause()
   else {pause();clean()}
 }
 document.addEventListener('visibilitychange',()=>document.hidden?pausePreview():follow())
 window.addEventListener('message',event=>{
   if(event.source===parent&&event.origin===location.origin&&event.data?.type==='prototype-hub:preview-visibility'){
     if(event.data.visible)follow()
     else pausePreview()
   }
 })
 el.addEventListener('click',e=>{if(e.target.closest('a[data-chapter]'))pausePreview()},true)
 window.addEventListener('keydown',e=>{
   if(cast)return
   if(!story||api.isLab||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]'))return
   if(e.key==='Escape'){pause();take();return}
   if(manual||e.altKey||e.ctrlKey||e.metaKey)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault()
     command(e.key==='ArrowLeft'?'prev':'next')
   }
 })
 return {photoGesture,open,start,stop,hide,now,paint,resumeView:directory,get bannerScene(){return !!story?.steps[0]?.drag},get active(){return !!story},get manual(){return manual&&!acting},get live(){return !!cast}}
}
