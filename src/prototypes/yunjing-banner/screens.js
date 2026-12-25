import { giftArt, storeArt } from './item-art.js'
import { createStudio, studioBases } from './studio.js'
import { roomDock } from './room-dock.js'
import { pictureView } from './photo-view.js'
import { numberGoods } from './number-shop.js'
import { boxes, boxPanel, boxValid, boxResult, playAction, playSheet } from './room-interaction.js'
import { amounts, channels, newCharge, roomCharge, chooseCharge } from './room-charge.js'
import { roomComposer, chatLine } from './chat-input.js'
import { createSession, seatRows } from './link-core.js'
import { viewerDuel, roomPrompt, clockText, saveResultScores, scoreSplit, awardGift, startingScores, initialCoins, initialGoal } from './room-state.js'
import { createAccount } from './account.js'
import { createFlows } from './flows.js'
import { entries, entryFor } from './directory.js'
import { createHome, promoGrid, connectPromos } from './home.js'

const people = [
 ['小满同学','星海公会',8,'杭州'],['晴川听雨','南风传媒',14,'杭州'],['橘子汽水','云岸传媒',21,'成都'],
 ['晚风有信','盛夏公会',16,'深圳'],['阿澈','云岸传媒',7,'重庆'],['鲸落听歌','星海公会',19,'上海'],
 ['南枝','拾光公会',8,'长沙'],['白屿','南风传媒',11,'北京'],['七月小禾','盛夏公会',23,'杭州'],['海盐泡泡','',9,'宁波'],
 ['猫猫','',6,'杭州'],['草莓酱','',18,'杭州']
]
const giftList=rows=>rows.map(([name,price])=>[name,price,giftArt(name)])
const gifts = [
 giftList([['桂花',20],['扇子',50],['花灯',100],['情书',200],['水晶鞋',500]]),
 giftList([['恋爱小熊',10000],['心动讯号',20000],['塔罗秘语',50000],['童话梦境',100000],['亲吻',500],['皇冠',500000],['游艇',1000000],['星河',2000000],['鲸际云游',5000000]]),
 boxes,
 giftList([['桂花',0],['情书',0]])
]
const goods = [
 [['露营车',storeArt(0),50000,7],['保时捷',storeArt(1),500000,7],['劳斯莱斯',storeArt(2),5000000,15],['耀世狂狮',storeArt(3),5000000,15],['阿斯顿马丁',storeArt(4),0,30],['赤焰神驹',storeArt(5),0,30]],
 [['海底星光',storeArt(8),500000,7],['璀璨流星',storeArt(9),1000000,7],['无冕之王',storeArt(10),0,7]],
 numberGoods,
 [['真爱天鹅女',storeArt(12),500000,7],['欧皇',storeArt(13),1000000,7],['月光岛屿',storeArt(14),0,30]],
 [['神秘人',storeArt(11),500000,7],['专属铭牌',storeArt(15),0,30]],
 [['云朵来信',giftArt('云朵来信'),50000,7],['春日樱花',giftArt('春日樱花'),80000,7]]
]
const $=s=>document.querySelector(s)
const num=x=>Number(x).toLocaleString('zh-CN')
const coins=x=>x>=10000&&x%10000===0?x/10000+'万':num(x)
const uid=i=>String(1082600+Number(i))
const count=i=>[326,179,128,245,86,196,72,119,65,42][i]
const pos=i=>`${(i-1)%3*50}% ${Math.floor((i-1)/3)*50}%`
const liveNow=i=>i!==8&&i<10
const msgAvatar=i=>i===10?'msg-cat':i===11?'msg-berry':''
const face=(i,w=11)=>`<i aria-hidden="true" class="face ${+i===0?'xiaoman':msgAvatar(+i)}" style="--pos:${pos(i)};width:${w}cqw"></i>`
const pic=i=>`<span class="j-photo ${+i===0?'star-photo':msgAvatar(+i)}" style="--pos:${pos(i)}"></span>`
const stateBar=()=>$('.room .system').outerHTML
const tag=i=>`<b class="j-level">✦ ${people[i][2]}</b>`
const podium=['🥇','🥈','🥉']
const avatarId=n=>people[+n]?+n:0

