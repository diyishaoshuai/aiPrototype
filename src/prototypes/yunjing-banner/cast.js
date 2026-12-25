import { createSession, people as examples, EXTRAS, VIEWER } from './link-core.js'
import { createRoomView, seats, side } from './room-view.js'
import { icon } from './icons.js'
import { roomComposer } from './chat-input.js'
import { playAction, playSheet, boxPanel, boxResult, boxValid } from './room-interaction.js'
import { newCharge, roomCharge, chooseCharge } from './room-charge.js'
import { saveResultScores, awardGift, initialCoins, initialGoal, startingScores } from './room-state.js'

// 节点只记录要重放的操作数，与自动演示共用一份脚本和判定逻辑。
const milestones={
 random:{2:'A 匹配中',4:'双方待确认',5:'A 已接受',6:'PK 开始',14:'赛后结算'},
 link:{4:'普通连线',5:'邀请 PK',6:'拒绝保留连线',8:'进入 PK',12:'赛后连线'},
 rematch:{1:'赛后 60 秒',3:'收到再战邀请',4:'拒绝再战',7:'再次开局'},
 mic:{1:'申请待处理',3:'主播拒绝',5:'已上麦',7:'已静音',9:'已下麦'},
 gift:{1:'选择礼物',2:'还差一个',4:'点亮目标'},
 direct:{2:'等待回复',3:'邀请超时',5:'接受开局'},
 refill:{2:'房内充值',4:'核对方式',5:'充值到账',6:'重新打开礼物',7:'补送成功'},
 retry:{4:'双方待确认',5:'A 已接受',6:'B 拒绝续配',8:'再次匹配',10:'重新开局'},
 multi:{4:'双人连线',6:'邀请第三人',7:'三人连线',8:'等待全员确认',10:'多人 PK',11:'赛后结算'},
 approval:{4:'无需审批',6:'直接上麦',8:'观众资料',10:'主播静音',12:'断开确认',13:'返回单播'},
 spotlight:{7:'三人连线',10:'放大第三人',12:'切换主画面',14:'恢复分屏'},
 voice:{3:'观众待接受',4:'观众已上麦',6:'确认下麦',7:'结束连线'}
}

const roles={A:'主播 A',B:'主播 B',V:'观众'}
const btn=(op,title,cls='')=>'<button type="button" data-live="'+op+'" class="'+cls+'">'+title+'</button>'
const num=n=>n.toLocaleString('zh-CN')
const label=i=>roles[side(i)]||'主播 '+side(i)