export function createScreens(api) {
 const {icon:I,esc:E,goBtn:G,act:A,go,back,home,replace,refresh,feedback:toast}=api
 const rooms=new Set('room viewerPK host playing linked onmic'.split(' '))
 const sheets=new Set('hall guildHosts card viewers heat speak miniApps tools effects font share gift mic roomMail beauty panel manage requests pk match result finish verify pay clear logout consent'.split(' '))
 Object.keys(studioBases).forEach(key=>sheets.add(key))
 const under=k=>studioBases[k]||({hall:'mine',beauty:'ready',panel:'host',manage:'host',requests:'host',pk:'host',match:'host',result:'host',finish:'host',verify:'me',pay:'wallet',clear:'settings',logout:'settings',consent:'splash'})[k]||'room'
 const S={
  photos:[9,1,2],traits:{gender:'女',height:'183',weight:'50',birthday:'1996-07-07'},name:'小鲸不熬夜',bio:'在云鲸，遇见同频的你',avatar:9,host:0,follow:new Set([2,5,8]),verified:false,
  posts:[{id:1,owner:1,text:'今晚准备了一首新歌，先放一小段排练花絮。\n你们想在直播间听完整版吗？',album:['mic','keys','music'],time:'今天 16:20',likes:28,replies:[{author:3,text:'今晚见！'}]},
   {id:2,owner:5,text:'城市夜游直播路线',album:['night','alley','lake'],time:'今天 13:10',likes:53,replies:[]},
   {id:3,owner:null,text:'第一次在云鲸记录日常。',pic:9,time:'昨天 18:03',likes:8,replies:[{author:0,text:'欢迎呀'},{author:1,text:'好美的海'},{author:2,text:'晚上见'}]}],
  chats:{10:['在干啥呢'],11:['来我直播间看看']},order:['guildNotice','system',10,11],
  times:{guildNotice:'10:51',system:'09-23',10:'09-23',11:'09-23'},
  help:[],gold:initialCoins,point:65000,amount:0,channel:0,charges:[],exchanges:[],withdrawals:[],
  wealthLevel:12,hostLevel:5,city:'宁波',
  inv:['30','41'],wear:{3:'30'},stock:[12,6],progress:{},effects:true,entry:true,floating:true,sound:true,vibrate:true,font:1,mute:false,
  ignored:new Set(),admins:new Set([1]),blocks:new Set([7]),requests:[3,4,6],seats:[],filter:0,cover:0,title:'今晚一起听歌吧',liveType:0,
  giftNames:[],posted:false,teen:false,cache:'63.88 MB',unread:{system:0,guildNotice:2,accountNotice:0,discipline:0},watched:[]
 }
 const me=(w=13,frame=S.wear[3])=>`<span style="--frame-inset:${w/10}cqw" class="j-avatar ${frame?'framed frame-'+frame:''}">${face(S.avatar,w)}</span>`
 const title=(k,t='')=> t||entries[k].name
 const row=(op,text,suffix='',key='',ic='')=>A(op,`${ic?I(ic):''}<span>${text}</span><small>${suffix}</small>${I('more')}`,key,'j-row')
 const link=(key,txt='',extra='',ic='')=>row('nav',title(key,txt),extra,key,ic)
 const block=(s,cls='')=>`<div class="j-block ${cls}">${s}</div>`
 const label=s=>`<h3 class="j-label">${s}</h3>`
 const para=s=>`<p class="j-desc">${s}</p>`
 const big=(op,txt,key='')=>A(op,txt,key,'j-btn')
 const input=(id,ph,v='',type='text',max=40)=>`<input id="${id}" type="${type}" maxlength="${max}"${['points','withdraw-value'].includes(id)?' inputmode="numeric"':''} aria-label="${ph}" placeholder="${ph}" value="${E(v)}" autocomplete="off">`
 const tabs=(names,sel,op='tab',start=0)=>`<div class="j-tabs">${names.map((x,i)=>A(op,x,i+start,+sel===i+start?'on':'')).join('')}</div>`
 const toggle=(key,txt)=>A('toggle',`<span>${txt}</span><i class="j-switch ${S[key]?'on':''}"></i>`,key,'j-row')
 const empty=(msg,dest='',cta='')=>`<div class="j-empty">${I('explore')}${msg}${dest?G(dest,cta):''}</div>`
 const header=(t,right='')=>`<div class="j-head">${A('back',I('back'))}<b>${t}</b>${right||'<span></span>'}</div>`
 const landing=createHome({A,G,I,people,count,pic,face})
 const bar=k=>landing.bar(k,Object.values(S.unread).reduce((a,b)=>a+b,0))
 const view=(t,s,opts={})=>`<div class="j-page ${opts.cls||''}">${stateBar()}${opts.head??header(t,opts.right)}${opts.top||''}<div class="j-scroll">${s}</div>${opts.bottom||''}</div>`
 const main=(k,s,head,top='')=>view('',s,{head,top,cls:'j-'+k,bottom:bar(k)})
 const follow=i=>A('follow',S.follow.has(i)?'已关注':'＋ 关注',i,'j-follow'+(S.follow.has(i)?' done':''))
 const ids=[0,1,2,3,4,5,6,7,8,9]
 const fanIds=ids.slice(0,6)
 const person=(i,sub='',tail='',dest='profile')=>`<div class="j-person">${G(dest,face(i)+`<span><b>${people[i][0]}</b><small>${sub||'ID：'+uid(i)}</small></span>`,i)}${tail}</div>`
 const titleOf=i=>i==null?E(S.name):people[i][0]
 const card=(i,large=false,sub='')=>A('room',`${pic(i)}<span class="j-ribbon">${large?'♛ 热门推荐':sub}</span>
   <span class="j-capt">${tag(i)}<b>${people[i][0]}</b><small>${people[i][1]}</small></span>
   ${large?`<em class="j-reco">${face(5,7)}鲸落听歌</em>`:''}`,i,'j-cover'+(large?' feature':''))
 const grid=list=>`<div class="j-cards">${list.map((i,n)=>card(i,false,landing.inDuel(i)?'PK 对抗':n===0?'✦ Top1':'')).join('')}</div>`
 function browse(p){
   if(p.key==='following'){
     const list=[...S.follow].filter(i=>p.tab?!liveNow(i):liveNow(i))
     return view('关注',!list.length?empty('暂无内容','home','去看看直播'):p.tab?block(list.map(i=>person(i,'暂未开播',follow(i))).join('')):block(landing.compact(list)),{top:tabs(['已开播','未开播'],p.tab)})
   }
   const active=p.channel||0
   return main('home',(active?'':promoGrid())+landing.cards(landing.sets[active],!active&&!p.mode,active===1),landing.header(active))
 }
 function searchResults(q,editing=false){
   q=q.trim()
   const found=ids.filter(i=>[people[i][0],uid(i),i===0?'666888':''].some(s=>s.includes(q)))
   if(!q){
     const history=S.recent.length?block(`<div class="lh-history"><b>搜索记录</b>${editing?A('erase','全部删除','all'):''}${A('edit-history',editing?'完成':'删除')}</div>`+
       `<div class="wave-chips search-words">${S.recent.map((word,i)=>'<span>'+(editing?A('erase',E(word)+' ×',i,'','删除 '+word):A('keyword',E(word),i))+'</span>').join('')}</div>`):''
     return history+block(label('推荐主播')+landing.compact([0,1]))
   }
   if(!found.length)return `<div class="lookup-empty"><div>${I('doc')}${I('search')}</div>暂无内容</div>`
   return found.map(i=>`<div class="lookup-item">${G('profile',face(i,12)+`<span><b>${people[i][0]}</b> ${tag(i)}<small>ID：${uid(i)}</small></span>`,i)}
     ${liveNow(i)?A('room','<i class="online-bars"></i>',i,'','直播中，进入直播间'):follow(i)}</div>`).join('')
 }
 function remember(q){
   if(q?.trim())S.recent=[q.trim(),...S.recent.filter(w=>w!==q.trim())].slice(0,8)
 }
 function rank(p){
   const names=p.key==='heat'?['日榜','周榜','月榜']:['主播榜','用户榜','公会榜']
   // 保持 0/1/2 对应日、周、月；用户榜从周榜开始，不影响其他榜单的周期。
   const userBoard=p.key==='ranking'&&p.tab===1
   const range=p.range||(userBoard?1:0)
   const periods=userBoard?tabs(['周榜','月榜'],range,'range',1):tabs(['日榜','周榜','月榜'],range,'range')
   if(p.tab===2&&p.key==='ranking'){
     const groups=[...new Set(ids.map(i=>people[i][1]).filter(Boolean))]
     const list=groups.map((_,n)=>groups[(n+(p.range||0))%groups.length])
     const entry=(n,top)=>{
       const title=list[n],id=people.findIndex(row=>row[1]===title)
       const amount=(135-n*11)*(p.range===2?26:p.range===1?6:1)+'万'
       const info=top?face(id,n?15:19)+'<b>'+podium[n]+'</b><span>'+title+'</span><small>'+amount+'</small>':
         face(id)+'<span><b>'+title+'</b><small>第 '+(n+1)+' 名</small></span>'
       return top?'<div class="guild-place">'+info+'</div>':'<div class="j-person">'+info+'<b>'+amount+'</b></div>'
     }
     return tabs(names,p.tab)+periods+
       '<div class="j-podium">'+[1,0,2].map(n=>entry(n,true)).join('')+'</div>'+
       block(list.slice(3).map((_,j)=>entry(j+3,false)).join(''))
   }
   const offset=(p.tab*3+range)%10
   const order=ids.map(i=>(i+offset)%10)
   return tabs(names,p.tab)+(p.key==='ranking'?periods:'')+
   `<div class="j-podium">${[1,0,2].map(n=>G('profile',face(order[n],n===0?19:15)+`<b>${podium[n]}</b>${people[order[n]][0]}`,order[n])).join('')}</div>`+
   block(order.slice(3).map((i,n)=>person(i,'第 '+(n+4)+' 名',`<b>${p.key==='heat'?'••••••':(97-n*8+offset)+'万'}</b>`)).join(''))+
   (p.key==='heat'?block('我的贡献流水　3,200'):'')
 }
 const composer=(ph='说点什么…',op='send',value='')=>`<div class="j-foot j-compose">${input('typed',ph,value,'text',160)}${big(op,'发送')}</div>`
 const albumPhoto=id=>`<span class="lh-photo photo-${id}" role="img" aria-label="动态配图"></span>`
 const mediaOf=x=>x.album??(x.pic!=null?[x.pic]:[])
 const frame=id=>isNaN(+id)?albumPhoto(id):pic(id)
 const byline=(x,brief=false)=>G(x.owner==null?'mine':'profile',(x.owner==null?me(brief?9.5:10):face(x.owner,brief?9.5:10))+`<span><b>${titleOf(x.owner)}</b>${brief?'':`<small>${x.time}${x.owner!=null?' · '+people[x.owner][3]:''}</small>`}</span>`,x.owner??'')
 const likeKey=x=>A('like',I('heart')+(x.likes||''),x.id,x.liked?'liked':'',x.liked?'取消点赞':'点赞')
 const sharePost=x=>G('share',I('share'),'post:'+x.id)
 function post(x){
   const imgs=mediaOf(x),reply=x.replies[0]
   return `<article class="j-post">
     <div class="j-person">${byline(x)}</div>
     ${x.text?G('detail',E(x.text),x.id):''}
     ${imgs.length?`<div class="lh-album">${imgs.map(id=>G('picture',frame(id),id)).join('')}</div>`:''}
     <div class="j-meta">${likeKey(x)}${x.replies.length?G('detail',I('msg')+x.replies.length,x.id):''}${sharePost(x)}
       ${G('detail',I('edit')+'评论',x.id)}</div>
     ${reply?G('detail',(reply.author==null?me(4.6):face(reply.author,4.6))+'<b>'+titleOf(reply.author)+'</b><span>'+E(reply.text)+'</span><small>回复</small>',x.id):''}</article>`
 }
 function detail(p){
   const x=postBy(p.arg),imgs=mediaOf(x),cur=p.photo||0
   const head=`<div class="day-head">${A('back',I('back'))}${byline(x,true)}${x.owner==null?'':follow(x.owner)+A('post-options',I('dots'),'','','更多')}</div>`
   const menu=p.menu?`<div class="day-mask">${A('post-options','','','','关闭')}<div>${A('flag-post',I('flag')+'举报',x.owner)}${A('post-options',I('close')+'取消')}</div></div>`:''
   const gallery=imgs.length?`<div class="day-media">${G('picture',frame(imgs[cur]),imgs[cur])}<div>${imgs.map((id,j)=>A('day-pick',frame(id),j,j===cur?'on':'','查看第'+(j+1)+'张')).join('')}</div></div>`:''
   const replies=x.replies.map(({author,text,replyTo,liked},i)=>`<div class="post-reply">${G(author==null?'mine':'profile',author==null?me(8.6):face(author,8.6),author??'')}<div><b>${titleOf(author)}</b>${replyTo!=null?' 回复 '+E(replyTo):''}<p>${E(text)}</p><small>${author==null?'刚刚':x.time}　${A('reply','回复',i)}</small></div>${A('reply-like',I('heart')+(liked?1:''),i,liked?'liked':'','点赞评论')}</div>`).join('')
   const count=x.likes-(x.liked?1:0)
   const strip=[0,2,5,3].slice(0,count).map(i=>G('profile',face(i,5.7),i)).join('')
   const target=p.replyIndex!=null?titleOf(x.replies[p.replyIndex].author):''
   const bottom=`<div class="day-foot">${I('edit')}${input('typed',target?'回复 '+target:'说点什么…',p.typed,'text',160)}${target?A('cancel-reply',I('close'),'','','取消回复'):''}${big('comment','发送')}${sharePost(x)}${likeKey(x)}</div>${menu}`
   return view('',gallery+block(`<p>${E(x.text)}</p><small>${x.time}${x.owner!=null?' · '+people[x.owner][3]:''}</small>`)+block(`<b>${x.replies.length} 条评论</b><div class="day-liked">${x.liked?me(5.7):''}${strip}<small>${x.likes} 人喜欢</small></div>`+(replies||para('还没有评论，来说点什么吧'))),{cls:'day-detail',head,bottom})
 }
 function composePost(p){
   const imgs=p.images||[],draft=p.draft||''
   const selected=imgs.map(id=>`<span>${G('picture',frame(id),id)}${A('post-image',I('close'),id,'','移除照片')}</span>`).join('')
   const picker=p.picker?block(`<b>选择示例图片</b>${choosePic('post-image')}${A('open-images','完成')}`,'day-picker'):''
   return view('编辑动态',label('填写文案要求')+`<div class="day-input"><textarea id="draft" maxlength="500" placeholder="正文跟配图一样重要哦！">${E(draft)}</textarea><small><span id="draft-count">${draft.length}</span>/500</small></div>`+label('上传图片')+
   `<div class="day-selected">${selected}</div>`+A('open-images',I('plus')+'添加图片','','day-upload')+picker,{cls:'day-form',bottom:`<div class="day-submit">${big('publish','发布')}</div>`})
 }
 const postBy=id=>S.posts.find(x=>x.id===+id)||S.posts[0]
 const choosePic=(key,v)=>`<div class="j-pics">${ids.map(i=>A(key,pic(i),i,v===i?'on':'',(key==='avatar'?'头像':'图片')+(i+1))).join('')}</div>`
 // 列表与详情共用一条示例通知；签收状态只在当前原型内生效。
 const notifications={
   system:[
     ['热门卡到账通知','热门卡已发放到账户，请查收。','06-26'],
     ['系统公告','云鲸直播服务公告已更新，请留意最新说明。','06-24']
   ],
   guildNotice:[
     ['公会公告','开播前请先查看主播规范，遵守平台直播规则。','06-26'],
     ['入会通知','你已加入公会，可前往公会中心查看公会信息。','06-25']
   ],
   accountNotice:[
     ['充值到账通知','充值了******，已到账******币。','06-26'],
     ['工资到账通知','工资已发放到账户，请查收。','06-26']
   ],
   discipline:[
     ['违规提醒','请查看提醒内容及对应的平台规则。','06-26'],
     ['处罚结果通知','处理结果已更新，请查看通知详情。','06-25']
   ]
 }
 function notificationPage(p){
   const k=p.key
   const badge=key=>`<i class="msg-icon type-${key}"></i>`
   if(Object.hasOwn(notifications,k)){
     return view(entries[k].name,notifications[k].map(([title,body,date],n)=>
       G('noticeDetail',`${badge(k)}<span><b>${title}</b><small>${body}</small></span><time>${date}${I('more')}</time>`,k+':'+n)
     ).join(''),{cls:'notice-list'})
   }
   const [key,index]=(p.arg||'accountNotice:0').split(':')
   const [title,body,date]=notifications[key][index]
   const action=key==='accountNotice'&&index==='1'?
     (S.receivedWage?G('wage','已签收，查看结算明细'):A('receipt','请签收')):
     key==='guildNotice'?A('broadcast','公会中心','union'):
     key==='discipline'?G(index==='0'?'penalty':'feedback',index==='0'?'查看规范':'投诉与建议'):''
   return view('通知详情',`<div class="notice-from">${badge(key)}<span><b>${title}</b><small>2026年${+date.slice(0,2)}月${+date.slice(-2)}日 13:13</small></span></div>
     <div class="notice-copy">${body}${action}</div>`,{cls:'notice-detail'})
 }
 function friendRows(query=''){
   const friends=fanIds.filter(id=>S.follow.has(id))
   const q=query.trim()
   const rows=friends.filter(id=>[people[id][0],uid(id),id===0?'666888':''].some(value=>value.includes(q)))
     .map(id=>person(id,'',A('follow','取关',id,'j-follow done'))).join('')
   return `<div class="mutual-count">当前互关人数 ${friends.length}</div>`+(rows||empty(q?'暂无匹配的好友':'暂无互关好友'))
 }
 function community(p){
  const k=p.key, i=avatarId(p.arg||2)
  if(k==='feed'){
    const head=`<div class="j-head social-head"><b>云鲸广场</b>${G('publish',I('plus')+'发动态')}</div>`
    const list=p.tab?S.posts.filter(x=>S.follow.has(x.owner)):S.posts
    return main(k,list.map(x=>post(x)).join('')||empty('暂无关注动态','home','去看看直播'),head,tabs(['推荐','关注'],p.tab))
  }
  if(k==='publish')return composePost(p)
  if(k==='picture')return pictureView(p.arg||'mic',frame)
  if(k==='detail')return detail(p)
  if(k==='messages'){
   const switches=['消息','好友'].map((label,n)=>`<button data-action="tab" data-arg="${n}" aria-pressed="${p.tab===n}">${label}</button>`).join('')
   const head=`<div class="inbox-title"><div class="inbox-tabs" role="group" aria-label="消息与好友">${switches}</div>${G('feedback',entries.feedback.name)}</div>`
   if(p.tab===1){
     const search=`<label class="inbox-find friend-find">${I('search')}${input('friend-query','请输入昵称/ID/靓号',p.friendQuery,'search')}</label>`
     return main(k,`<div class="inbox-friends">${friendRows(p.friendQuery)}</div>`,head,search)
   }
    const search=A('nav',I('search')+'请输入昵称/ID/靓号','inboxSearch','inbox-find')
    const shortcuts=['system','guildNotice','accountNotice','discipline'].map(key=>
      G(key,`<span class="msg-icon type-${key}"></span>${entries[key].name}`)).join('')
    const threads=S.order.map(id=>{
      const notice=typeof id==='string'
      const guild=id==='guildNotice'
      const name=notice?(guild?'公会消息':'系统通知'):people[id][0]
      const avatar=notice?`<i class="msg-icon ${guild?'msg-family':'msg-system'}"></i>`:face(id,12)
      const summary=guild?notifications.guildNotice[0][1]:notice?'欢迎来到云鲸直播':S.chats[id].at(-1)
      const unread=S.unread[id]||0
      return G(notice?id:'chat',`${avatar}<span><strong>${name}</strong><small>${E(summary)}</small></span>
        <div class="inbox-meta"><time>${S.times[id]||'刚刚'}</time>${unread?`<b aria-label="${unread}条未读">${unread}</b>`:''}</div>`,notice?'':id)
    }).join('')
    return main(k,`<div class="inbox-types">${shortcuts}</div><div class="inbox-list">${threads}</div>`,head,search)
  }
  if(k==='noticeDetail'||Object.hasOwn(notifications,k))return notificationPage(p)
  if(k==='support'||k==='chat'){
    const help=k==='support', arr=help?S.help:S.chats[i]||[]
    const msgs=arr.map((x,n)=>{
      const mine=help||n>0||!msgAvatar(i)
      const match=p.find&&x.includes(p.find)
      const words=match?x.split(p.find).map(E).join(`<mark>${E(p.find)}</mark>`):E(x)
      return `<div class="j-chat ${mine?'out bubble-'+(S.wear[5]||'default'):''}">${mine?G('mine',me(9)):G('profile',face(i,9),i)}<div>${words}</div></div>`
    }).join('')
    return view(help?'联系客服':people[i][0],
      (help?block('<b>人工客服</b>'+para('周一至周六 10:00–20:00，周日休息。')):arr.length?`<p class="chat-time">${S.times[i]||'刚刚'}</p>`:'')+
      (msgs||empty(help?'还没有聊天记录':'发条消息，打个招呼吧')),
      {right:help?'':G('profile',I('me'),i),bottom:composer('输入消息…','send',p.typed)})
  }
 }
 const fansOf=i=>520+i*73+Number(S.follow.has(i))
 function biography(p,i,own){
   const a=own?S.avatar:i
   const photos=own?S.photos:[i,(i+1)%10,(i+2)%10]
   const cover=photos[p.cover||0]??a
   const portrait=own?me(16.6):face(a,18)
   const profileTags=own?S.tags:['人美声甜','外向孤独患者','A4腰','情绪化']
   const bio=own?E(S.bio)||'暂未填写简介':people[i][3]+' · '+(people[i][1]||'自由主播')
   const stats=own?G('follows',`<b>${S.follow.size}</b>关注`)+G('fans',`<b>${fanIds.length}</b>粉丝`):`<span><b>36</b>关注</span><span><b>${fansOf(i)}</b>粉丝</span>`
   const live=!own&&liveNow(i)?A('room','<i class="online-bars"></i> 直播中',i,'bio-onair'):''
   const gallery=`<div class="bio-photo">${G('picture',pic(cover),cover)}${live}<div>${photos.map((id,n)=>A('view-cover',pic(id),n,n===(p.cover||0)?'selected':'','照片'+(n+1))).join('')}</div></div>`
   const wealth=own?S.wealthLevel:people[i][2],host=own?S.hostLevel:1
   const user=`<div class="bio-person">${G('picture',portrait,a)}<div><b>${titleOf(own?null:i)}</b>
     <small>ID: ${own?'1098216':uid(i)} <span>${I('gem')}Lv.${wealth}</span><span>${I('crown')}Lv.${host}</span></small></div></div>`
   const traits=own?S.traits:{gender:'女',height:'183',weight:'50'}
   const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
   const age=own?Number(today.slice(0,4))-Number(traits.birthday.slice(0,4))-Number(today.slice(5)<traits.birthday.slice(5)):21
   const meta=`<div class="bio-traits"><span>${I(traits.gender==='女'?'female':'me')}${E(traits.gender)}${age>0&&age<120?' · '+age+'岁':''}</span><span>${I('pin')}${own?S.city:people[i][3]}</span><span>${I('ruler')}${E(traits.height)}cm · ${E(traits.weight)}kg</span></div>`
   const tags=`<div class="bio-traits tags">${profileTags.map(t=>`<span>${E(t)}</span>`).join('')}</div>`
   const guild=own?(S.guildMode>=3?S.guildName:''):people[i][1]
   const guildId=own?S.guildId:flows.guildId(guild)
   const guildTile=guild?`<div class="bio-guild"><span>${E(guild)}</span>${guildId?'<b>ID '+guildId+'</b>':''}</div>`:''
   const tiles=`<div class="bio-tiles">
     <div class="bio-level">财富等级 · Lv.${wealth}<b>${wealth}富</b></div>
     <div class="bio-level">主播等级 · Lv.${host}<b>${host}皇冠</b></div>
     ${guildTile}${G('hall','礼物展馆<b>'+face(0,5.1)+face(2,5.1)+'</b>',own?'self':i)}</div>`
   const list=S.posts.filter(x=>x.owner===(own?null:i))
   const menuItems=own?G('share','分享主页','mine'):G('chat','私信',i)+G('share','分享主页',i)+G('complaint','举报','user:'+i)+
     (p.mode?A('bio-kick','踢出',i)+A('flow',S.muted.has(i)?'解除禁言':'禁言','mute:'+i):'')+
     (p.mode?A('flow',S.blocks.has(i)?'解除拉黑':'拉黑','block:'+i):A('ignore',S.ignored.has(i)?'解除拉黑':'拉黑',i))
   const menu=p.menu?`<div class="bio-mask">${A('bio-menu','','','','关闭')}<div>${menuItems}</div>${A('bio-menu','取消')}</div>`:''
   const contact=G('chat',I('msg')+' 发消息',i)+A('follow',S.follow.has(i)?I('check')+' 已关注':'关注Ta',i,S.follow.has(i)?'active':'')
   const head=`<div class="bio-head">${A('back',I('back'))}${A('bio-menu',I('dots'),'','','更多')}</div>`
   return view('',gallery+`<div class="bio-body"><div class="bio-overview">${user}<p>${bio}</p>
    <div class="bio-numbers">${stats}</div>${meta}${own&&profileTags.length?G('tagEdit',tags):tags}</div>
    ${tabs([own?'关于我':'关于Ta','动态'],p.tab)}${p.tab?list.map(x=>post(x)).join('')||empty('暂未发布动态'):tiles}</div>`,
     {cls:'bio-page'+(own?' bio-self':''),head,bottom:`<div class="bio-contact">${own?G('edit','编辑资料'):contact}</div>${menu}`})
 }
 function editProfile(p){
   const traits=p.traits??={...S.traits}
   const images=p.photos??=[...S.photos]
   const avatar=A('edit-photo','头像'+face(p.avatar??S.avatar,13)+I('more'),'avatar','bio-avatar')
   const album=`<div class="edit-title">更多形象展示<small>最多 3 张</small></div><div class="edit-photos">${images.map((id,n)=>A('edit-photo',pic(id),n,'','更换照片'+(n+1))).join('')}${images.length<3?A('edit-photo',I('plus')+'添加照片','add'):''}</div>`
   const picker=p.picker!=null?`<div class="edit-picker">${choosePic(p.picker==='avatar'?'avatar':'photo-select')}${!isNaN(+p.picker)?A('del-image','删除照片'):''}${A('edit-photo','取消','cancel')}</div>`:''
   const field=(label,id,control)=>`<label class="edit-row" for="${id}">${label}${control}${I('more')}</label>`
   return view('编辑资料',block(avatar+album+picker)+block(`<b>基本资料</b>`+
     field('昵称','nick',input('nick','请输入昵称',p.nick??S.name,'text',14))+
     field('签名','intro',input('intro','个人简介',p.intro??S.bio))+
     [['性别','gender'],['生日','birthday'],['身高','height'],['体重','weight']].map(([name,key])=>field(name,key,
       key==='gender'?`<select id="gender"><option>${traits.gender}</option><option>${traits.gender==='女'?'男':'女'}</option></select>`:
       input(key,name,traits[key],key==='birthday'?'date':'text',key==='birthday'?10:3)+(key==='height'?'cm':key==='weight'?'kg':''))).join('')+
     link('tagEdit','个性标签','已选 '+(p.tags||S.tags).length+' 项')),{cls:'edit-bio',right:A('save','保存','','post-submit')})
 }
 function personal(p){
   const k=p.key,i=avatarId(k==='profile'&&p.arg===''?1:p.arg),own=k==='mine'
   if(k==='me'){
     const posts=S.posts.filter(x=>x.owner==null)
     const likes=posts.reduce((sum,x)=>sum+x.likes,0)
     const comments=posts.reduce((sum,x)=>sum+x.replies.filter(r=>r.author!=null).length,0)
     const counts=G('follows','关注 <b>'+S.follow.size+'</b>')+G('fans',`粉丝 <b>${fanIds.length}</b>`)+
       `<span>获赞 <b>${likes}</b></span><span>评论 <b>${comments}</b></span>`
     const tools=[['level','等级'],['noble','贵族'],['store','商城'],['bag','背包']]
     const head=`<div class="j-mehead">${G('picture',me(16)+'<span class="sr-only">查看头像</span>',S.avatar)}
       <span><b>${E(S.name)}</b><small>ID: 1098216</small><em>${S.guildMode===4?'公会长 · ':''}等级 ${S.wealthLevel}</em></span>
       ${A('nav','个人主页 ›','mine')}</div>`
     return main(k,`<div class="j-counts">${counts}</div>`+
      A('nav','至尊爵位 · 尊享体验，立即查看','noble','j-goldbar')+
      `<div class="j-bill">${G('wallet','我的钱包<small>'+coins(S.gold)+' ›</small>')}${G('invite','邀请收益<small>查看明细 ›</small>')}</div>`+
      `<div class="lh-centers">${A('broadcast','主播中心','anchor')}${A('broadcast','公会中心','union')}</div>`+
      `<div class="lh-common"><b>常用功能</b><div>${tools.map(([id,name])=>G(id,`<i></i>${name}`)).join('')}</div></div>`+
      block(row('my-rank','榜单','','','chart')+row('my-posts','我的动态','','','heart')+
        link('support','客服','','headset')+link('verify','实名认证',S.verified?'已认证':'','lock')+link('settings','','','settings')),head)
   }
   if(own||k==='profile')return biography(p,i,own)
   if(k==='edit')return editProfile(p)
   if(k==='follows'||k==='fans'){
     const arr=k==='follows'?[...S.follow]:fanIds
     return view(entries[k].name,arr.length?block(arr.map(n=>person(n,'',follow(n))).join('')):empty('暂无关注','home','发现主播'))
   }
   if(k==='hallRule')return view('展馆规则',block(label('每周点亮')+para('按礼物分别累计收到数量。达到目标即可点亮，每周一 00:00 重新统计。')+label('展馆晋级')+para('甄选展馆连续 2 周满馆，可晋级巅峰展馆。')))
   if(k==='naming')return view('冠名用户',block(label(p.arg||'桂花')+person(4,'本周赠送 100 份',tag(4))))
 }
 function hallSheet(p){
     const names=['桂花','扇子','花灯','情书','恋爱小熊','踏青鹿鸣','心动讯号','榴莲','多喝水','塔罗秘语','狂欢夏日','盛世烟火','童话梦境','青鸾琴语','画中清澜']
     const owner=p.arg==='self'?E(S.name):p.arg!==''&&people[p.arg]?people[p.arg][0]:''
     return A('back','','','j-backdrop','关闭展馆')+`<section class="j-sheet hall-sheet" role="dialog" aria-label="礼物展馆">
       <div class="hall-heading"><b>${owner?owner+' · ':''}甄选展馆</b>${G('hallRule','查看规则')}${A('back',I('close'),'','','关闭')}</div>
       <div class="j-scroll">${block(label('本周已点亮 2 / 15')+`<div class="j-gifts">${names.map((n,i)=>{
        const item=`${giftArt(n)}${n}<small>${i<2?100:0}/${i<4?100:1}</small>`
        return i<2?G('naming',item+'<small>查看冠名</small>',n):'<div>'+item+'</div>'
       }).join('')}</div>`+para('每周一 00:00 重置，连续 2 周满馆可晋级巅峰展馆。'))}</div></section>`
 }
 function hero(label,value,sub,cls=''){
   return `<div class="j-hero ${cls}">${label}<strong>${value}</strong><small>${sub}</small>${I('star')}</div>`
 }
 const cnTime=()=>new Date(api.now()+8*3600000).toISOString().slice(0,19).replace('T',' ')
 const records=(arr,emptyText)=>arr.length?block(arr.map(([t,sub,v])=>`<div class="j-record"><span>${t}<small>${sub}</small></span><b>${v}</b></div>`).join('')):empty(emptyText)
 // 预览和提交共用计算口径，拒绝小数、科学计数法和不足以换到 1 金币的输入。
 function conversion(input){
   const q=Number(input)
   if(!/^\d+$/.test(input)||!Number.isSafeInteger(q)||q<1)return {error:'请输入正整数积分'}
   if(q>S.point)return {error:'积分余额不足'}
   const out=Math.floor(q*94/100)
   if(out<1)return {error:'可得金币不足 1 枚，请增加兑换积分'}
   return {q,out}
 }
 function conversionHint(value){
    const {out,error}=conversion(value)
    return `<span>预计到账</span><b>${out?num(out):'—'} 金币</b>`+
     (value&&error?`<small role="alert">${error}</small>`:'')
 }
 const receipt=(rows)=>`<div class="yj-receipt">${rows.map(([label,value])=>`<div><span>${label}</span><b>${value}</b></div>`).join('')}</div>`
 const categories=['座驾','进场','靓号','头像框','特权','气泡']
 const catalog={store:[0,1,2,3,4,5],bag:[0,1,2,3,4,5]}
 function shopFrame(p){
   const bag=p.key==='bag',target=bag?'store':'bag'
   const which=catalog[p.key][p.tab]
   // 展示顺序与商品编号分开，跨商城/背包切换时仍以商品类别定位。
   const order=bag?[3,0,1,2,4,5]:catalog.store
   const strip=order.map(x=>A('shop-tab',`<i class="shop-${['car','entry','no','frame','gift','sign'][x]}"></i><span>${bag&&x===1?'进场飘条':categories[x]}</span>`,x,'shop-cat '+(x===which?'on':''))).join('')
   const head=`<div class="j-head">${A('back',I('back'))}<b>${bag?'背包':'商城'}</b><div>${A('catalog',bag?'商城':'背包',target)}</div></div>`
   return {cls:bag?'shop-ui':'shop-ui store-catalog',head,top:`<div class="shop-strip">${strip}</div>`}
 }
 function collection(p,selected=''){
   const bag=p.key==='bag',target=bag?'store':'bag'
   const which=catalog[p.key][p.tab]
   const list=goods[which].map((_,i)=>''+which+i)
   const items=list.map(code=>{
     const [name,illustration,cost,days]=goods[code[0]][code.slice(1)]
     const has=S.inv.includes(code)
     if(bag&&!has)return ''
     const worn=S.wear[code[0]]===code
     const state=worn?'已佩戴':has?'已拥有':cost?'<i class="fund-icon coin"></i>'+coins(cost):'活动获取'
     return G(bag?'wear':'product',`<div class="shop-tile ${selected===code?'picked':''}"><small>${days?days+'天':'已领取'}</small>${code[0]==='2'?'<i class="shop-no"></i>':illustration}</div><b>${name}</b><small>${state}</small>`,code)
   }).join('')
   const content=items?`<div class="shop-grid">${items}</div>`:empty('还没有'+categories[which]+'装扮')+big('catalog','前往商城',target)
   return view('',content,shopFrame(p))
 }
 function product(p){
    const bag=p.key==='wear'
    const code=p.arg||(bag?'30':'00'),type=+code[0]
    const [name,illustration,cost,days]=goods[type][code.slice(1)]
    const has=S.inv.includes(code),worn=S.wear[type]===code
    const current=S.wear[type]
    const status=worn?'已佩戴':has?'已拥有':cost?'可购买':'活动获取'
    let info,cta
    if(bag&&has){
      info=para(worn?'已佩戴，取消后装扮仍保留在背包。':current?'佩戴后将替换「'+goods[type][current.slice(1)][0]+'」。':'佩戴后可在背包中取消。')
      cta=big('wear',worn?'取消佩戴':'立即佩戴',code)
    }else if(has){
      info=para('已放入背包，可以直接查看和管理。')
      cta=big('owned-item','查看我的'+categories[type],code)
    }else if(cost){
      const missing=cost-S.gold
      info=receipt([['商品价格',num(cost)+' 金币'],['金币余额',num(S.gold)+' 金币'],missing>0?['还差',num(missing)+' 金币']:['购买后余额',num(-missing)+' 金币']])
      cta=big('buy',missing>0?'余额不足，去充值':'确认购买',code)
    }else{
      info=para('仅限活动获取，不支持金币购买。')
      cta=big('back','我知道了')
    }
    const art=type===3?me(40,code):type===5?`<span class="yj-bubble bubble-${code}">欢迎来到云鲸</span>`:type===2?`<strong>靓 ${name}</strong>`:illustration
    const key=bag?'bag':'store'
    const grid=collection({key,tab:catalog[key].indexOf(type)},code)
    return `<div class="shop-back" inert>${grid}</div><div class="ui-shade bottom"><button class="shop-dismiss" data-action="back" aria-label="关闭预览"></button><section class="shop-detail" role="dialog"><div class="shop-art">${art}</div><h3>${name}</h3>${para(categories[type]+(type===2?' · 30 天未登录将被收回':' · 有效期 '+days+' 天')+' · '+status)}${info}${cta}</section></div>`
 }
 const balance=()=>hero('金币余额',num(S.gold),'金币')
 const payTabs=k=>tabs(['金币','积分'],k==='points'?1:0,'wallet-tab')
 function assets(p){
   const k=p.key
   if(k==='wallet')return view('我的钱包',balance()+
    block(label('充值金币')+`<div class="j-prices">${amounts.map((n,i)=>A('amount',`<strong><i class="fund-icon coin"></i> ${n}万</strong><small>￥${n}</small>`,i,i===S.amount?'picked':'')).join('')}</div>`)+
    block(label('充值方式')+`<div class="j-payway">${[1,0,2].map(i=>A('channel','<i>'+['支','微','♪'][i]+'</i>'+channels[i],i,i===S.channel?'picked':'')).join('')}</div>`),
    {top:payTabs(k),right:G('rechargeLog','充值记录'),cls:'j-white',bottom:`<div class="j-payfoot">
      <div class="charge-terms"><label><input type="checkbox" ${p.chargeAgreed===false?'':'checked'} id="charge-agree">充值代表已阅读并同意</label>
        ${A('nav','《云鲸充值协议》','terms:云鲸充值协议')}${A('nav','《充值安全协议》','terms:充值安全协议')}</div>
      <div class="j-foot"><b>¥${amounts[S.amount]}.00<small>到账 ${amounts[S.amount]} 万金币</small></b>${big('nav','确认购买','pay')}</div></div>`})
   if(k==='points'){
     const value=p.value??'1000'
     return view('我的钱包',hero('积分余额',num(S.point),'积分','violet') +
       block(label('积分兑换')+`<div class="fin-hint">扣除 6% 手续费后，实际到账金币向下取整。</div><div class="fin-swap"><div><span>兑换积分</span>${input('points','请输入积分',value,'text',16)}</div>→<div id="coin-out" aria-live="polite">${conversionHint(value)}</div></div>`+big('exchange','立即兑换'))+block(link('withdraw','积分提现','立即前往')),
       {top:payTabs(k),right:G('exchangeLog','兑换记录')})
   }
   if(['rechargeLog','exchangeLog'].includes(k)){
     const coin=k==='rechargeLog'
     const list=coin?S.charges:S.exchanges
     const billIcon=`<i class="fund-icon ${coin?'coin':'gem'}"></i>`
     if(p.orderId!=null){
       const [name,time,amount]=list.find(x=>x[3]===p.orderId)||[]
       if(name)return view(coin?'充值详情':'兑换详情',
         block(`<div class="fin-result">${billIcon}<small>${coin?'金币充值':'积分兑换'}</small><strong>${coin?name.split(' · ').at(-1):amount}</strong><mark>${coin?'支付':'兑换'}成功</mark><small>${coin?'到账 '+amount:'消耗 '+name}</small></div>`)+
         block(label('订单信息')+receipt([[coin?'支付方式':'兑换来源',coin?name.split(' · ')[0]:'我的积分'],['完成时间',time],['模拟订单号',p.orderId]])),
         {cls:'fin-ui',head:`<div class="j-head">${A('bill-close',I('back'),'','','返回记录')}<b>${coin?'充值详情':'兑换详情'}</b><span></span></div>`})
     }
     const iso=cnTime().slice(0,10)
     const start=p.start??iso.slice(0,8)+'01',end=p.finish??iso
     const pick=(key,value,title)=>`<input aria-label="${title}" type="date" data-bill="${key}" value="${value}" max="${iso}">`
     const rows=list.filter(x=>x[1].slice(0,10)>=start&&x[1].slice(0,10)<=end)
     const body=rows.map(([name,time,amount,id])=>A('bill',`${billIcon}<span>${coin?'金币充值':'积分兑换'}　<mark>成功</mark><small>${time}</small></span><b>${coin?name.split(' · ').at(-1):amount}<small>${coin?'到账 '+amount:'消耗 '+name}</small></b>`+I('more'),id,'fin-option')).join('')
     return view(entries[k].name,`<div class="u-range bill-dates">${pick('start',start,'开始日期')}—${pick('finish',end,'结束日期')}</div>`+
       (start>end?para('开始日期不能晚于结束日期'):body||empty('暂无'+entries[k].name)),{cls:'fin-ui',right:coin?G('agentLog','代充记录'):''})
   }
   if(k==='store'||k==='bag')return collection(p)
   if(k==='wear'||k==='product')return product(p)
   if(k==='level'){
     const host=p.tab===1
     const rows=host?['0','30,000,000','60,000,000','100,000,000','300,000,000','500,000,000']:Array.from({length:10},(_,n)=>n*10)
     const title=host?'主播星级':'用户等级'
     const top=`<div class="grades-head">${A('back',I('back'))}${tabs(['用户等级','主播星级'],p.tab)}</div>`
     return view('',`<div class="grades-hero"><div>${me(10)} <span>${E(S.name)}<small>ID:1098216</small></span></div>
       <strong>Lv.${host?S.hostLevel:S.wealthLevel}</strong> 升级还需 4,000 经验<progress value="49" max="100"></progress></div>
       <h3>${host?'主播星级':'财富等级'}说明</h3>
       <p>${host?'主播等级按月评定，每月 1 日开始计算流水积分，达标后立即升级。':'财富等级体现你在平台的消费水平。在任意房间打赏礼物，即可提升财富等级，解锁相应特权。'}</p>
       <div class="grade-tip">${host?'<b>保级积分 = 升星所需积分的 50%</b><p>例如，上个月为五星主播，若上月流水积分不足五星门槛的一半，则逐级降级，以此类推。</p>':'<b>赠送礼物可累计财富值</b><p>送出礼物后，累计财富值达到对应门槛即升级。</p>'}</div>
       <h3>${title}表</h3><div class="grade-row"><b>等级</b><b>勋章</b><b>${host?'月收入/积分':'勋章等级'}</b></div>
       ${rows.map((v,n)=>`<div class="grade-row"><span>${host?n===5?'超主':'一二三四五'[n]+'星主播':`LV${v} – LV${n===9?100:v+9}`}</span><i class="${host?'v':'u'}-medal${n}"></i><span>${v}</span></div>`).join('')}`,
       {cls:'grades '+(host?'sky':'sun'),head:top})
   }
   if(k==='noble'){
     if(k==='noble'&&p.rules)return view('贵族规则',block(label('贵族等级与权益')+para('不同贵族等级对应不同的特权。在贵族页切换等级，可查看该等级的权益。')+para('当前为规则页预览，不代表正式权益配置。')),{head:`<div class="j-head">${A('back',I('back'))}<b>贵族规则</b><span></span></div>`})
     const tiers=['男爵','子爵','伯爵','侯爵','公爵','国王']
     const list=['贵族标记','头像框','公聊勋章','贵族铭牌','发言气泡','进场特效','贵族弹幕','防禁言','防被踢','榜单隐身','独特座驾','神秘人']
     return view('贵族',tabs(tiers,p.tab)+`<div class="noble-pic rank-${p.tab}"><b>${tiers[p.tab]}</b><small>贵族权益</small></div>`+block(label('贵族特权')+
      '<div class="j-tiles noble-list">'+list.map((n,i)=>'<div><i>'+I(['medal','me','star','doc','msg','video','sound','mic','lock','chart','store','explore'][i])+'</i>'+n+'</div>').join('')+'</div>'),{right:A('noble-rules','规则 ›')})
   }
 }
 const accounts=createAccount({S,api,A,G,I,E,view,pic,person,empty,block,label,para,link,tabs,big,choosePic,hero})
 function account(p){
   const k=p.key,t=entries[k].name
   const logo=`<div class="j-brand">${$('#banner .whale').outerHTML}<b>云鲸</b></div>`
   if(k==='splash')return view('',A('nav','<span class="lh-welcome" role="img" aria-label="云鲸相遇，与你相连"></span><small class="sr-note">轻触屏幕继续</small>','consent','j-start'),{head:'',cls:'j-splash splash-'+(p.mode||0)})
   if(k==='about')return view('关于云鲸',logo+block(link('terms')+link('privacy','隐私协议')+
     ['主播协议','互动规范','用户充值协议'].map(name=>A('nav','<span>'+name+'</span>'+I('more'),'terms:'+name,'j-row')).join('')),{cls:'settings-ui'})
   if(['privacy','terms'].includes(k)){
     if(k==='terms'&&p.arg)return view(E(p.arg),block(label(E(p.arg))+para('协议阅读页示意，非正式协议。')))
     return view(t,block(label('云鲸'+t)+para('以下为协议阅读页示意，非正式协议。')+label(k==='terms'?'一、平台服务':'一、信息使用')+
       para(k==='terms'?'云鲸提供观看直播、发布动态与互动交流等服务。请遵守社区约定，尊重他人。':'请在使用前了解相关信息的用途。只有当你使用特定功能时，才会涉及相应权限。')+
       label(k==='terms'?'二、账号安全':'二、用户权利')+para('请妥善保管个人信息。如需帮助，可前往「我的」联系平台客服。')+big('back','我知道了')))
   }
   return accounts.draw(p)
 }
 function creator(p){
   const k=p.key,t=entries[k].name
   if(k==='ready'){
     const cover=A('cover',pic(S.cover)+`<small>${p.picking?'取消':'更换封面'}</small>`,'','ready-pic')
     const choices=p.picking?choosePic('choose-cover',S.cover):''
     const title=input('streamTitle','请输入直播标题',S.title)
     const liveTypes=tabs(['视频直播','电台直播'],S.liveType,'streamType')
     const tools=A('toggle',I('refresh')+'翻转','flip')+G('beauty',I('spark')+'美颜')+G('giftMenu',I('gift')+'礼物菜单')
     return view('开播预览',`<div ${studio.frame()}>${pic(S.cover)}</div>
       <div class="ready-box">${choices}<div class="ready-main">${cover}<div><label>${title}<span>编辑</span></label><div class="studio-toggle">${toggle('showLocation','定位')}${G('hostCard',I('badge')+'资料卡')}</div></div></div>
       <div class="ready-tools">${tools}</div>${big('live','立即开播')}${liveTypes}</div>`,{cls:'stage-ready'})
   }
 }
 const flows=createFlows({S,api,A,G,I,E,view,block,label,para,link,row,input,tabs,empty,person,face,pic,hero,records,people,ids,num,uid,follow,goods,gifts,landing,post,shopFrame})
 const studio=createStudio({api,S,A,G,I,E,uid,ids,people,gifts,face,pic,person,input,tabs,block,big,para,empty})
 function draw(p){
   if(Object.hasOwn(S.unread,p.key))S.unread[p.key]=0
   const page=flows.draw(p)
   if(page)return page
   switch(p.key){
    case 'home': case 'following':return browse(p)
    case 'history':return view('浏览记录',S.watched.length?landing.compact(S.watched):empty('还没有观看记录','home','去看看直播'))
    case 'safety':return view('直播安全提醒',hero('云鲸直播','安全看播','严禁色情直播与网络招嫖','violet')+block(label('请保护好自己')+para('拒绝色情招揽，不添加陌生联系方式，不参与线下交易。遇到可疑信息，请保留线索并向平台反馈。')+link('support','联系客服')))
    case 'penalty':return view('主播违规处罚规定',block(label('直播规范')+para('主播应遵守社区规范，不得传播色情、招嫖、欺诈等违规内容。具体处理以平台通知为准。')+link('covenant','文明公约')+link('support','联系客服')))
    case 'covenant':return view('文明公约',block(label('文明互动')+para('尊重主播和其他观众，不辱骂、不骚扰、不刷屏。不在公屏或私信中泄露他人隐私。')+link('safety','直播安全提醒')+link('support','联系客服')))
    case 'search':return view('搜索主播',`<div id="results">${searchResults(p.q||'',p.editing)}</div>`,{head:`<div class="j-head j-search">${A('back',I('back'))}<label>${I('search')}${input('query','请输入昵称/ID/靓号',p.q||'','search')}</label>${p.editing?'':G('history','浏览记录')}</div>`})
    case 'event':return view('万粉达人挑战赛',hero('人气榜单','万粉达人挑战赛','与喜爱的主播一起登榜','violet')+rank({...p,key:'ranking'}))
    case 'ranking':return view('榜单',rank(p))
   }
   const html=community(p)||personal(p)||assets(p)||creator(p)||account(p)
   if(!html)throw Error('Missing screen '+p.key)
   return html
 }
 function controls(p){
   const command=(op,text)=>A(op,text,'','wave-simulate')
   let actions=''
   if(p.key==='messages'&&p.tab===0)actions=command('read','全部已读')+A('switch-tab','回首页','home','wave-simulate')
   if(p.key==='coHost'&&p.invited!=null)actions=A('studio','对方接受','accepted','wave-simulate')+A('studio','对方拒绝','declined','wave-simulate')
   if(p.key==='mic'&&p.waiting&&!p.declined)actions=command('allowMic','主播同意')+command('declineMic','主播拒绝')
   if(p.key==='match'){
     if(!p.pair&&!p.direct)actions=command('found','匹配到主播')
     else if(!p.acceptedByOther)actions=command('op-yes','对方接受')+command('op-no','对方拒绝')
     actions+=command('timeout','模拟超时')
   }
   if(p.key==='playing'||p.key==='viewerPK')actions=command('end-round','快进到结算')
   if(p.key==='result'){
     if(p.invite)actions=command('again','对方接受')+command('no-again','对方拒绝')
     actions+=command('continue-link','结束赛后倒计时')
   }
   return (actions?`<h3>演示操作</h3><div class="wave-states">${actions}</div>`:'')+flows.states(p)+accounts.controls(p)
 }
 function duel(p){
   const opponent=p.opponent??S.opponent??1
   const result=p.key==='result'
   const found=result||p.pair||p.direct
   const scores=api.base?.session?.scores||startingScores()
   const mine=result?num(scores[0]):p.accepted||p.direct?'已接受':found?'待确认':''
   const other=result?num(scores[1]):p.acceptedByOther?'已接受':found?'待确认':''
   const side=(img,name,status)=>`<div>${img}<b>${name}</b><small>${status}</small></div>`
   const status=result?(scores[0]===scores[1]?'本场平局':scores[0]>scores[1]?'本场胜利':'本场落败'):p.direct?'等待对方接受邀请':!found?'正在匹配主播':p.accepted?'等待对方确认':p.acceptedByOther?'对方已接受，等你确认':'匹配成功'
   const panels=`<div class="wave-duel ${result?'score':''}">
      ${side(me(16),E(S.name),mine)}
      <strong>VS</strong>
      ${side(found?face(opponent,16):'<i>?</i>',found?people[opponent][0]:'等待匹配',other)}
   </div>`
   const buttons=result?
      (p.invite?A('cancel-again','撤回邀请','','j-btn'):big('invite-again','再来一局'))+A('continue-link','回到普通连线','','j-secret'):
      p.pair&&!p.accepted?big('accept','接受')+A('back','拒绝','','j-secret'):A('back',p.direct?'取消邀请':'取消匹配','','j-secret')
   const cast=api.base?.session?.cast
   const all=result&&cast?.data.result?.members
   if(all?.length>2){
     const rows=[...all].sort((a,b)=>cast.data.result.scores[b]-cast.data.result.scores[a]).map(id=>{
       const host=cast.people[id]
       return '<div>'+face(host.photo,9)+E(host.name)+'<strong>'+num(cast.data.result.scores[id])+' 分</strong></div>'
     }).join('')
     return '<div class="wave-match"><h2>多人 PK 结算</h2><div class="yj-result-list">'+rows+'</div><p id="review-clock"></p>'+buttons+'</div>'
   }
   return `<div class="wave-match"><h2>${status}</h2>${panels}<p id="${result?'review':'match'}-clock" aria-live="off"></p>${buttons}</div>`
 }
 function startRound(){
   S.opponent=api.page.opponent??S.opponent??1
   return api.sameRoom('playing')
 }
 function closeRound(viewer){
   const base=api.base,cast=base?.session?.cast
   if(cast?.data.pk){
     // 即使在单屏快进，也用三端的结算逻辑生成可查看的全员成绩。
     const {data}=cast
     const end=data.pk.end
     const runner=createSession(()=>end-data.offset,'yunlu')
     Object.assign(runner.state,data)
     runner.tick()
     cast.data=runner.state
     cast.time=end-data.offset
     cast.savedAt=Date.now()
     saveResultScores(cast.data,cast.people)
     if(viewer)cast.data.review=null
   }else if(viewer&&S.duels){
     for(const round of Object.values(S.duels))if(round.members.includes(+base.arg))round.end=api.now()
   }
   if(viewer){
     api.sameRoom('room')
     return toast('本场 PK 已结束')
   }
   return go('result')
 }
 function guildStrip(h){
   const group=people[h][1]
   const members=ids.filter(i=>group&&people[i][1]===group).sort((a,b)=>Number(liveNow(b))-Number(liveNow(a)))
   const cards=members.map(i=>{
     const caption=pic(i)+`<b>${people[i][0]}</b><small>${i===h?'当前房间':liveNow(i)?'直播中':'未开播'}</small>`
     return !liveNow(i)?G('profile',caption,i):A(i===h?'back':'room',caption,i)
   })
   return `<button class="j-backdrop" data-action="back" aria-label="关闭公会"></button><div class="j-sheet wave-guild" role="dialog" aria-label="公会主播"><b>${group||'公会主播'}</b><div class="j-scroll">${cards.join('')||'暂无主播'}</div></div>`
 }
 function heatBoard(p){
   const order=ids.map(i=>(i+3*p.tab+(p.range||0))%10)
   const board=`<div class="heat-head">${A('back',I('back'))}${tabs(['趣味榜','奢侈榜'],p.tab)}</div>`
   return `<div class="heat-panel">${board}${tabs(['日榜','周榜','月榜'],p.range||0,'range')}
     ${order.map((id,i)=>`<div class="heat-row"><b>${i+1}</b>${person(id)}<strong aria-label="他人贡献流水不可见">••••••</strong></div>`).join('')}
     <div class="heat-row heat-me"><b>–</b>${G('mine',me(11)+E(S.name))}<strong aria-label="我的贡献流水">3,200</strong></div></div>`
 }
 function liveCard(i){
   const [name,guild,level,city]=people[i],done=S.follow.has(i)
   const top=G('profile',face(i,22),i)+A('follow',done?'取消关注':'关注',i,'j-follow'+(done?' done':''))+
     G('profile',I('home'),i)+A('mention','@',i,'','@ TA')+G('chat',I('msg'),i)+A('profile-menu',I('list'),i,'','更多')
   const badges=G('noble','贵族等级<b>尊享爵位</b>')+G('level','财富等级<b>Lv.'+level+'</b>')
   return `<div class="lh-card"><div class="lh-card-top">${top}</div><h3>${name} ${tag(i)}</h3>
     <small>${city}　 ID: ${uid(i)}</small><p>${guild?guild+' · ':''}欢迎来到我的直播间</p>
     <div class="bio-tiles">${done?badges:badges+G('level','主播等级<b>一星</b>','host')+G('hall','礼物展馆<b>已点亮 2/15</b>',i)}</div>
     <div class="lh-count"><span><b>36</b>关注</span><span><b>${fansOf(i)}</b>粉丝</span></div></div>`
 }
 function drawSheet(p){
   const k=p.key
   // 礼物弹窗只滚动网格，沿用页面的滚动位置保存与恢复。
   const body=content=>k==='gift'||k==='hostGifts'?content:`<div class="j-scroll">${content}</div>`
   const wrap=(content,name=entries[k].name)=>`<button class="j-backdrop" data-action="back" aria-label="关闭面板"></button><div class="j-sheet" role="dialog" aria-label="${name||entries[k].name}">${name?header(name,A('back',I('close'),'','','关闭')):''}${body(content)}</div>`
   if(k==='hall')return hallSheet(p)
   if(k==='beauty'||studioBases[k])return studio.sheet(p,wrap)
   const confirm=(description,cta,op)=>`<div class="ui-shade"><section class="safe-confirm" role="dialog"><h3>${description}</h3>${para(op==='clear'?'仅清除本地演示缓存。':'退出后需重新登录演示账号。')}<div>${A('back','取消')}${A(op,cta)}</div></section></div>`
   const h=S.host
   switch(k){
    case 'guildHosts':return guildStrip(h)
    case 'viewers':return wrap(block(ids.slice(1).map((n,i)=>person(n,'ID：'+uid(n),'#'+(i+1),'card')).join('')))
    case 'heat':return wrap(heatBoard(p),'')
    case 'speak':return roomComposer('',E(p.typed))
    case 'roomMail':return wrap(block(S.order.filter(Number.isInteger).map(i=>person(i,E(S.chats[i].at(-1)),'','chat')).join('')))
    case 'card':return wrap(liveCard(avatarId(p.arg||h)),'')
    case 'gift':{
     if(p.charge)return '<button class="j-backdrop" aria-label="收起充值" data-action="back"></button>'+
       roomCharge(p.charge,S.gold,(op,k='')=>'data-action="charge-'+op+'" data-arg="'+k+'"')
     if(p.gift==null&&api.base.session?.resumeGift){
       Object.assign(p,api.base.session.resumeGift)
       delete api.base.session.resumeGift
     }
     if(p.tab===2)return boxPanel({host:E(people[h][0]),gold:S.gold,index:p.gift,count:p.qty,layer:p.boxLayer,error:p.boxError})
     const list=gifts[p.tab]
     p.qty??=1
     if(!list[p.gift])p.gift=0
     const selected=list[p.gift]
     return wrap(`<div class="j-gift-panel"><b>送给：${people[h][0]}</b>
      ${tabs(['趣味','推荐','互动','背包'],p.tab)}
      <div class="j-gifts j-scroll" data-gift-list="${p.tab}">${list.map(([n,v,s],i)=>A('pickGift',`${s}${n}<small>${p.tab===3?'剩余 '+S.stock[i]:coins(v)}</small>`,i,i===p.gift?'picked':'')).join('')}</div>
      <div class="j-gift-footer">${A('room-refill','<i class="fund-icon coin"></i> '+num(S.gold)+'　<b>充值</b>')}
      <select id="quantity" aria-label="赠送数量">${[1,10,66,99,520].map(v=>`<option ${p.qty===v?'selected':''}>${v}</option>`).join('')}</select>
      ${big('give','赠送')}</div><small>${selected[0]} × ${p.qty}　${p.tab===3?'使用背包礼物':'合计 '+num(selected[1]*p.qty)+' 金币'}</small></div>`,'')
    }
    case 'panel':return wrap(studio.panel())
    case 'miniApps':return playSheet(p)
    case 'tools':{
     const opts=[['roomMail','msg','私信'],['effects','star','特效'],['sound','sound','声音:'+ (S.sound?'开':'关')],['vibrate','shake','震动:'+(S.vibrate?'开':'关')],['clean','photo','清屏'],['font','font','字体大小'],['share','share','分享']]
     if(api.base.key==='room'&&!api.base.onmic&&api.base.session?.cast?.data.request!==0)opts.unshift(['mic','call','连线'])
     return playSheet(p,false,'<div class="ri-tools">'+opts.map(([id,ic,n])=>A(id==='clean'?'clean':entries[id]?'nav':'toggle','<i>'+I(ic)+'</i>'+n,id)).join('')+'</div>')
    }
    case 'effects':return wrap(block(toggle('effects','礼物特效')+toggle('entry','进场特效')+toggle('floating','飘条特效')))
    case 'font':return wrap(block(tabs(['小','标准','大'],S.font,'size')+`<p class="j-desc" style="font-size:${3.1+S.font*.65}cqw">海盐汽水：今天唱什么呀？</p>`+big('back','完成')))
    case 'share':{
     const arg=p.arg||''
     const post=arg.startsWith('post:')?postBy(arg.slice(5)):null
     const owner=post?post.owner:arg==='mine'?null:arg?avatarId(arg):hostUI(api.base.key)?null:h
     const caption=post?E(post.text||'图片动态'):arg?'ID: '+(owner==null?'1098216':uid(owner)):'邀请你来云鲸'
     const summary=`<div class="j-person share-target">${owner==null?me(11):face(owner)}<span><b>${titleOf(owner)}</b><small>${caption}</small></span></div>`
     const choices=['微信好友','朋友圈','QQ','复制链接'].map((name,i)=>A('channel-share','<i aria-hidden="true"></i>'+name,i)).join('')
     return wrap(block(summary+'<div class="iv-actions share-channels">'+choices+'</div>'),entryFor(k,arg).name)
    }
    case 'mic':return wrap(block(p.declined?label('主播暂未接受申请')+para('可以继续观看，稍后再试。')+big('back','我知道了'):p.waiting?label('等待主播同意…')+A('back','取消申请','','j-secret'):
      label('申请语音连麦')+para('主播同意后可加入连麦。演示不会开启设备麦克风。')+big('requestMic','申请上麦')))
    case 'manage':{
     const list=p.tab?S.blocks:S.admins
     return wrap(block(link('moderate')+link('blockWords'))+tabs(['房管名单','黑名单'],p.tab)+block([...list].map(i=>person(i,'',A('unmanage',p.tab?'解除限制':'取消房管',i))).join('')||para('名单为空'))+
      (p.tab?'':block(label('在线观众')+[2,3,5].filter(i=>!list.has(i)&&!S.blocks.has(i)).map(i=>person(i,'',A('admin','设为房管',i))).join(''))))
    }
    case 'requests':{
      if(p.seat!=null&&S.seats.includes(p.seat)){
        const i=p.seat
        if(p.confirmSeat)return wrap(block(label('确认断开与'+people[i][0]+'的连线？')+
          big('drop-seat','断开',i)+A('keep-seat','取消','','j-secret')),'')
        return wrap(block(A('nav-card','查看资料卡',i,'j-row')+
          A('seat-mute',S.seatMuted?.[i]?'解除静音':'静音',i,'j-row')+
          A('disconnect','断开连线',i,'j-row')),'对 '+people[i][0])
      }
      const waiting=S.requests.filter(i=>!S.blocks.has(i))
      const seats=S.seats.map(i=>person(i,'连麦中',A('disconnect','断开连麦',i))).join('')
      const list=waiting.map(i=>person(i,'申请连麦',A('deny','拒绝',i)+A('allow','同意',i,'j-follow'))).join('')
      return wrap(block(big('voice-room','邀请观众连线 / 连线设置')+(seats?label('连麦中 · '+S.seats.length)+seats:'')+label('待处理 · '+waiting.length)+(list||para('暂无连麦申请'))))
    }
    case 'pk':return wrap(block(big('match','随机匹配')+label('指定主播')+[1,4,5].map(i=>person(i,'在线',A('challenge','邀请 PK',i,'j-follow'))).join('')))
    case 'match':case 'result':return wrap(duel(p),'')
    case 'finish':return wrap('<div class="stage-confirm"><h3>关闭直播间？</h3><p>结束后可查看本场直播的数据。</p><div>'+big('back','取消')+big('finish','关闭直播间')+'</div></div>','')
    case 'verify':return p.intercept?wrap(block(label('开播前请先完成实名认证')+para('认证通过后，即可进入开播预览。')+big('certify','去实名认证')+A('back','取消','','j-secret')),''):
      `<div class="certify-ui">${stateBar()}${header('认证中心')}<h2>完成实名，开启直播</h2>${G('machine',I('check')+'<span>机器审核<small>填写姓名和证件号码</small></span>'+I('more'))}${G('manual',I('doc')+'<span>人工审核<small>填写资料并上传证件照片</small></span>'+I('more'))}</div>`
    case 'pay':{
     const amount=amounts[S.amount]
     return wrap(block(receipt([['充值账号',E(S.name)+' · 1098216'],['到账金币',amount+' 万金币'],['支付方式',channels[S.channel]],['实付金额','¥'+num(amount)]])+
       para('仅模拟充值，不会实际扣款。')+big('pay','模拟支付成功')+A('back','取消','','j-secret')))
    }
    case 'logout':return confirm('确定退出当前演示账号？','退出登录','logout')
    case 'clear':return confirm('清理模拟缓存 '+S.cache+'？','确定清理','clear')
    case 'consent':return wrap(block(label('欢迎使用云鲸')+para('请先阅读并了解平台服务与个人信息处理说明。')+
      `<div class="j-terms">${G('terms','《用户协议》')}和${G('privacy','《隐私政策》')}</div>`+
      big('nav','同意并继续','login')+A('back','暂不使用','','j-secret')),'温馨提示')
    default:throw Error('Missing sheet '+k)
   }
 }
 const live=$('.room'),baseChat=$('.chat-sample').innerHTML,actions=$('.live-actions')
 const dockPages={queue:'mic',chat:'speak',received:'hostGifts','open-link':'requests','host-more':'panel',apply:'mic','guest-tools':'mic','viewer-more':'tools',gift:'gift'}
 const hostView=document.createElement('div')
 hostView.className='j-live-extras'
 live.append(hostView)
 // 保留本次进房时的列表顺序，历史记录的更新不影响切房。
 function enterLive(i,source){
   const c=source.key==='home'?source.channel||0:0
   const other=source.key==='guildHosts'
   const list=other?ids.filter(n=>people[n][1]===people[S.host][1]&&n!==8):
     source.key==='following'?[...S.follow].filter(liveNow):source.key==='history'?[...S.watched]:landing.sets[c]
   const sequence=list.includes(i)?list:[i,...list]
   const open=other?api.switchRoom:go
   return open(landing.inDuel(i)?'viewerPK':'room',i,{sequence,channel:c})
 }
 function changeHost(step){
   const p=api.page
   if(api.isLab||p.onmic||!['room','viewerPK'].includes(p.key))return
   const list=p.sequence||landing.sets[0]
   const i=list[list.indexOf(S.host)+step]
   if(i==null)return toast(step>0?'已经是最后一个直播间':'已经是第一个直播间')
   api.switchRoom(landing.inDuel(i)?'viewerPK':'room',i,{sequence:list,channel:p.channel})
 }
 let swipe
 live.addEventListener('pointerdown',e=>{
   if(api.isLab||!e.isPrimary||e.button!==0||!['room','viewerPK'].includes(api.page.key)||
     e.target.closest('button,a,input,select,.chat,.live-actions,.bio,.live-ranks,.audience,#watching,.bounds,.j-seats'))return
   swipe={id:e.pointerId,x:e.clientX,y:e.clientY,page:api.page}
   live.setPointerCapture(e.pointerId)
 })
 live.addEventListener('pointerup',e=>{
   if(e.pointerId!==swipe?.id)return
   const {page,x,y}=swipe
   swipe=null
   const dy=e.clientY-y
   if(page===api.page&&Math.abs(dy)>Math.max(38,live.clientHeight*.075,Math.abs(e.clientX-x)*1.5))changeHost(dy<0?1:-1)
 })
 for(const event of ['pointercancel','lostpointercapture'])live.addEventListener(event,e=>{if(swipe?.id===e.pointerId)swipe=null})
 const hostUI=k=>['host','linked','playing'].includes(k)
 function tileControl(cast,id,active){
   if(!cast?.data.link||(!id&&(active||cast.viewer||cast.data.review)))return ''
   if(!id&&cast.data.link.members.length===3&&cast.data.link.owner!==0)return ''
   return A('room-tile','',id,'seat-hit','查看'+cast.people[id].name+'的画面操作')
 }
 function multiPanel(cast,time,active){
   const {data,people:hosts}=cast
   const lineup=[0,...data.link.members.filter(id=>id!==0)]
   const tile=i=>`<div class="yj-seat">${pic(hosts[i].photo)}<b>${E(hosts[i].name)}</b>${active?'<small>'+num(data.points[i]||0)+'</small>':''}${tileControl(cast,i,active)}</div>`
   const focus=active||data.review?null:data.link.focus??data.link.local[0]
   if(focus!=null&&lineup.includes(focus)){
     return '<div class="yj-matrix focused">'+tile(focus)+'<div class="seat-rail">'+lineup.filter(i=>i!==focus).map(tile).join('')+'</div></div>'
   }
   const n=lineup.length
   const sizes=n<=4?[n]:seatRows(n,3)
   let start=0
   const rows=sizes.map(size=>{
     const seats=lineup.slice(start,start+size).map(tile).join('')
     start+=size
     return '<div class="yj-row">'+seats+'</div>'
   })
   return '<div class="yj-matrix" data-count="'+n+'"><span>'+n+' 人'+(active?' PK':'连线中')+'</span>'+rows.join('')+time+'</div>'
 }
 function updatePrompt(session){
   const slot=hostView.querySelector('.yj-live-prompt')
   if(!slot)return
   const prompt=roomPrompt(session?.cast,api.now())
   if(slot.dataset.timed&&!prompt){slot.remove();return}
   if(prompt?.remaining!=null)slot.textContent=prompt.text+' '+Math.ceil(prompt.remaining/1000)+'s ›'
 }
 function drawRoom(p,changed){
   const mine=hostUI(p.key),viewer=p.key==='viewerPK'
   const cast=p.session?.cast,members=cast?.data.link?.members||[]
   const pair=!api.isLab&&(viewer||p.key==='playing'||p.key==='linked'||api.page.key==='result'||members.includes(0))
   const h=mine?S.cover:avatarId(p.arg),a=mine?S.avatar:h
   if(changed)live.classList.remove('clean')
   const session=p.session??={messages:[]}
   if(mine)session.startedAt??=api.now()
   const onmic=p.key==='onmic'||p.onmic
   const progress=p.mode===1?12:S.progress[h]??initialGoal
   if(viewer&&!cast){
     const duel=viewerDuel(S,landing.sets[1],h,api.now())
     if(duel){
       const {round,seat}=duel
       p.end=round.end
       session.scores=[round.points[seat],round.points[1-seat]]
     }
   }
   const scores=session.scores??=startingScores()
   if(changed&&!api.isLab&&['room','viewerPK'].includes(p.key))S.watched=[h,...S.watched.filter(i=>i!==h)]
   if(!api.isLab)S.host=mine?9:h
   const [name,guild,level]=mine?[S.name,S.guildMode>=3?S.guildName:'',8]:people[h]
   $('.portrait').hidden=h!==0||pair
   live.classList.toggle('j-pair',pair)
   live.classList.toggle('j-owner',mine)
   live.classList.toggle('j-radio',mine&&S.liveType===1)
   $('#host-name').textContent=mine?S.name:name
   $('.host-meta .wave-id').textContent='ID '+(mine?'1098216':uid(h))
   $('#host-level').textContent=level
   $('#watching').textContent=count(mine?9:h)
   $('.guild').hidden=!guild
   $('#guild').textContent=guild
   $('.bio .face').outerHTML=face(a,8.2)
   $('.bio em').hidden=mine
   $('.bio em').textContent=S.follow.has(h)?'已关注':'关注'
   $('.chat-sample').innerHTML=baseChat
   document.querySelectorAll('.chat-sample p').forEach((el,i)=>{const id=[2,3,0,9][i];el.dataset.sender=id
     const name=el.querySelector('em')
     if(name)name.textContent=people[id][0]+(i<2?'：':'')})
   const conversation=$('.chat-sample')
   for(const text of session.messages.slice(-4)){
     const el=document.createElement('p')
     el.innerHTML=chatLine(text,E)
     if(text.sender!=null)el.dataset.sender=text.sender
     conversation.append(el)
     if(conversation.querySelectorAll('p').length>4)conversation.querySelector('p').remove()
   }
   if(!api.isLab&&!mine&&!session.messages.length){
     const lines=conversation.querySelectorAll('p')
     lines[3].remove()
     lines[1].remove()
     lines[2].innerHTML='欢迎 <em>'+people[0][0]+'</em> 进入房间　<small>欢迎</small>'
     conversation.insertBefore(lines[2],lines[0])
     const notice=document.createElement('div')
     notice.className='room-reminder'
     notice.textContent='官方提醒：请文明互动，理性消费。禁止未成年人直播或消费，请大家共同维护直播秩序。如发现不良内容，请及时举报。谨防私下交易、代刷返利等诈骗行为，请勿轻信陌生人或向他人转账。'
     conversation.insertBefore(notice,lines[2])
   }
   $('.chat').style.fontSize=(3.15+S.font*.6)+'cqw'
   if(session.lastGift&&S.effects&&api.now()<session.lastGift.until){
      const combo=$('.combo')
      combo.innerHTML=me(8)+`<span>我<small>送 ${session.lastGift.name}</small></span><b>${session.lastGift.icon}</b><strong>× ${session.lastGift.qty}</strong>`
      combo.style.display='flex'
      setTimeout(()=>combo.style.display='',session.lastGift.until-api.now())
   }
   actions.innerHTML=roomDock({
     viewer:!mine,canLink:!pair,onMic:onmic,
     waiting:cast?.data.request===0,pending:cast?.data.request===0,
     draw:(op,content,label,cls)=>A(op==='open-pk'?'host-pk':'nav',content,dockPages[op]||'',cls,label)
   })
   actions.querySelectorAll('button').forEach(button=>button.title=button.getAttribute('aria-label'))
   const bg=h&&!pair?pic(h):''
   const seats=onmic?[S.avatar]:mine&&!pair?S.seats:[]
   const pool=landing.sets[1],slot=pool.indexOf(h)
   const opponent=cast?.people[1].photo??(viewer?(slot<0?(h===1?3:1):pool[slot^1]):(S.opponent??1))
   const pct=scoreSplit(...scores)
   const active=p.key==='playing'||viewer
   const multi=members.length>2||(pair&&!active&&cast?.data.link&&!cast.data.review&&(cast.data.link.focus??cast.data.link.local[0])!=null)
   const time=active?'<span class="duel-time">PK '+clockText((p.end??api.now()+300000)-api.now())+'</span>':''
   const split=!pair?'':multi?multiPanel(cast,time,active):`<div class="j-split" style="--score-split:${pct}%">
     <div>${pic(h)}<b>${viewer?name:E(S.name)}</b>${tileControl(cast,0,active)}</div><div>${pic(opponent)}<b>${people[opponent][0]}</b>${tileControl(cast,1,active)}</div>
     ${active?'<span class="duel-bar">'+num(scores[0])+'<b>✦</b>'+num(scores[1])+'</span>'+time:'<span>连线中</span>'}
    </div>`
   const goal=A('goal-gift',`<b>${giftArt('亲吻')}</b><span>${progress}/12<i style="width:${progress/12*100}%"></i></span>`,'','wave-goal','亲吻 '+progress+'/12')
   hostView.innerHTML=bg+split+(!mine&&!api.isLab?goal:'')+(seats.length?`<div class="j-seats">${seats.map(x=>{
       const guest=cast?.data.guest
       const muted=onmic?S.mute||guest?.hostMuted:x===9&&guest?guest.muted||guest.hostMuted:S.seatMuted?.[x]
       const name=onmic?S.name:people[x][0]
       return A(onmic?'nav':'seat-tools',face(x,11)+'<small>'+E(muted?'已静音':name)+'</small>',onmic?'mic':x,'seat-voice','操作'+name+'的语音麦位')
     }).join('')}</div>`:'')+(mine&&!pair?`<span class="j-showtitle">${S.liveType?'电台直播':'直播中'} · ${E(S.title)}</span>`:'')
   const prompt=roomPrompt(cast,api.now())
   if(prompt?.remaining!=null){
     const waiting=A('resume-cast',prompt.text+' ›','','yj-live-prompt')
     hostView.insertAdjacentHTML('beforeend',waiting)
     if(prompt.remaining!=null)hostView.querySelector('.yj-live-prompt').dataset.timed='1'
     updatePrompt(session)
   }else if(pair&&!active&&cast?.data.result?.members.includes(0)&&api.page.key!=='result'){
     hostView.insertAdjacentHTML('beforeend',A('last-round','上场结果 ›','','yj-live-prompt'))
   }
   $('.chat .studio-public')?.remove()
   if(mine&&!pair){
     $('.chat').insertAdjacentHTML('afterbegin',studio.publicCard())
     hostView.insertAdjacentHTML('beforeend',studio.menuChip())
   }
   live.style.setProperty('--host-look',mine?studio.look():'none')
   live.classList.toggle('studio-flip',mine&&!!S.flip)
   live.classList.toggle('studio-mirror',mine&&!!S.mirror)
   live.dataset.owner=mine?'1':'0'
   $('#banner').hidden=pair||!!p.noEvent
   if(p.key==='playing'||viewer)p.end??=api.now()+300000
 }
 // 房内常驻入口不替换原来的 Banner 手势和示范控制。
 live.addEventListener('click',e=>{
   if(api.isLab)return
   const target=e.target, mine=live.dataset.owner==='1'
   if(live.classList.contains('clean')){e.stopImmediatePropagation();e.preventDefault();live.classList.remove('clean');return}
   if(target.closest('#leave')){
     e.stopImmediatePropagation()
     if(mine)go('finish')
     else if(api.prev)back()
     else home()
     return
   }
   if(target.closest('.bio em'))return handle('follow',S.host)
   if(target.closest('.bio'))return go(mine?'mine':'card',S.host)
   if(target.closest('.audience,#watching'))return go('viewers')
   if(target.closest('.live-ranks>span:first-child'))return go('heat')
   if(!mine&&target.closest('.guild'))return go('guildHosts')
   if(target.closest('.chat p')){
     const sender=target.closest('.chat p').dataset.sender
     return sender==null?go('mine'):go('card',sender)
   }
 },true)
 function handle(op,arg,t){
   const p=api.page,n=Number(arg),v=sel=>$(sel)?.value.trim()||''
   if(S.teen&&(op==='live'||(op==='nav'||op==='broadcast')&&arg==='ready'))return toast('青少年模式下无法开播')
   if((p.key==='tools'||p.key==='miniApps')&&op.startsWith('play-')){
     playAction(p,op,n)
     return refresh(false)
   }
   if(p.key==='gift'&&p.tab===2&&!p.charge){
     p.boxError=''
     if(op==='box-back'){p.boxLayer='';return refresh()}
     if(op==='box-rules'){p.boxLayer='rules';return refresh()}
     if(op==='box-amount'){p.boxLayer='amount';return refresh()}
     if(op==='box-count'&&[1,5].includes(n)){p.boxLayer='';p.qty=n;return refresh()}
     if(op==='give'&&!boxValid(p.gift,p.qty)){p.boxError='请先选择互动礼物';return refresh()}
     if(op==='give'&&S.teen){p.boxError='青少年模式暂不可赠礼';return refresh()}
   }
   if(p.key==='gift'&&op.startsWith('charge-')&&p.charge){
     if(S.teen)return toast('青少年模式暂不可充值')
     const purchase=chooseCharge(p.charge,op.slice(7),n)
     if(!purchase)return refresh()
     const {yuan,channel}=purchase
     S.gold+=yuan*10000
     S.charges.unshift([channel+' · ￥'+yuan,cnTime(),'+'+yuan+'万金币','YJC'+(1001+S.charges.length)])
     api.base.session.resumeGift={tab:p.tab,gift:p.gift,qty:p.qty,y:p.y}
     p.charge=null
     back({completed:true})
     return toast('模拟充值成功，已到账 '+yuan+' 万金币')
   }
   const item=postBy(p.arg)
   if(p.key==='search'&&op==='room')remember(p.q)
   if(p.key==='coHost'&&op==='tab')p.q=''
   switch(op){
    case 'cashTab':return flows.handle(p,'cashTab:'+arg)
    case 'flow':return flows.handle(p,arg)
    case 'earnDay':p.selected=true;p.tab=n;p.y=0;return refresh(false)
    case 'rankType':p.rankTab=n;p.y=0;return refresh(false)
    case 'edit-history':p.editing=!p.editing;break
    case 'keyword':p.q=S.recent[n];break
    case 'erase':if(arg==='all')S.recent=[];else S.recent.splice(n,1);if(!S.recent.length)p.editing=false;break
    case 'my-rank':return go('anchor','',{leader:true,fromMe:true})
    case 'my-posts':return go('mine')
    case 'nav':
      if(arg==='pay'&&p.key==='wallet'&&p.chargeAgreed===false)return toast('请先阅读并同意充值相关协议')
      if(arg.startsWith('terms:'))return go('terms',arg.slice(6))
      if(arg==='login'&&p.key==='consent'){S.agree=false;return home('login')}
      if(arg==='verify'){
        S.next=p.key
        if(S.verified||S.reviewMode!=null)return go('review')
      }
      return go(arg)
    case 'switch-tab':return api.switchTab(arg)
    case 'root':return home(arg)
    case 'room':return enterLive(n,p)
    case 'goal-gift':return go('gift','goal',{tab:1,gift:gifts[1].findIndex(x=>x[0]==='亲吻')})
    case 'live-channel':
     api.page.channel=n
     api.page.y=0
     return refresh(false)
    case 'tab':
     if(p.key==='messages'){
       if(p.tab===n)return
       p.positions??={}
       p.positions[p.tab]=$('#screen .j-scroll').scrollTop
       p.tab=n;p.y=p.positions[n]||0
       return refresh(false)
     }
      if(p.key==='guildDesk')Object.assign(p,{q:'',edit:null,expand:null,from:null,to:null})
      if(p.key==='anchor')p.mode=n
      if(p.key==='gift'&&n===p.tab)return
      p.tab=n;p.y=0;p.gift=n===2&&p.key==='gift'?-1:0;p.qty=1;return refresh(false)
    case 'noble-rules':p.rules=!p.rules;p.y=0;return refresh(false)
    case 'range':p.range=n;break
    case 'follow':S.follow.has(n)?S.follow.delete(n):S.follow.add(n);break
    case 'like':{const post=postBy(arg);post.liked=!post.liked;post.likes+=post.liked?1:-1;break}
    case 'open-images':p.picker=!p.picker;break
    case 'post-image':{
      const images=p.images??=[]
      if(images.includes(n))images.splice(images.indexOf(n),1)
      else images.push(n)
      break
    }
    case 'post-options':p.menu=!p.menu;break
    case 'day-pick':p.photo=n;break
    case 'flag-post':p.menu=false;return go('complaint','post:'+arg)
    case 'reply-like':item.replies[n].liked=!item.replies[n].liked;break
    case 'reply':p.replyIndex=n;refresh();return $('#typed').focus()
    case 'cancel-reply':delete p.replyIndex;break
    case 'attach':
      if(p.images.length<3&&!p.images.includes(n))p.images.push(n)
      p.picker=''
      break
    case 'detach':p.images.splice(n,1);break
    case 'publish':{
      const text=v('#draft')
      if(!text&&!p.images?.length)return toast('请添加正文或照片')
      S.posts.unshift({owner:null,text,album:p.images||[],id:S.posts.length+1,time:'刚刚',replies:[],likes:0})
      if(api.prev?.key==='feed'){api.prev.y=0;api.prev.tab=0;back({completed:true})}else home('feed')
      return toast('已发布到本地动态')
    }
    case 'comment':if(!v('#typed'))return toast('请输入评论');item.replies.push({author:null,text:v('#typed'),replyTo:p.replyIndex!=null?titleOf(item.replies[p.replyIndex].author):null});delete p.replyIndex;p.typed='';p.scrollEnd=true;break
    case 'focus':return $('#typed')?.focus()
    case 'send':{
     const msg=v('#typed')
     if(!msg)return toast('请输入内容')
     if(p.key==='speak'){api.base.session.messages.push({name:S.name,level:12,text:msg});return back({completed:true})}
     if(p.key==='support')S.help.push(msg)
     else {const i=avatarId(p.arg||2);(S.chats[i]??=[]).push(msg);S.times[i]='刚刚';S.order=[i,...S.order.filter(id=>id!==i)]}
     p.typed='';p.find='';p.scrollEnd=true
     break
    }
    case 'mention':{
      replace('speak')
      const field=$('#layer #typed')
      field.value='@'+people[n][0]+' '
      field.dispatchEvent(new Event('input',{bubbles:true}))
      return field.focus({preventScroll:true})
    }
    case 'receipt':S.receivedWage=true;break
    case 'read':Object.keys(S.unread).forEach(key=>S.unread[key]=0);toast('已全部读过');break
    case 'view-cover':p.cover=n;break
    case 'profile-menu':return go('profile',n,{menu:true})
    case 'ignore':S.ignored.has(n)?S.ignored.delete(n):S.ignored.add(n);p.menu=false;break
    case 'bio-menu':p.menu=!p.menu;break
    case 'bio-kick':if(!p.mode)return;p.menu=false;refresh();return toast('已模拟踢出')
    case 'edit-photo':p.picker=arg==='cancel'||arg===p.picker?null:arg;break
    case 'del-image':p.photos.splice(+p.picker,1);p.picker=null;break
    case 'photo-select':
      if(p.photos.includes(n))return toast('已添加这张照片')
      if(p.picker==='add'&&p.photos.length<3)p.photos.push(n)
      else if(p.picker!=='add')p.photos[+p.picker]=n
      p.picker=null;break
    case 'avatar':p.avatar=n;p.picker=null;break
    case 'save':if(!v('#nick'))return toast('请输入昵称');if(!/^\d{1,3}$/.test(p.traits.height)||!/^\d{1,3}$/.test(p.traits.weight))return toast('请填写数字身高和体重')
      S.photos=[...p.photos];S.traits={...p.traits};S.avatar=p.avatar??S.avatar;S.name=v('#nick');S.bio=v('#intro')
      if(p.tags){S.tags=[...p.tags];S.customTags=[...p.customTags]}
      if(api.prev?.key==='mine')api.prev.cover=0
      back({completed:true});return toast('资料已更新')
    case 'bill':p.orderId=arg;p.listY=$('#screen .j-scroll').scrollTop;p.y=0;return refresh(false)
    case 'bill-close':p.orderId=null;p.y=p.listY||0;return refresh(false)
    case 'cash-filter':p.status=n;break
    case 'wallet-tab':if(p.key!==(n?'points':'wallet'))replace(n?'points':'wallet');return
    case 'amount':S.amount=n;break
    case 'channel':S.channel=n;break
    case 'pay':{
     if(p.key!=='pay')return
     if(S.teen)return toast('青少年模式暂不可充值')
     const x=amounts[S.amount];S.gold+=x*10000;S.charges.unshift([channels[S.channel]+' · ￥'+x,cnTime(),'+'+x+'万金币','YJC'+(1001+S.charges.length)])
     back({completed:true});return toast('已模拟充值 '+x+' 万金币')
    }
    case 'exchange':{
     const {q,out,error}=conversion(v('#points'))
     if(error)return toast(error)
     S.point-=q
     S.gold+=out;S.exchanges.unshift([num(q)+' 积分',cnTime(),'+'+num(out)+' 金币','YJP'+(1001+S.exchanges.length)]);p.value=''
     refresh();return toast('已兑换 '+num(out)+' 金币')
    }
    case 'shop-tab':
      if(n===2&&p.key!=='bag')return replace('numberShop')
      if(p.key==='numberShop')return replace('store','',{tab:n})
      p.tab=n;p.y=0;return refresh(false)
    case 'catalog':{
      const category=p.key==='numberShop'?2:catalog[p.key][p.tab]
      if(arg==='store'&&category===2)return go('numberShop')
      return go(arg,'',{tab:catalog[arg].indexOf(category)})
    }
    case 'owned-item':return go('wear',arg)
    case 'buy':{
      const [name,,cost]=goods[arg[0]][arg[1]]
      if(!cost||S.inv.includes(arg))return
      if(S.gold<cost)return go('wallet')
      S.gold-=cost;S.inv.push(arg);replace('wear',arg);return toast(name+' 已放入背包')
    }
    case 'wear':if(!S.inv.includes(arg))return;S.wear[arg[0]]=S.wear[arg[0]]===arg?'':arg;toast(S.wear[arg[0]]?'佩戴成功':'已取消佩戴');break
    case 'size':S.font=n;break
    case 'toggle':S[arg]=!S[arg];break
    case 'clean':back();live.classList.add('clean');return
    case 'channel-share':return toast(t.textContent+' · 仅演示，不实际'+(n===3?'复制':'发送'))
    case 'room-refill':
      if(S.teen)return toast('青少年模式暂不可充值')
      p.charge=newCharge()
      return refresh()
    case 'pickGift':if(p.tab===2&&n!==p.gift)p.qty=1;p.gift=n;break
    case 'give':{
      const session=api.base?.session
      if(!session)return toast('请先进入直播间')
      const [name,price,icon]=gifts[p.tab][p.gift]
      const problem=awardGift({wallet:S,progress:S.progress,host:S.host,gift:gifts[p.tab][p.gift],quantity:p.qty,
        stockIndex:p.tab===3?p.gift:null,scores:api.base.key==='viewerPK'?session.scores:null,seat:0})
      if(problem){
        if(problem.startsWith('余额不足')){p.charge=newCharge(true);return refresh()}
        return toast(problem)
      }
      if(api.base.key==='viewerPK'){
        if(session.cast)session.cast.data.points[0]=session.scores[0]
        else {
          const duel=viewerDuel(S,landing.sets[1],S.host,api.now())
          if(duel)duel.round.points[duel.seat]=session.scores[0]
        }
      }
      session.messages.push('我 送出 '+name+' × '+p.qty+(p.tab===2?boxResult(p.gift,p.qty):''))
      session.lastGift={name,icon,qty:p.qty,until:api.now()+3800}
      return back({completed:true})
    }
    case 'requestMic':p.waiting=true;break
    case 'declineMic':p.declined=true;break
    case 'allowMic':if(api.base.key==='viewerPK'){api.base.onmic=true;return back()}return api.sameRoom('onmic')
    case 'hangup':if(p.key==='viewerPK'){p.onmic=false;break}return api.sameRoom('room')
    case 'studio':return studio.control(p,arg)
    case 'studio-voice':S.voice=n;break
    case 'studio-look':studio.changeLook(p.tab,n);break
    case 'cover':p.picking=!p.picking;break
    case 'choose-cover':S.cover=n;p.picking=false;break
    case 'streamType':S.title=v('#streamTitle');S.liveType=n;break
    case 'live':if(!v('#streamTitle'))return toast('请填写直播标题');S.title=v('#streamTitle');S.seats=[];S.seatMuted={};S.requests=[3,4,6].filter(i=>!S.blocks.has(i));return home('host')
    case 'admin':if(!S.blocks.has(n))S.admins.add(n);break
    case 'unmanage':(p.tab?S.blocks:S.admins).delete(n);break
    case 'seat-tools':return go('requests','',{seat:n})
    case 'nav-card':return go('card',n)
    case 'seat-mute':
      S.seatMuted??={}
      S.seatMuted[n]=!S.seatMuted[n]
      break
    case 'disconnect':p.seat=n;p.confirmSeat=true;break
    case 'keep-seat':p.confirmSeat=false;break
    case 'drop-seat':
      S.seats=S.seats.filter(i=>i!==n)
      if(S.seatMuted)delete S.seatMuted[n]
      p.confirmSeat=false
      return back({completed:true})
    case 'deny':case 'allow':
      if(!S.requests.includes(n)||S.blocks.has(n))return
      if(op==='allow'&&S.seats.length>=5)return toast('观众麦位已满')
      S.requests=S.requests.filter(i=>i!==n)
      if(op==='allow'){
        if(!S.seats.includes(n))S.seats.push(n)
        return api.finishFlow(api.base.key,['panel'])
      }
      toast('已拒绝申请');break
    case 'host-pk':
      if(p.key==='linked')return api.sameRoom('host')
      if(p.key==='playing')return toast('正在 PK 中')
      return go('pk')
    case 'match':return replace('match')
    case 'found':
      toast('')
      p.pair=true
      p.opponent=S.opponent=S.opponent===4?1:4
      p.confirm=api.now()+10000
      break
    case 'accept':
      p.accepted=true
      if(p.acceptedByOther)return startRound()
      break
    case 'challenge':
      S.opponent=n
      return go('match','',{direct:true,opponent:n,confirm:api.now()+10000})
    case 'op-yes':
      if(p.accepted||p.direct)return startRound()
      p.acceptedByOther=true
      break
    case 'op-no':
      if(p.direct){back();return toast('对方已拒绝邀请')}
      p.pair=p.accepted=p.acceptedByOther=false
      p.confirm=null
      if(p.deadline<=api.now()){back();return toast('匹配已结束')}
      toast('对方已拒绝，按原时间继续匹配')
      break
    case 'timeout':back();return toast(p.confirm?'确认超时，未开局':'匹配超时')
    case 'end-round':return closeRound(p.key==='viewerPK')
    case 'invite-again':toast('');p.invite=true;break
    case 'cancel-again':p.invite=false;break
    case 'again':return startRound()
    case 'no-again':p.invite=false;toast('对方拒绝，倒计时继续');break
    case 'continue-link':return api.sameRoom('linked')
    case 'finish':return home('report')
    case 'certify':p.intercept=false;break
    case 'broadcast':
      if(arg==='union'&&S.guildMode===4)return go('guildDesk','admin')
      if(S.verified)return go(arg)
      S.next=arg
      return go(S.reviewMode!=null?'review':'verify','',{intercept:true})
    case 'quick':case 'agree':case 'auth':case 'authTab':case 'sample-key':case 'authDone':
    case 'account':case 'clear':case 'logout':return accounts.handle(op,arg)
    default:throw Error('Unknown action '+op)
   }
   refresh()
 }
 $('.live-phone').addEventListener('input',e=>{
  if(e.target.id==='friend-query'){
    api.page.friendQuery=e.target.value
    $('#screen .inbox-friends').innerHTML=friendRows(e.target.value)
    $('#screen .j-scroll').scrollTop=0
    return
  }
   if(api.page.key==='hostCard'&&e.target.id.startsWith('studio-')){
     api.page.draft[e.target.id.slice(7)]=e.target.value.trim()
   }
   if(api.page.key==='coHost'&&e.target.id==='coSearch')api.page.q=e.target.value.trim()
   if(['points','withdraw-value'].includes(e.target.id))toast('')
   if(e.target.id==='suggest'){
     api.page.draft=e.target.value
     $('#feedback-count').textContent=e.target.value.length
     if(api.page.error){api.page.error='';$('#screen .auth-error')?.remove()}
   }
   if(e.target.id==='reason'){
     api.page.info=e.target.value
     $('#reason-count').textContent=e.target.value.length
   }
   if(e.target.id==='draft'){
     api.page.draft=e.target.value
     $('#draft-count').textContent=e.target.value.length
   }
   if(e.target.id==='typed')api.page.typed=e.target.value
   if(api.page.key==='edit'&&Object.hasOwn(api.page.traits,e.target.id))api.page.traits[e.target.id]=e.target.value
   if(e.target.id==='tag-input')$('#screen [data-arg=addTag]').disabled=!e.target.value.trim()
   if(e.target.id==='nick')api.page.nick=e.target.value
   if(e.target.id==='intro')api.page.intro=e.target.value
   if(e.target.id==='withdraw-value')api.page.value=e.target.value
   if(e.target.type==='search'&&e.target.id!=='query'&&!e.target.value&&api.page.q){
     handle('flow','query:'+e.target.id)
     document.getElementById(e.target.id)?.focus({preventScroll:true})
   }
   if(e.target.id==='query'){
    api.page.q=e.target.value
    api.page.editing=false
    $('#results').innerHTML=searchResults(e.target.value)
   }
   if(e.target.id==='points'){
    api.page.value=e.target.value
    $('#coin-out').innerHTML=conversionHint(e.target.value.trim())
   }
   if(e.target.id==='streamTitle')S.title=e.target.value
   if(e.target.id==='quantity'){api.page.qty=+e.target.value;refresh()}
 })
 $('.live-phone').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing&&e.target.id==='friend-query')return e.target.blur()
   if(e.key==='Enter'&&!e.isComposing&&e.target.type==='search'&&e.target.id!=='query')return handle('flow','query:'+e.target.id)
   if(e.key==='Enter'&&!e.isComposing&&e.target.id==='query'){remember(api.page.q);refresh()}
   if(e.key==='Enter'&&!e.isComposing&&e.target.id==='typed')handle(api.page.key==='detail'?'comment':'send')
 })
 function tick(){
   if(api.isLab||!api.page)return
   const p=api.page
   accounts.tick(p)
   if(p.key==='match'){
     p.deadline??=api.now()+30000
     const left=Math.ceil(((p.confirm||p.deadline)-api.now())/1000)
     if(left<=0){back();return toast(p.confirm?'确认超时，未开局':'匹配超时')}
     $('#match-clock').textContent=p.confirm?'确认剩余 '+left+' 秒':'已等待 '+(30-left)+' 秒 · 剩余 '+left+' 秒'
   }
   const base=api.base
   if(base?.session?.cast)updatePrompt(base.session)
   if(base?.end&&['playing','viewerPK'].includes(base.key)&&p.key!=='result'){
     const sec=Math.max(0,Math.ceil((base.end-api.now())/1000))
     if(sec<=0&&base===p)return closeRound(p.key==='viewerPK')
     const counter=$('.duel-time')
     if(counter)counter.textContent='PK '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
   }
   if(p.key==='result'){
     p.until??=api.now()+60000
     const left=Math.ceil((p.until-api.now())/1000)
     if(left<=0)return api.sameRoom('linked')
     $('#review-clock').textContent='赛后剩余 '+left+' 秒'+(p.invite?' · 等待对方同意':'')
   }
 }
 setInterval(tick,500)
 document.addEventListener('change',e=>{
   if(api.page.key==='wallet'&&e.target.id==='charge-agree')api.page.chargeAgreed=e.target.checked
   if(api.page.key==='guildDesk'&&e.target.id==='gc-range'){
     api.page.period=+e.target.value;return refresh(false)
   }
   if(e.target.matches('input[data-bill]')){
     api.page[e.target.dataset.bill]=e.target.value||undefined;return refresh(false)
   }
   if(api.page.key==='stats'&&e.target.matches('select[data-day]')){
     api.page[e.target.dataset.day]=e.target.value;refresh(false)
   }
 })
 function after(){
   const key=api.page.key
   const p=api.page
   const box=$('#screen .j-scroll')
   if(box&&['chat','support','detail'].includes(key)){
     if(p.scrollEnd||(!p.opened&&key!=='detail')){
       const hit=box.querySelector('.j-chat mark')
       if(hit)box.scrollTop+=hit.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight/3
       else box.scrollTop=box.scrollHeight
     }
     if(p.scrollEnd)$('#screen #typed')?.focus({preventScroll:true})
     p.opened=true
     p.scrollEnd=false
   }
   const active=p.sheet?$('#layer'):$('#screen')
   for(const tab of active.querySelectorAll('.j-tabs button.on,.shop-cat.on')){
     const strip=tab.parentElement
     if(strip.scrollWidth>strip.clientWidth){
       const rect=tab.getBoundingClientRect(),frame=strip.getBoundingClientRect()
       if(rect.left<frame.left||rect.right>frame.right)strip.scrollLeft+=rect.left-frame.left+(rect.width-frame.width)/2
     }
   }
   if(key==='home')connectPromos(api.page)
   if(key==='search')$('#query').focus()
   if(key==='speak')$('#layer #typed').focus({preventScroll:true})
   if(api.base?.session?.messages?.length){
     const chat=$('.chat-sample')
     chat.scrollTop=chat.scrollHeight
   }
   tick()
 }
 return {tick,cast:()=>({S,pic,face,people,gifts,stateBar}),capture:flows.capture,restore:flows.restore,remember,states:controls,sheets,rooms,under,drawRoom,draw,drawSheet,handle,after}
}