export function mountCast({pointer,el,devices,notes,story,entry,assets,esc}){
 const journey=el.querySelector('#journey')
 const origin=entry?.origin
 const tabs=['趣味','推荐','互动','背包']
 const gifts=assets.gifts.map((list,i)=>i===1?[list[4],...list.slice(0,4),...list.slice(5)]:list)
 const gift=()=>gifts[s.giftTab][s.chosen]
 const ids=[0,1,VIEWER]
 const people=structuredClone(examples)
 const a=entry?.a??0,b=entry?.b??(a===2?1:2)
 const photos=[a===b?(b?0:1):a,b,...[1,3,4,5,6,7,8,0,2,10,11].filter(i=>i!==a&&i!==b),9]
 for(const i of [...ids,...EXTRAS]){
   people[i].photo=i===VIEWER?9:photos[i]
   if(i===VIEWER){
     people[i].name=origin?.viewer?assets.S.name:assets.people[9][0]
     people[i].uid=origin?.viewer?'1098216':'1082609'
     continue
   }
   people[i].name=i===0&&entry?.name?entry.name:assets.people[photos[i]][0]
   people[i].uid=i===0&&entry?.name?'1098216':String(1082600+photos[i])
 }
 // 时钟与整组手机共用，上一动作还原各自的等待截止点和邀请对象。
 let node=null,carry=false,millis=0,ref=performance.now(),paused=false,auto=false,resume=false,step=0
 const game=createSession(()=>millis,'yunlu')
 const {renderPhone,caption,updateClocks}=createRoomView(game,people,assets,esc,devices)
 const s=game.state,previous=[]
 // 外部核心使用通用示例名；反馈与手机资料卡保持一致，不改其他原型的全局名册。
 const byName=new Map(Object.entries(examples).map(([id,example])=>[example.name,people[id].name]))
 const names=new RegExp([...byName.keys()].join('|'),'g')
 const display=msg=>msg.replace(names,original=>byName.get(original))
 const find=op=>el.querySelector('button[data-live="'+op+'"]:not([disabled])')||el.querySelector('[data-live="'+op+'"]:not([disabled])')
 const raw=game.dispatch
 function reset(fromPage=false){
   millis=0;ref=performance.now();paused=false;step=0;previous.length=0
   carry=!!(origin&&fromPage)
   node=null
   // 保留引擎持有的对象引用。不要把演示数据写回真实账号。
   Object.assign(s,createSession(()=>0,'yunlu').state,{
     gold:story.live==='refill'?0:initialCoins,teen:false,stock:[12,6],topups:[],charge:null,endedHost:null,giftTab:1,quantity:1,chosen:0,
     goals:{0:story.live==='gift'?10:initialGoal,1:initialGoal},points:{},received:{},chats:{},event:''
   })
   if(story.live==='rematch'){
     raw(0,'send','pk');raw(1,'accept');s.points={...startingScores()}
   }
   if(fromPage&&entry){
     const session=origin?.session
     const restore=session?.cast?.other===b
     if(restore){
       const saved=session.cast
       Object.assign(s,structuredClone(saved.data))
       millis=saved.time+Math.max(0,Date.now()-saved.savedAt)
       if(origin.phase==='playing'&&s.pk)s.pk.end=game.now()+origin.remaining
       if(origin.phase==='linked'){s.pk=null;s.review=null;s.replay=null}
       if(origin.phase==='host'&&s.guest?.room===0&&!origin.guest)s.guest=null
       if(origin.phase==='review'&&s.review)s.review.end=game.now()+origin.remaining
       const before=s.pk
       game.tick()
       settle(before)
     }else{
       if(['A:challenge','A:linkedPK'].includes(entry.op)){raw(0,'send','anchor');raw(1,'accept')}
       if(entry.op==='V:guestTools'||origin?.guest){raw(VIEWER,'apply');raw(0,'accept-viewer')}
       if(s.pk&&origin?.remaining)s.pk.end=game.now()+origin.remaining
     }
     if(origin){
       if(origin.wallet)Object.assign(s,structuredClone(origin.wallet))
       if(s.guest&&origin.viewer)s.guest.muted=origin.muted
       if(origin.viewer){
         for(const id of [0,1,...EXTRAS])s.goals[id]=origin.progress[people[id].photo]??initialGoal
       }else s.goals[0]=origin.goal??initialGoal
       s.chats[0]=[...(session?.messages||[])]
       s.received[0]=[...(session?.received||[])]
       if(session?.scores&&(s.pk||s.review))s.points={...s.points,...session.scores}
     }
     if(entry.op==='A:again'&&!s.review){const before=s.pk;game.advance();settle(before)}
     if(entry.op==='A:again'&&origin?.remaining&&s.review)s.review.end=game.now()+origin.remaining
     const [seat,action,target]=entry.op.split(':')
     step=-1
     if(action==='resume'&&s.request===0){raw(origin.viewer?VIEWER:0,origin.viewer?'queue':'open-link');return}
     if(action==='resume'||s.match||s.queueAt[0]!=null||s.invite||s.guestInvite||s.kickoff||s.addInvite||s.replay)return
     if(['link','direct','anchorTab'].includes(action)){
       raw(0,'open-pk')
       if(action==='link')raw(0,'pk-tab','anchor')
     }
     const [op,arg]=({linkedPK:['open-pk'],anchorTab:['pk-tab','anchor'],guestTools:['guest-tools'],match:['random-join'],challenge:['start-pk'],link:['send','anchor'],direct:['send','pk'],again:['replay-send'],apply:['apply'],pk:['open-pk'],voice:['open-link']})[action]||[action]
     execute(seats[seat],op,target==null?arg:Number(target))
     step=story.demo[0]===seat+':'+op?1:-1
   }
 }
 function snapshot(){
   if(!carry)return null
   sync()
   const phase=game.inLink(0)?game.phase():'single'
   const data=structuredClone(s)
   // 确认框属于邀请本身；信息页和输入框不必重新打开。
   for(const view of Object.values(data.screens)){
     if(!['random-confirm','random-wait','incoming','pk-kickoff-incoming','guest-incoming','replay','confirm-add-with-guests'].includes(view.panel))view.panel=''
     view.addon=null
   }
   data.toast={};data.topups=[];data.charge=null;data.room=0;data.previousRoom=null
   const progress=Object.fromEntries(Object.entries(s.goals).map(([id,v])=>[people[id].photo,v]))
   return {
     viewer:origin.viewer,live:game.live(0),other:b,phase,guest:s.guest?.room===0,muted:!!s.guest?.muted,
     gold:s.gold,stock:[...s.stock],topups:s.topups,goal:s.goals[0],received:s.received[0]||[],messages:s.chats[0]||[],
     scores:[s.points[0]||0,s.points[1]||0],remaining:Math.max(0,(s.pk||s.review)?.end-game.now())||0,
     progress,cast:{data,time:millis,savedAt:Date.now(),other:b,viewer:origin.viewer,people,flow:story.live}
   }
 }
 function status(){
   if(!game.watchable(s.room))return '观众点「进入直播间」切换到其他主播'
   if(!game.live(0))return '主播 A 已下播，可以重新开播或重放本场景'
   if(s.screens[VIEWER].addon==='refill')return '观众选择金额和充值方式，确认购买仅模拟到账'
   if(s.screens[VIEWER].addon==='gift')return '观众选择礼物和数量，点「赠送」'
   if(s.match)return (s.match.accepted.length?label(1-s.match.accepted[0])+' 还需接受':'两位主播分别点「接受」')+'，双方同意后开局'
   if(Object.keys(s.queueAt).length)return label(0 in s.queueAt?1:0)+' 点「PK → 发起随机PK」与对方配对'
   if(s.invite)return label(s.invite.to)+' 响应'+(s.invite.kind==='pk'?' PK ':'连线')+'邀请'
   if(s.addInvite)return '在右侧模拟受邀主播的回应'
   if(s.kickoff||s.replay)return '其余参赛主播全部接受后开局'
   if(s.guestInvite)return '观众接受主播邀请后语音上麦'
   if(s.request!=null)return label(s.request)+(game.view(s.request).panel==='requests'?' 可选择接受或拒绝申请':' 点「连线」处理申请')
   if(s.guest)return '点观众麦位管理连线，或在观众端静音、下麦'
   if(s.pk)return '观众送礼为当前房间计分，点「PK」可以再战或退出'
   if(s.review)return '赛后 60 秒，可点「PK → 再来一局」'
   if(s.link)return '已连线，点「PK」发起对战或邀请更多主播'
   if(story.live==='approval')return '点主播「连线」里的设置，可切换连线审批方式'
   if(story.live==='spotlight')return '主播连线后，发起者点击画面切换全员放大'
   if(story.live==='voice')return '主播 A 点「连线 → 邀请连线」，观众选择是否接受'
   if(story.live==='gift'&&s.goals[0]===12)return '目标已点亮，主播 A 点「礼物」查看本场收礼'
   if(story.live==='mic')return '观众点「连线」，或由主播主动邀请'
   if(['gift','refill'].includes(story.live))return '观众点「礼物」，选择数量并赠送'
   if(story.live==='link'||story.live==='multi')return '主播 A 点「PK → 主播连线 → 邀请连线」'
   if(story.live==='direct')return '主播 A 点「PK → 邀请PK」，由主播 B 回应'
   return '两位主播分别点「PK → 发起随机PK」'
 }

 function settle(before){
   if(before&&s.pk?.id!==before.id){
     const saved=s.history.find(x=>x.id===before.id)
     if(saved){
       saved.duration=before.duration
       saveResultScores({...s,result:saved},people)
     }
   }
   if(s.pk&&s.pk.id!==before?.id)s.points={}
   if(!game.watchable(s.room))s.screens[VIEWER].addon=null
   for(const i of ids)if(game.view(i).panel)game.view(i).addon=null
 }
 function execute(i,op,arg){
   const v=game.view(i),r=game.watch(i),before=s.pk
   const log=msg=>{
     s.event=typeof msg==='string'?msg:msg.name+'：'+msg.text
     const list=s.chats[r]??=[]
     list.push(msg)
     if(list.length>5)list.shift()
   }
   // 赛后按上一局的原阵容邀请，剩余时间不会因新邀请或拒绝而延长。
   if(op==='replay-send'&&s.review&&!s.replay&&s.result?.members.includes(i)){
     const {mode,members,teams}=s.result
     const targets=members.filter(h=>h!==i)
     s.replay={from:i,to:targets[0],members:[...members],targets,accepted:[],teams:{...teams},mode,
       duration:s.result.duration??300000,expires:s.review.end}
     v.panel=''
     for(const h of targets)if(h===0||h===1)game.view(h).panel='replay'
   }else switch(op){
     case 'game':
       v.viaMore=v.panel==='viewer-more';v.panel='';v.addon='game';v.play={}
       break
     case 'play-choice':case 'play-back':case 'play-terms':case 'play-check':case 'play-enter':
       if(v.addon==='game')playAction(v.play,op,arg)
       break
     case 'box-amount':v.boxLayer='amount';break
     case 'box-back':v.boxLayer='';break
     case 'box-rules':v.boxLayer='rules';break
     case 'box-count':
       if([1,5].includes(arg))s.quantity=arg
       v.boxLayer='';break
     case 'chat':case 'gift':case 'received':v.addon=op;break
     case 'refill':
       if(s.teen){s.event='青少年模式暂不可充值';break}
       s.charge=newCharge();v.addon='refill';break
     case 'charge':{
       if(i!==VIEWER||v.addon!=='refill'||!s.charge||s.teen)break
       const [choice,k]=arg.split(':')
       const purchase=chooseCharge(s.charge,choice,Number(k))
       if(!purchase)break
       s.gold+=purchase.yuan*10000
       s.topups.push(purchase)
       s.event='模拟充值成功，到账 '+purchase.yuan+' 万金币。尚未赠送礼物。'
       v.addon=null;s.charge=null
       break
     }
     case 'dismiss':
       if(v.addon==='game'&&v.play.stage){playAction(v.play,'play-back');break}
       if(v.addon==='gift'&&v.boxLayer){v.boxLayer='';break}
       if(v.addon==='game'&&v.viaMore)v.panel='viewer-more'
       v.boxLayer='';v.boxError=''
       if(v.addon==='refill'&&s.charge?.read){s.charge.read=null;break}
       if(v.addon==='refill')s.charge=null
       v.addon=null;break
     case 'message':{
       if(!arg||v.addon!=='chat')break
       const self=i===(origin?.viewer?VIEWER:0)&&!!origin
       const [name,,level]=assets.people[people[i].photo]
       log({name:self?assets.S.name:i===VIEWER?name:people[i].name,level:self?12:level,text:arg,sender:self?null:people[i].photo})
       v.addon=null
       break
     }
     case 'giftTab':
       if(s.giftTab!==arg){s.giftTab=arg;s.quantity=1;s.chosen=arg===2?-1:0}
       v.boxError='';v.boxLayer='';break
     case 'select':
       if(s.giftTab===2&&s.chosen!==arg)s.quantity=1
       v.boxError='';s.chosen=arg;break
     case 'qty':s.quantity=arg;break
     case 'present':{
       if(v.addon!=='gift'||i!==VIEWER)break
       if(s.giftTab===2&&!boxValid(s.chosen,s.quantity)){v.boxError='请先选择互动礼物';break}
       if(s.giftTab===2&&s.teen){v.boxError='青少年模式暂不可赠礼';break}
       const problem=awardGift({wallet:s,progress:s.goals,host:r,scores:s.pk?.members.includes(r)?s.points:null,
         seat:r,gift:gift(),quantity:s.quantity,stockIndex:s.giftTab===3?s.chosen:null})
       if(problem){
         if(!s.teen&&problem.startsWith('余额不足')){s.charge=newCharge(true);v.addon='refill';s.event=problem}
         else s.event=problem
         break
       }
       const [name]=gift()
       log('观众送给'+people[r].name+' '+name+' × '+s.quantity+(s.giftTab===2?boxResult(s.chosen,s.quantity):''))
       ;(s.received[r]??=[]).push(s.event)
       v.addon=null;break
     }
     case 'stop':{
       const watched=s.room===i
       raw(i,op)
       if(!game.live(i)&&watched)s.endedHost=i
       break
     }
     case 'start':
       if(!game.live(i)){
         raw(i,op)
         s.received[i]=[];s.chats[i]=[];s.goals[i]=initialGoal;s.points[i]=0
         delete s.messages[i]
         s.event=label(i)+' 已重新开播'
       }
       break
     case 'back-pk':v.panel='pk';break
     case 'viewer-more':v.panel='viewer-more';break
     case 'guest-back':raw(i,'open-link');break
     case 'close':if(v.panel==='exit')v.panel='pk';else raw(i,op);break
     default:raw(i,op,arg)
   }
   settle(before)
 }

 function addon(i){
   const panel=game.view(i).addon,r=game.watch(i)
   if(!panel)return ''
   const b=(op,title,c)=>btn(side(i)+':'+op,title,c)
   const pink=(op,title)=>b(op,title,'lc-pink')
   const cancel=b('dismiss','取消')
   const dialog=(title,body,actions)=>'<div class="lc-mask" data-live="'+side(i)+':dismiss"></div><div class="lc-sheet" role="dialog" aria-label="'+title+'"><h3>'+title+'</h3>'+body+'<div class="lc-controls">'+actions+'</div></div>'
   if(panel==='received')return dialog('本场收礼',(s.received[r]||[]).slice(-4).map(x=>'<p>'+esc(x)+'</p>').join('')||'<p>暂无礼物</p>',b('dismiss','返回直播间'))
   if(panel==='chat')return roomComposer(side(i))
   if(panel==='game')return playSheet(game.view(i).play,true)
   if(panel==='gift'){
     if(s.giftTab===2)return boxPanel({cast:true,host:esc(people[r].name),gold:s.gold,index:s.chosen,count:s.quantity,layer:game.view(i).boxLayer,error:game.view(i).boxError})
     const nav=tabs.map((n,k)=>b('giftTab:'+k,n,k===s.giftTab?'picked':'')).join('')
     const bag=s.giftTab===3
     const list=gifts[s.giftTab].map(([n,c,e],k)=>b('select:'+k,e+'<strong>'+n+'</strong><small>'+(bag?'剩余 '+s.stock[k]:num(c))+'</small>',k===s.chosen?'picked':'')).join('')
     const qty=[1,10,99].map(n=>b('qty:'+n,'×'+n,n===s.quantity?'picked':'')).join('')
     const issue=s.teen?'青少年模式暂不可赠礼':bag&&s.stock[s.chosen]<s.quantity?'背包礼物数量不足':'余额 '+num(s.gold)+' 金币'
     return dialog('送给 '+esc(people[r].name),'<div class="lc-categories">'+nav+'</div><div class="lc-gifts j-scroll" data-gift-list="'+s.giftTab+'">'+list+'</div><div class="lc-qty">'+qty+'</div><p>'+issue+'</p>',b('refill','充值')+pink('present',bag?'赠送 × '+s.quantity:'赠送 · '+num(gift()[1]*s.quantity)))
   }
   if(panel==='refill')return '<div class="lc-mask" data-live="V:dismiss" aria-label="收起充值"></div>'+
     roomCharge(s.charge,s.gold,(op,k='')=>'data-live="V:charge:'+op+(k===''?'':':'+k)+'"')
 }
 function sync(){
   const point=performance.now(),delta=point-ref
   ref=point
   if(paused||document.hidden)return false
   millis+=delta
   const before=s.pk
   if(!game.tick())return false
   settle(before)
   return true
 }
 function renderDevices(){
   for(const i of ids){
     const id=side(i)
     let section=devices.querySelector('[data-seat="'+id+'"]')
     if(!section){
       section=document.createElement('section')
       section.className='guide-peer'
       section.dataset.seat=id
       section.setAttribute('aria-label',roles[id])
       devices.append(section)
     }
     const tag=i===VIEWER?'观众 · '+caption(i):label(i)+' · '+people[i].name
     const phoneContent=renderPhone(i,display)
     const html='<span class="guide-name">'+esc(tag)+'</span><div class="guide-display lc-display">'+phoneContent+addon(i)+'</div>'
     if(html===section.lastHTML)continue
     // 到时只移除提示，按压中的按钮不可跟着 Toast 一起销毁。
     if(!s.toast[i]&&section.lastHTML?.replace(/<span class="toast" role="status">[^<]*<\/span>/,'')===html){
       section.querySelector('.toast')?.remove()
       section.lastHTML=html
       continue
     }
     const focused=section.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'
     // 同房发言和倒计时改变画面时保留输入节点，不打断另一端正在进行的中文选词。
     if(game.view(i).addon==='chat'&&section.querySelector('.yj-writing')){
       section.querySelector('.yj-room').outerHTML=phoneContent
       section.querySelector('.guide-name').textContent=tag
       section.lastHTML=html
       continue
     }
     const oldGrid=section.querySelector('[data-gift-list]')
     const giftTop=oldGrid?.scrollTop
     const top=section.querySelector('.sheet')?.scrollTop
     const last=section.dataset.panel
     section.lastHTML=html
     section.innerHTML=html
     section.dataset.panel=game.view(i).panel
     const panel=section.querySelector('.sheet')
     if(panel&&top&&last===game.view(i).panel)panel.scrollTop=top
     const grid=section.querySelector('[data-gift-list]')
     if(grid&&grid.dataset.giftList===oldGrid?.dataset.giftList)grid.scrollTop=giftTop
     else if(grid){
       const picked=grid.querySelector('.picked')
       if(picked)grid.scrollTop=Math.max(0,picked.offsetTop-grid.offsetTop+picked.offsetHeight-grid.clientHeight)
     }
     const input=section.querySelector('input[name="search"]')
     if(input&&focused)input.focus({preventScroll:true})
     for(const b of section.querySelectorAll('[data-op],[data-dismiss]')){
       const {op='close',value}=b.dataset
       const suffix=value&&!['random-accept','random-cancel'].includes(op)?':'+value:'' // 动态配对 ID 只用于本轮确认。
       if(!b.closest('[inert]'))b.dataset.live=id+':'+op+suffix
     }
   }
   updateClocks()
 }
 function remoteControls(){
   const pending=s.kickoff??s.replay
   const queued=s.addInvite?(s.addInvite.confirm?[]:[s.addInvite.to]):pending?.targets.filter(h=>EXTRAS.includes(h)&&!pending.accepted.includes(h))||[]
   const controls=queued.map(h=>'<div>'+esc(people[h].name)+' '+btn('V:remote-reply:'+h+':yes','接受')+btn('V:remote-reply:'+h+':no','拒绝')+'</div>').join('')
   const extra=s.pk?.members.find(h=>EXTRAS.includes(h))
   return controls+(s.link?[0,1].filter(i=>game.live(i)&&game.inLink(i)).map(i=>btn('V:away-demo:'+i,i in s.away?'恢复'+label(i):'模拟'+label(i)+' 暂离')).join(''):'')+
    (extra!=null?btn('V:remote-exit:'+extra,'模拟'+esc(people[extra].name)+'退出'):'')
 }

 function draw(){
   el.classList.add('directing','multi','live-cast')
   const timed=game.pending().length
   if(!timed)paused=false
   const fast=s.invite||s.match||s.kickoff||s.addInvite||s.guestInvite||Object.keys(s.away).length?'跳至超时':s.pk?'跳至结算':s.review?'跳过赛后':'跳至超时'
   journey.innerHTML=(entry?'<button data-guide="exit">‹ '+(origin?'返回直播间':'返回原页面')+'</button>':'')+'<div class="lc-guide" aria-live="polite"><b>'+esc(status())+'</b></div>'+
     (timed?btn('freeze',paused?'继续计时':'暂停计时')+btn('skip',fast):'')+
     (previous.length?btn('undo','上一步'):'')+btn('reset','重新开始')+btn('auto',auto?'暂停演示':resume?'继续演示':'自动演示','guide-primary')
   renderDevices()
   const rule=s.request!=null?'观众可撤回申请。主播同意后才上麦；返回单屏仍可查看排队状态。':
     s.guestInvite?'受邀观众有 10 秒响应，拒绝或超时不占用麦位。':
     s.guest?'观众可静音或主动下麦；主播可以静音或断开麦位。':
     s.screens[VIEWER].addon==='game'?'点击玩法阅读须知，也可以选择暂不参与。仅演示入口，不接入真实游戏。':
     s.screens[VIEWER].addon==='gift'&&s.giftTab===2?'点选宝箱后查看礼物说明。每次赠送 1 个或 5 个，流水仅作示例。':
     s.screens[VIEWER].addon==='gift'?'背包礼物只扣库存，其他礼物扣演示金币。亲吻目标按主播独立累计。':
     s.match||Object.keys(s.queueAt).length?'独立匹配 30 秒，配对后双方各有 10 秒确认。仅已接受的一方在对方拒绝后继续等待，截止时间不变。':
     s.invite?'10 秒内由对方响应。指定 PK 可取消邀请，普通主播连线不可撤回。':
     s.review?'结算后 60 秒内任一原参赛主播可邀请再战。拒绝不重置时间，倒计时结束后保留普通连线。':
     s.pk?'只给当前直播间计分。点对方画面查看资料，观众可切换房间。任一方退出会结束本局。':
     s.link?'普通连线不计分。2 人可发起常规 PK；3 至 9 人需同场全员同意。拒绝或超时保留连线。':
     '只在单播时开放观众语音连线。主播可在连线设置中切换审批，或邀请观众上麦。'
   const remote=remoteControls()
   const chapters=Object.entries(milestones[story.live]||{})
   const selected=node??chapters.filter(([n])=>+n<=step).at(-1)?.[0]
   const stops=chapters.map(([n,title])=>btn('jump:'+n,title,+selected===+n?'current':'')).join('')
   const top=notes.querySelector('.contents')?.scrollTop||0
   notes.innerHTML='<header><small>开发说明　/　直播间</small><h2>'+story.title+'</h2><p>'+story.goal+'</p></header>'+
     '<section class="contents"><h3>当前状态</h3><div class="lc-status">'+ids.map(i=>'<div><b>'+label(i)+'</b><span>'+esc(caption(i))+'</span></div>').join('')+'</div>'+
     (stops?'<h3>场景直达</h3><div class="yj-remote lc-stops">'+stops+'</div>':'')+
     (remote?'<h3>模拟响应</h3><div class="yj-remote">'+remote+'</div>':'')+
     (s.event?'<p class="lc-event">'+esc(s.event)+'</p>':'')+
     '<h3>交互规则</h3><p>'+rule+'</p>'+
     '<h3>演示提示</h3><p>按提示操作后可继续演示。选择节点或从头演示会载入独立示例，不覆盖原房间。</p>'+
     '<div class="note-state">本地模拟，不会真实开播或扣款。</div></section>'+
     '<footer><a href="./yunjing-guide.md" data-chapter="broadcast" target="_blank" rel="noopener">查看对应需求'+icon('doc')+'</a></footer>'
   notes.querySelector('.contents').scrollTop=top
   guidePlayback()
   notes.querySelector('.lc-stops .current')?.setAttribute('aria-current','step')
   if(step===story.demo.length){
     journey.querySelector('.lc-guide').classList.add('finished')
   }
 }

 function matchStep(op){
   const expected=story.demo[step]
   if(op===expected)return step+1
   // 两位主播可先后进入、确认。顺序不同也仍能从配对或开局处接上。
   if(['random','retry'].includes(story.live)){
     if(s.pk)return story.live==='random'?6:10
     if(s.match&&!s.match.accepted.length)return story.live==='retry'&&step>=6?8:4
     if(s.match?.accepted.length===1&&s.match.accepted.includes(0)&&step<6)return 5
   }
   return -1
 }
 function guidePlayback(){
   const op=story.demo[step],done=step===story.demo.length
   const target=op&&find(op)
   const canContinue=step>0&&target&&!target.closest('[inert]')
   const button=journey.querySelector('[data-live="auto"]')
   button.textContent=auto?'暂停演示':done?'重新播放':canContinue?'继续演示':step===0?'自动演示':'从头演示'
   const guide=journey.querySelector('.lc-guide b')
   for(const old of el.querySelectorAll('.yj-next-action'))old.classList.remove('yj-next-action')
   for(const seat of devices.querySelectorAll('[data-next]'))seat.removeAttribute('data-next')
   if(devices.querySelector('.yj-writing')){
     guide.textContent='输入内容后发送，点击直播画面收起键盘'
     button.disabled=true
     return
   }
   if(done){
     guide.textContent='演示完成 · '+story.title
     return
   }
   if(!target||target.closest('[inert]'))return
   const seat=op.split(':')[0]
   const role=target.closest('.yj-remote')?'模拟响应':roles[seat]||'演示控制'
   const title=target.getAttribute('aria-label')||target.textContent.trim()
   guide.textContent=role+' · '+title
   if(!auto){
     target.classList.add('yj-next-action')
     target.closest('.guide-peer')?.setAttribute('data-next','')
   }
 }
 function stopAuto(){pointer.cancel();auto=false;resume=false}
 function pause(){if(auto){stopAuto();paused=true;resume=true;draw()}}
 function run(cmd,repaint=true){
   const [seat,op,...values]=cmd.split(':'),i=seats[seat]
   // 发言不消耗匹配步骤，收起后仍可继续原场景。
   const chatting=op==='chat'||op==='message'||(op==='dismiss'&&game.view(i).addon==='chat')
   if(!chatting)node=null
   const device=devices.querySelector('[data-seat="'+seat+'"]')
   const field=device?.querySelector(op==='message'?'.yj-chat-bar input':'input[name="skipMute"]')
   let value=values.join(':')
   if(op==='message'){
     value=field?.value.trim()
     if(!value){field?.focus();return}
   }else if(op==='peer-mute-confirm'&&field?.checked)value=true
   else if(op==='random-cancel'||op==='random-accept')value=s.match?.id??s.queueAt[i]
   else if(/^\d+$/.test(value))value=+value
   previous.push({data:structuredClone(s),millis,step,node,paused})
   // 仅预设演示压缩等候时间，实际手动匹配使用真实经过的时长。
   if(story.live==='retry'&&(auto||!repaint)&&step===2&&cmd==='B:open-pk'){
     millis+=Math.max(0,s.queueAt[0]-game.now()-22000)
   }
   if(previous.length>50)previous.shift()
   if(cmd==='skip'){
     const before=s.pk
     game.advance()
     settle(before)
   }else execute(i,op,value)
   if(!chatting)step=matchStep(cmd)
   if(auto&&(step<0||step>=story.demo.length))stopAuto()
   if(!repaint)return
   draw()
   if(op==='chat'||op==='search')device?.querySelector('.yj-chat-bar input,input[name="search"]')?.focus({preventScroll:true})
 }
 function next(){
   if(!auto)return
   const op=story.demo[step],target=find(op)
   if(!target||target.closest('[inert]')){stopAuto();draw();return}
   const scroll=target.closest('.sheet,.contents')
   if(scroll){
     const t=target.getBoundingClientRect(),box=scroll.getBoundingClientRect()
     if(t.top<box.top||t.bottom>box.bottom)scroll.scrollTop+=t.top-box.top-50
   }
   pointer.play(()=>find(op),()=>{
     if(!auto)return
     if(sync())draw()
     if(!find(op)){stopAuto();draw();return}
     run(op)
     next()
   },pause)
 }
 function click(op){
   if(op.startsWith('jump:')){
     const n=Number(op.slice(5))
     if(!milestones[story.live]?.[n])return
     stopAuto();reset()
     for(const cmd of story.demo.slice(0,n))run(cmd,false)
     step=node=n
     resume=n<story.demo.length;paused=!!game.pending().length
     ref=performance.now()
     return draw()
   }
   if(op==='auto'){
     if(devices.querySelector('.yj-writing'))return
     if(auto)return pause()
     const nextOp=story.demo[step]
     if(step<=0||!nextOp||!find(nextOp))reset()
     node=null
     resume=false;paused=false;auto=true;ref=performance.now();draw();return next()
   }
   if((resume||auto)&&op!=='freeze')paused=false
   stopAuto()
   if(sync()){draw();if(!find(op))return}
   if(op==='reset')reset(true)
   else if(op==='freeze')paused=!paused
   else if(op==='undo'){
     node=null
     const frame=previous.pop()
     if(frame){Object.assign(s,frame.data);millis=frame.millis;step=frame.step;paused=frame.paused;node=frame.node;ref=performance.now()}
   }else return run(op)
   draw()
 }
 function intercept(e){
   if(auto&&e.target.closest('[data-live]:not([data-live="auto"])'))pointer.cancel()
 }
 function search(e){
   if(e.target.name==='search')game.view(seats[e.target.closest('[data-seat]').dataset.seat]).query=e.target.value
 }
 function submit(e){
   if(!e.target.matches('[data-search-form]'))return
   e.preventDefault();click(e.target.closest('[data-seat]').dataset.seat+':search-submit')
 }
 el.addEventListener('pointerdown',intercept,true)
 devices.addEventListener('input',search)
 devices.addEventListener('submit',submit)
 const ticker=setInterval(()=>{if(sync())draw();else updateClocks()},200)
 reset(true)
 draw()
 function stop(){
   el.removeEventListener('pointerdown',intercept,true)
   devices.removeEventListener('input',search)
   devices.removeEventListener('submit',submit)
   clearInterval(ticker)
   stopAuto()
   el.classList.remove('live-cast')
   devices.querySelectorAll('.guide-peer').forEach(x=>x.remove())
 }
 return {click,draw,stop,pause,snapshot}
}
