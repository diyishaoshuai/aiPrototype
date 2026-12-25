import { guildCenter } from './guild-center.js'
// 多状态业务页：业务状态共用，表单和演示选项保留在当前导航项。
export function createFlows(ctx){
 const {S,api,A,G,I,E,view,block:B,label:L,para:P,link,row,input,tabs,empty,person,face,pic,hero,records,people,ids,num,uid,follow,goods,gifts,landing,post}=ctx
 const {go,replace,home,back,refresh,feedback:toast}=api
 const F=(arg,s,c='')=>A('flow',s,arg,c)
 const ok=(arg,s)=>F(arg,s,'j-btn')
 const jump=(arg,s,extra='')=>row('flow',s,extra,arg)
 const field=id=>document.getElementById(id)?.value.trim()||''
 const record=(a,b,c)=>`<div class="j-record"><span>${a}<small>${b}</small></span><b>${c}</b></div>`
 const foot=html=>'<div class="fin-foot">'+html+'</div>'
 const dialog=(name,html,sheet=false)=>`<div class="ui-shade ${sheet?'bottom':''}"><section role="dialog" aria-label="${name}"><h3>${name}</h3>${html}</section></div>`
 const choices={
   login:['品牌登录','简版登录'],security:['已绑定','未绑定'],blockWords:['管理列表','添加管理员','设置说明','添加屏蔽词'],payee:['个人银行卡','对公账户','申请条件','签约资料','提交结果'],splash:['白底标语','粉底字标','白底无字'],teen:['未开启','开启验证','关闭验证'],verify:['认证中心','开播前拦截'],home:['大卡推荐','纯双列'],search:['推荐','有结果','无结果'],room:['普通直播','礼物达标','无活动'],profile:['普通访客','房管视角'],
   manual:['未上传','已传两张','已传三张'],machine:['空白','已填写'],review:['审核中','未通过','已通过'],
   union:['未加入','审核中','已驳回','已加入','公会长'],guildDesk:['公会长','成员'],quitGuild:['允许退出','暂不可退'],
   invite:['有收益','零收益','分享底板'],inviteList:['有记录','无记录'],reward:['正常领取','领取失败'],bindCode:['未绑定','已绑定'],anchor:['今日','本周','本月','贡献榜'],withdrawLog:['全部','无记录'],
   cashDetail:['处理中','已到账','已退回'],numberShop:['可选','条件未满足','可领取','冷却中','可再次申请'],code:['键盘收起','键盘展开'],pwdLogin:['键盘收起','键盘展开']
 }
 Object.assign(S,{recent:['小满同学','1082602'],tags:['人美声甜','外向孤独患者','A4腰','情绪化'],customTags:['音乐','旅行','摄影','美食','运动','游戏','阅读'],purchases:[],muted:new Set([3]),words:['示例词'],guildMode:0,reviewMode:null,claim:null,personal:false,company:false})
 // 日流水、周汇总及个人明细使用同一批示例记录，礼物单价取自直播间礼物列表。
 const dateNow=new Date(Date.now()+8*3600000)
 const weekSize=(dateNow.getUTCDay()+6)%7+1
 const sum=rows=>rows.reduce((total,r)=>total+r.amount,0)
 function giftLine(sender,gift,qty){
   const [name,price]=gift
   return {sender,name,qty,amount:price*qty,category:gifts[1].includes(gift)?1:0}
 }
 const samples=[[3,81],[2,45],[2,31],[1,18],[2,23],[1,39],[3,27]]
 const days=Array.from({length:Math.max(30,dateNow.getUTCDate())},(_,i)=>{
   const [count,letters]=samples[i%7]
   const date=new Date(dateNow.getTime()-86400000*i).toISOString().slice(5,10).replace('-','/')
   const rows=[giftLine(i%9,gifts[1][1],count),giftLine((i+1)%9,gifts[1][0],1),giftLine((i+2)%9,gifts[0][3],letters)]
   // 积分为独立的示例到账记录，不由礼物面值推算。
   const points=[59800,39100,38400,22100,37000,25300,51900][i%7]
   return {date,points,minutes:i?35+i:2,fans:i?4+i:18,short:i===0?'今天':i===1?'昨天':date,rows,total:sum(rows)}
 })
 const detail=rows=>B(L('赠送人及礼物 · 流水')+rows.map(({sender,name,qty,amount})=>person(sender,name+' × '+qty,`<b>${num(amount)}</b>`)).join(''))
 const metrics=items=>'<div class="u-metrics">'+items.map(([title,value])=>`<span>${value}<small>${title}</small></span>`).join('')+'</div>'
 const catalog=[['星海公会','1024'],['云岸传媒','1031'],['拾光公会','1080']]
 const guilds=new Map()
 function selectGuild(name,id){
   if(!guilds.has(id)){
     const members=ids.filter(i=>people[i][1]===name)
     const candidates=[4,5,3,1,6].filter(i=>!members.includes(i))
     const pending=members.length?candidates.slice(0,2):[]
     const receipts=members.filter(i=>i!==8).map((host,i)=>({
       host,rows:[giftLine((host+2)%9,gifts[1][1],i+1),giftLine((host+4)%9,gifts[0][3],i+2)]
     }))
     guilds.set(id,{members,pending,receipts,sent:new Set(),board:members.length?'欢迎加入，开播前请先查看主播规范。':''})
   }
   S.guildName=name
   S.guildId=id
   S.guild=guilds.get(id)
 }
 selectGuild(...catalog[0])
 const canPublish=p=>p.arg==='admin'||(!p.arg&&S.guildMode===4)
 const application=p=>S.withdrawals.find(x=>x.id===Number(p.arg))
 const cashStatus=(x,status)=>[x.type?'待审核':'处理中','已到账','已退回'][status]
 function mode(p){
   if(p.key==='cashDetail')return application(p)?.status??p.mode??0
   if(p.key==='payee')return p.submitted?4:p.form?3:p.conditions?2:Number(p.arg==='company')
   if(p.key==='blockWords')return p.addAdmin?1:p.help?2:p.addWord?3:0
   if(p.key==='security')return Number(!!S.unbound)
   if(p.key==='verify')return Number(!!p.intercept)
   if(p.key==='teen')return p.confirm?(S.teen?2:1):S.teen?-1:0
   if(p.key==='anchor')return p.leader?3:p.tab
   if(p.key==='union')return S.guildMode
   if(p.key==='review')return S.reviewMode??0
   if(p.key==='guildDesk')return p.mode??Number(p.arg==='member')
   if(p.key==='bindCode')return Number(!!S.bound)
   if(p.key==='search')return !p.q?0:ids.some(i=>(people[i][0]+uid(i)+(i===0?'666888':'')).includes(p.q))?1:2
   return p.mode||0
 }
 function states(p){
   const opts=choices[p.key]
   const commands=['room','viewerPK','onmic'].includes(p.key)?F('offline','模拟主播下播','wave-simulate'):''
   if(!opts&&!commands)return ''
   return `<h3>演示状态</h3><div class="wave-states">${(opts||[]).map((s,i)=>F('state:'+i,s,mode(p)===i?'selected':'')).join('')}${commands}</div>`
 }
 function change(p,n){
   p.mode=n
   p.y=0
   switch(p.key){
    case 'anchor':p.leader=n===3;p.tab=p.leader?0:n;break
    case 'blockWords':p.addAdmin=n===1;p.help=n===2;p.addWord=n===3;break
    case 'payee':p.arg=n?'company':'personal';p.conditions=n===2;p.form=n>=3;p.submitted=n===4;break
    case 'security':S.unbound=!!n;break
    case 'verify':p.intercept=!!n;break
    case 'teen':p.confirm=!!n;S.teen=n===2;p.pin=p.pinAgain=p.teenCode=false;p.error='';break
    case 'home':p.channel=0;break
    case 'room':
      p.noEvent=n===2
      break
    case 'search':p.q=['','小满','未匹配的用户'][n];break
    case 'manual':p.filled=false;p.agreed=undefined;p.files=[0,3,7][n];break
    case 'machine':p.agreed=undefined;p.filled=!!n;break
    case 'review':S.reviewMode=n;S.verified=n===2;break
    case 'union':S.guildMode=n;break
    case 'invite':p.share=n===2;p.rules=false;break
    case 'bindCode':S.bound=!!n;p.confirm=p.invalid=false;p.rules=false;break
    case 'reward':
      if(S.claim)return toast('本笔已领取，刷新原型可重新演示')
      p.stage=0;S.claim=null;break
    case 'cashDetail':{
      const entry=application(p)
      if(entry)entry.status=n
      break
    }
    case 'numberShop':p.q='';p.confirm=p.rules=false;p.preview=n?0:null;break
   }
   refresh(false)
 }
 const sample=(id,ph='输入昵称或 ID',v='')=>input(id,ph,v,'search')+ok('query:'+id,'搜索')
 const commonTags=['人美声甜','外向孤独患者','A4腰','情绪化','纯欲天花板','淡颜甜妹','高冷御姐','初恋男神','刀削侧脸','单眼皮帅哥','痞帅少年','高冷男神','侧颜杀','少年感']
 function draw(p){
   const {key:k,tab:t}=p, m=mode(p)
   if(k==='hourRank')return view('小时榜',hero('人气主播',people[t][0],'当前排名 01','rose')+B(ids.slice(0,7).map((_,j)=>{const i=(j+t)%8;return person(i,'第 '+(j+1)+' 名',A('room','看直播',i,'j-follow'))}).join('')),{top:tabs(['本小时','上一小时'],t)})
   if(k==='liveEnded'){
     const i=Number(p.arg||0)
     return view('',`<h2>直播已结束</h2><div class="end-away">${G('profile',face(i,18),i)}<b>${people[i][0]}</b>${follow(i)}</div>`+
       L('继续看直播')+landing.cards(ids.filter(n=>n!==i&&n!==8).slice(0,2)),{cls:'end-show',head:A('root',I('close'),'home','end-close','回到首页')})
   }
   if(k==='moderate'){
     const list=t?S.blocks:S.muted
     return view('直播间管理',list.size?B([...list].map(i=>person(i,'ID：'+uid(i),F('free:'+i,t?'移出黑名单':'解除禁言','j-follow'))).join('')):empty('暂无受限用户'),{cls:'studio-ui',top:tabs(['禁言名单','黑名单'],t)})
   }
   if(k==='blockWords'){
     const manage=ids.filter(i=>i!==9&&!S.admins.has(i)&&!S.blocks.has(i)&&
       [people[i][0],uid(i),i===0?'666888':''].some(s=>s.includes(p.q||''))).slice(0,6)
     const admins=[...S.admins].map(i=>person(i,'ID：'+uid(i),F('removeAdmin:'+i,'移除','j-follow'))).join('')
     const add=dialog('添加管理员',`<div class="u-find">${sample('adminQuery','请输入昵称 / ID / 靓号',p.q)}</div>`+L('在粉丝列表中选择')+(manage.map(i=>person(i,'ID：'+uid(i)+(i===0?'　靓号 666888':''),F('addAdmin:'+i,'添加','j-follow'))).join('')||P('没有匹配的用户'))+F('adminPanel','关闭','j-secret'),true)
     const help=dialog('管理员设置说明',P('选择用户后点击添加。已添加的房管会同步到直播间管理列表。被拉黑的账号不可添加。')+ok('adminHelp','我知道了'),true)
     return view('直播管理',link('moderate','拉黑与禁言设置')+
       `<h3 class="u-day">${F('wordInput','＋ 添加','j-follow')}屏蔽词设置　${S.words.length}</h3>`+
       P('点击已添加的屏蔽词可移除。')+
       S.words.map((w,i)=>F('removeWord:'+i,E(w)+' ×','word-pill')).join('')+
       (p.addWord?`<div class="u-find">${input('word','请输入屏蔽词，最多20个字','','text',20)}${ok('addWord','确认')}</div>`:'')+
       `<h3 class="u-day">${F('adminPanel','＋ 添加','j-follow')}管理员　${S.admins.size}</h3>`+
       F('adminHelp','管理员设置说明 ›','u-home')+(admins||P('添加管理员，协助禁言、拉黑和直播间管理。'))+
       (p.addAdmin?add:p.help?help:''),{cls:'studio-ui'})
   }
   if(k==='tagEdit'){
     const source=api.prev?.key==='edit'&&api.prev.tags?api.prev:S
     p.tags??=[...source.tags]
     p.customTags??=[...source.customTags]
     if(p.adding)return view('标签输入',B('<b>自定义标签</b>'+input('tag-input','请输入标签','','text',10)),{cls:'edit-bio',right:'<button data-action="flow" data-arg="addTag" class="post-submit" disabled>保存</button>'})
     const chips=(list,custom=false)=>`<div class="tag-cloud">${list.map((s,i)=>{
       const active=p.tags.includes(s),remove=custom&&p.deleting
       return F((remove?'removeTag:':custom?'customTag:':'tag:')+i,E(s)+(remove?' ×':active?' ✓':''),active&&!remove?'picked':'')
     }).join('')}</div>`
     return view('个性标签',B('<div class="edit-title">常用标签<small>可多选</small></div>'+chips(commonTags))+
       B('<div class="edit-title">自定义标签'+(p.customTags.length?F('tagMode',p.deleting?'完成':'删除'):'')+'</div>'+chips(p.customTags,true)+
         (p.deleting?P('点标签上的 × 删除'):F('newTag','＋ 添加标签','tag-new'))),{cls:'edit-bio',right:F('saveTags','保存','post-submit')})
   }
   if(k==='complaint'){
     const dynamic=p.arg.startsWith('post')||!p.arg
     const id=+p.arg.split(':')[1]||0
     const reasons=[
       ['对他人造成困扰或危害','含有违法违规、色情低俗、涉嫌诈骗、违规营销及其他可能导致他人困扰或危害的内容'],
       ['侵犯我/我的公会的权益','含有中伤名誉、泄露肖像及隐私、抄袭搬运、假冒商标或专利、冒充身份等对我造成侵权的内容']
     ]
     const bottom=`<div class="day-submit"><button class="j-btn" data-action="flow" data-arg="${p.describe?'report':'describe'}" ${p.reason==null?'disabled':''}>提交</button></div>`
     if(p.describe)return view('举报',B(person(id,'ID: '+uid(id)))+L('填写举报描述')+
       `<div class="day-input"><textarea id="reason" maxlength="500" placeholder="描述理由，请不要超过500字哦~">${E(p.info)}</textarea><small><span id="reason-count">${p.info?.length||0}</span>/500</small></div>`,{cls:'day-form',bottom})
     return view('',`<h3>选择${dynamic?'动态':'用户'}举报原因</h3>`+reasons.map(([t,s],i)=>F('reason:'+i,`<b>${t}</b><small>${s}</small><i>${p.reason===i?I('check'):''}</i>`,'day-reason'+(p.reason===i?' on':''))).join(''),{cls:'day-choice',bottom})
   }
   if(k==='inboxSearch'){
     const q=p.q?.trim()||''
     const head=`<div class="msg-search">${A('back',I('back'))}<div>${I('search')}${input('inbox','请输入昵称/ID/靓号',q,'search')}${F('query:inbox','搜索')}</div></div>`
     const users=[...new Set([...S.order.filter(Number.isInteger),...ids])]
     const results=users.filter(i=>[people[i][0],uid(i),i===0?'666888':'',...S.chats[i]||[]].some(x=>x.includes(q)))
     const rows=results.map(i=>{
       const info=S.chats[i]?.find(msg=>msg.includes(q))||('ID:'+uid(i)+(i===0?'　靓号 666888':''))
       return person(i,E(info),follow(i),'chat')
     }).join('')
     return view('',q?rows||empty('暂无匹配的用户'):'',{head,cls:'msg-finder'})
   }
   if(k==='contacts'){
     const list=t?ids.slice(0,6):[...S.follow]
     return view('通讯录',list.length?B(list.map(i=>person(i,'',I('msg'),'chat')).join('')):empty('暂无关注的用户'),{top:tabs(['关注','粉丝'],t)})
   }
   if(k==='wage')return view('结算明细',hero('本期结算积分','26,000','已到账','violet')+B(record('直播收益','上周','26,000 积分')+link('points','查看余额')))
   if(k==='manual'||k==='machine'){
     const manual=k==='manual'
     const ready=manual?p.files===7:p.filled
     const filled=p.filled||p.files
     const allowed=ready&&p.agreed!==false
     const cards=['身份证人像面','身份证国徽面','手持身份证人像面'].map((s,i)=>{
       const done=p.files&(1<<i)
       return F('file:'+i,`<i class="proof${i}">${done?I('check'):''}</i><span>${s}${done?'<small>✓ 已上传</small>':''}</span><b>${done?'移除':'上传'}</b>`,'proof')
     }).join('')
     const row=(t,v)=>F('fill',`<b>${t}</b><span>${v}</span>`,'proof-field')
     const body=(manual?'':L('填写实名信息'))+row('真实姓名',filled?'示例姓名':'点击填入示例姓名')+row('身份证件号码',filled?'•••• •••• •••• 1234':'点击填入示例号码')+
       (manual?L(`证件照上传 <small>已上传 ${[0,1,2].filter(i=>p.files&(1<<i)).length}/3</small>`)+P('点击选择示例图片，不读取相册。')+cards:'')+
       `<div class="proof-agree">${F('proofAgree',(p.agreed??!!filled?'☑':'□')+'　我已阅读并同意')}${G('terms','《实名认证协议》')}</div>`
     return view(manual?'人工审核':'机器审核',body,{cls:'fin-ui proof-ui',bottom:foot(`<button class="j-btn" data-action="flow" data-arg="verifySubmit" ${allowed?'':'disabled'}>${manual?'提交审核':'提交认证'}</button>`)})
   }
   if(k==='review')return view('认证结果',`<div class="proof-result"><i>${['…','!','✓'][m]}</i><h2>${['资料已提交','认证未通过','认证成功'][m]}</h2><p>${['审核完成后，可在认证中心查看结果。','请核对姓名、证件号码和上传的照片。','现在可以使用主播功能了。'][m]}</p></div>`,
     {cls:'fin-ui proof-ui',bottom:foot(ok('reviewNext',['完成','重新提交','继续'][m]))})
   if(k==='earnings'&&p.arg.startsWith('guild:')){
     const host=Number(p.arg.slice(6))
     const info=S.guild.receipts.find(r=>r.host===host)
     return view('公会收礼明细',info?hero(people[host][0]+' · 今日流水',num(sum(info.rows)),E(S.guildName),'violet')+detail(info.rows):empty('今日暂无收礼记录'))
   }
   if(k==='report'){
     const today=days[0],summary=p.summary
     const time=t=>new Date(t).toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})
     const duration=summary?Math.max(0,Math.floor((summary.end-summary.start)/1000)):0
     const period=summary?time(summary.start)+' – '+time(summary.end)+'　共 '+Math.floor(duration/60)+' 分 '+duration%60+' 秒':'13:55 – 13:57　共 '+today.minutes+' 分钟'
     return view('',`<div class="studio-report"><h2>直播已结束</h2><p>${period}</p>
       ${summary?'<p>本场演示 · 收到 '+summary.gifts+' 笔礼物</p>':''}
       <div class="end-box"><b>${summary?'其他数据（示例）':'本场数据（示例）'}</b><div>
         <span>收获积分<b>${num(today.points)}</b></span><span>新增粉丝<b>${today.fans}</b></span><span>观众人数<b>326</b></span>
       </div><div><span>观看粉丝<b>59</b></span><span>送礼人数<b>${summary?Number(summary.gifts>0):new Set(today.rows.map(r=>r.sender)).size}</b></span></div></div></div>`,
       {cls:'end-show',head:A('root',I('back'),'home','end-close','返回首页'),bottom:`<div class="end-exit">${A('nav','前往主播中心','anchor','j-btn')}${A('root','返回首页','home')}</div>`})
   }
   if(k==='stats'){
     const start=p.from||days[0].date,end=p.to||days[0].date
     const pick=(key,value)=>`<select data-day="${key}" aria-label="${key==='from'?'起始':'结束'}日期">${days.map(d=>`<option ${d.date===value?'selected':''}>${d.date}</option>`).join('')}</select>`
     const picker=`<div class="u-range">${pick('from',start)}至${pick('to',end)}</div>`
     const from=days.findIndex(d=>d.date===start),to=days.findIndex(d=>d.date===end)
     const content=days.slice(to,from+1).map((d,i)=>B(
       `<div class="studio-date"><b>${d.date}</b>${F('day:'+(to+i),'数据详情 ›')}</div>`+
       metrics([['当日流水',num(d.total)],['收获积分',num(d.points)],['开播时长',d.minutes+' 分']]),'u-tile')).join('')
     return view('直播数据',picker+(content||P('开始日期不能晚于结束日期')),{cls:'studio-ui'})
   }
   if(k==='anchor'||k==='summary'){
     const period=['今日','本周','本月'][t]
     const single=k==='summary'&&p.arg!==''
     const list=single?[days[+p.arg]]:days.slice(0,[1,weekSize,dateNow.getUTCDate()][t])
     const all=list.flatMap(d=>d.rows)
     const total=field=>list.reduce((acc,d)=>acc+d[field],0)
     const rows=p.leader?all.filter(r=>r.category===(p.rankTab||0)):all
     const grouped=new Map()
     for(const r of rows)grouped.set(r.sender,(grouped.get(r.sender)||0)+r.amount)
     const sorted=[...grouped].sort((a,b)=>b[1]-a[1])
     const chart=sorted.map(([id,value],i)=>`<div class="u-sender"><strong>${String(i+1).padStart(2,'0')}</strong>${person(id,'ID：'+uid(id),`<b>${num(value)}</b>`)}</div>`).join('')
     if(p.leader){
       const podium=[1,0,2].map(i=>{
         const rec=sorted[i]
         return rec?G('profile',face(rec[0],16)+`<small>第 ${i+1} 名</small><b>${people[rec[0]][0]}</b>${num(rec[1])}`,rec[0]):'<span></span>'
       }).join('')
       return view('贡献榜单',L(period+'贡献流水 · '+num(sum(rows)))+'<div class="u-top">'+podium+'</div>'+chart,
         {cls:'studio-ui medals',head:'<div class="j-head" aria-label="贡献榜单">'+A('back',I('back'))+tabs(['趣味榜','推荐榜'],p.rankTab||0,'rankType')+'<span></span></div>'})
     }
     const main=`<div class="u-sum"><small>${single?list[0].date:period}流水</small>
       <h2>${num(sum(rows))} ${k==='anchor'?F('period','数据详情 ›'):''}</h2>`+
       metrics([['打赏人数',grouped.size],['新增粉丝',total('fans')],['开播时长',total('minutes')+' 分']])+'</div>'

     if(k==='summary'){
       const recommended=all.filter(r=>r.category===1)
       return view('数据详情',main+record('收获积分','',num(total('points')))+
         L('推荐礼物详情')+detail(recommended)+G('earnings','查看单日礼物明细 ›',single?p.arg:0)+
         L('榜单流水')+chart,{cls:'studio-ui'})
     }
     const menu=`<div class="u-menu">${G('stats',I('chart')+'直播数据')}${G('blockWords',I('settings')+'直播管理')}${F('leader',I('medal')+'贡献榜单')}</div>`
     return view('主播中心',main+L('基础功能')+menu+L('榜单流水')+chart+
       link('wage','结算明细','到账积分')+(S.guildMode===4?G('guildDesk','公会中心 ›','admin'):link('union','公会中心')),
       {cls:'studio-ui blush',top:tabs(['今日数据','本周数据','本月数据'],t),bottom:foot(A('nav','去开播','ready','j-btn'))})
   }
   if(k==='earnings'){
     const day=days[p.arg!==''&&!p.selected?Number(p.arg):t]||days[0]
     return view('礼物明细',hero('收到的礼物流水',num(day.total),day.date+' · 北京时间','rose')+detail(day.rows),
       {top:`<div class="studio-days">${tabs(days.slice(0,Math.max(7,days.indexOf(day)+1)).map(d=>d.short),days.indexOf(day),'earnDay')}</div>`})
   }
   if(k==='union'){
     const member=m>=3, pending=m===1
     const title=['你还没有加入公会','公会申请审核中','公会申请未通过','已加入公会','公会长'][m]
     const next=member?A('flow',m===4?'进入公会管理':'查看公会数据','desk','j-btn')+(m===3?G('quitGuild','退出公会'):''):
       pending?'':A('nav',m?'重新申请':'加入公会','applyGuild','j-btn')+G('newGuild','创建公会')
     const info=`<div class="union-status ${m?'':'blank'}"><i>${I(!m?'home':pending?'clock':m===2?'close':'check')}</i><span><b>${title}</b><small>${['可以申请加入公会，或创建自己的公会','请等待审核结果，无需重复提交','请核对申请资料后重试','可查看公会公告和数据','可管理成员和发布公告'][m]}</small></span></div>`
     return view(m?'公会中心':'加入公会',info+(m?B(`${face(2,14)}<span><small>所属公会 · ${S.guildId}</small>${E(S.guildName)}</span>`,'u-own'):'')+
       (member?link('guildBoard','公会公告',m===4?'编辑':'查看')+G('guild','浏览公会主页','mine'):'')+(!m?foot(next):''),{cls:'studio-ui',bottom:m?foot(next):''})
   }
   if(k==='applyGuild'||k==='newGuild'){
     if(!p.preview&&(S.guildMode===1||S.guildMode>=3))return view('公会申请',B(P(S.guildMode===1?'申请审核中，请勿重复提交。':'已加入公会。')+link('union')),{cls:'studio-ui'})
     if(k==='newGuild')return view('创建公会',`<div class="u-banner"><b>云鲸直播，陪你成长</b>${P('填写公会资料后提交审核')}${I('mic')}</div>`+
       L('公会资料')+record('公会 ID','',String(2000+guilds.size))+'公会名称'+input('guildName','请输入公会名称',p.name||'','text',16)+
       L('联系方式')+jump('materials','申请资料',p.filled?'已添加':'填入示例')+(p.filled?record('联系人','示例联系人','138 **** 0268'):'')+
       L('入驻要求')+P('请核对公会名称与联系方式，审核通过后可进入公会管理。仅使用示例资料演示，不要输入真实证件和联系方式。'),
       {cls:'studio-ui',bottom:foot(ok('submitGuild','提交审核'))})
     const options=catalog.filter(a=>a.some(v=>v.includes(p.q||'')))
     return view('加入公会',`<div class="u-find">${sample('guildQuery','请输入昵称 / ID / 编号',p.q)}</div>`+
       (options.length?L(p.q?'搜索结果':'推荐公会')+options.map(([s,id],j)=>`<div class="j-person">${face(j+1)}<span>${s}<small>ID：${id}</small></span>${F('selectGuild:'+s,'加入','j-follow')}</div>`).join(''):empty('未找到相关公会'))+
       (p.confirm?dialog('申请加入公会',L(E(p.confirm))+ok('submitGuild','确认申请')+F('cancelConfirm','取消','j-secret')):''),{cls:'studio-ui'})
   }
   if(k==='guildDesk'){
     const admin=!m
     if(admin)return guildCenter(ctx,p,{days,weekSize,dateNow,sample,metrics,record,dialog,detail})
     const {members,receipts,sent,pending}=S.guild
     const liveFlow=receipts.reduce((n,r)=>n+sum(r.rows),0)
     const content=[
       ()=>L('今日直播数据')+record('公会成员','当前人数',members.length+' 人')+
         record('开播主播','今日去重',receipts.length+' 人')+record('收到的礼物流水','按旗下开播主播合计',num(liveFlow)),
       ()=>L('今日收礼 · 按主播')+(receipts.map(({host,rows})=>person(host,'礼物流水 '+num(sum(rows)),G('earnings','明细','guild:'+host))).join('')||P('今日暂无收礼记录')),
       ()=>members.map(i=>person(i,'ID：'+uid(i))).join('')||P('暂无成员'),
       ()=>link('memberFind')+([...sent].map(i=>person(i,'已邀请')).join('')||P('暂无已发送的邀请')),
       ()=>pending.map(i=>person(i,'申请加入',F('reject:'+i,'拒绝')+F('accept:'+i,'同意','j-follow'))).join('')||P('暂无待审批申请')
     ]
     const index=!admin&&t>2?0:t
     const names=['今日数据','礼物详情','主播管理','邀请加入','入会审核']
     const tools=[['people','主播管理',2],['add','邀请加入',3],['doc','入会审核',4],['chart','礼物详情',1]]
     const menu=`<div class="u-menu">${tools.filter(([, ,i])=>admin||i<3).map(([icon,name,i])=>A('tab',I(icon)+name,i)).join('')}${F('board',I('bell')+'公会公告')}</div>`
     const tiles=`<div class="u-sum"><h3>今日数据 ${A('tab','数据详情 ›',1)}</h3><div class="u-metrics"><span>${num(liveFlow)}<small>礼物流水</small></span><span>${receipts.length}<small>开播主播</small></span><span>${members.length}<small>公会人数</small></span></div></div>`
     const query=`<div class="u-find">${sample('dataQuery','请输入昵称 / ID / 靓号',p.q)}</div>`
     const filtered=receipts.filter(x=>(people[x.host][0]+uid(x.host)).includes(p.q||''))
     const list=filtered.map(({host,rows})=>B(person(host,'ID：'+uid(host),G('earnings','数据详情 ›','guild:'+host))+record('今日流水','',num(sum(rows))),'u-tile')).join('')||empty('暂无匹配数据')
     return view(index?names[index]:'公会中心',index===0?tiles+menu+L(E(S.guildName)+' · 今日开播 '+receipts.length+'/'+members.length)+list+(!admin?link('quitGuild'):''):
       A('tab','‹ 返回公会中心',0,'u-home')+(index===1?query+list:content[index]()),{cls:'studio-ui'})
   }
   if(k==='memberFind'){
     const list=ids.filter(i=>!S.guild.members.includes(i)&&!S.guild.pending.includes(i)&&(people[i][0]+uid(i)).includes(p.q||''))
     return view('邀请主播',`<div class="u-find">${sample('personSearch','主播昵称或 ID',p.q)}</div>`+(list.length?B(list.map(i=>person(i,'',S.guild.sent.has(i)?'<small>已邀请</small>':F('sendInvite:'+i,'邀请','j-follow'))).join('')):empty('暂无可邀请主播')),{cls:'studio-ui'})
   }
   if(k==='guildBoard')return view('公告',L(canPublish(p)?'填写公告':'公会公告')+P(E(S.guildName))+(canPublish(p)?`<textarea id="board" maxlength="200" rows="9" placeholder="请输入公告内容，最多 200 字">${E(S.guild.board)}</textarea>`+ok('boardSave','确认发布'):P(E(S.guild.board)||'暂无公告')),{cls:'studio-ui'})
   if(k==='quitGuild')return view('退出公会',B(L(E(S.guildName))+P(m?'存在未完成的业务，暂不可退出，请联系公会长。':'退出后将不再是该公会成员，确定退出吗？')+(m?link('support'):ok('quit','确认退出'))+A('back','返回','','j-secret')))
   if(k==='purchaseLog')return view('购买记录',S.purchases.length?B(S.purchases.map(id=>{
       const [name,,price,days]=goods[id[0]][id[1]]
       return jump('owned:'+id,name+' · '+days+'天',num(price)+' 金币')
     }).join('')):empty('暂无购买记录','store','去商城'))
   if(k==='numberShop'){
     const nums=goods[2]
     if(p.rules)return view('靓号规则',B(L('靓号获取')+P('查看当前可申请的号码。达到条件后，选择靓号并确认领取，未达到条件时暂不能领取。')+L('查看与使用')+P('领取后前往背包中的靓号分类，选择要展示的号码。可取消佩戴或更换其他已拥有的号码。')+L('再次申请')+P('以当前页面显示的申请资格和有效期为准。已拥有的号码不能重复领取。')),{cls:'fin-ui',bottom:foot(ok('rules','我知道了'))})
     const line=nums.map(([name],i)=>name.includes(p.q||'')?F('number:'+i,`<b>靓 ${name}</b><small>${S.inv.includes('2'+i)?'已领取':['查看详情','未满足要求','可领取','暂不可申请','可再次申请'][m]}</small>`):'').join('')
     const idx=p.preview
     const has=idx!=null&&S.inv.includes('2'+idx)
     const action=has?ok('owned:2'+idx,'已领取 · 去佩戴'):!m?G('product','查看详情','2'+idx):m===1||m===3?`<button class="j-btn" disabled>${m===1?'未满足条件':'再次申请'}</button>`:ok('claimNo',m===4?'再次申请':'领取')
     const preview=idx==null?'':dialog('效果预览',`<div class="no-preview">${face(S.avatar,17)}<span>${E(S.name)}<b>靓 ${nums[idx][0]}</b></span></div>`+L(nums[idx][0].length+' 位靓号')+P('可在背包中佩戴 · 有效期 '+nums[idx][3]+' 天')+action+F('closeNo','关闭','j-secret'),true)
     const confirm=p.confirm?dialog('确认领取',P('确定领取靓号 '+nums[idx][0]+' 吗？')+ok('confirmNo','确认')+F('cancelConfirm','取消','j-secret')):''
     return view('靓号中心',`<div class="no-search">${input('numberSearch','搜索靓号',p.q||'','search')}${F('query:numberSearch','搜索')}${F('rules','规则')}</div>`+(line?`<div class="no-grid">${line}</div>`:empty('没有匹配的靓号'))+preview+confirm,{cls:'fin-ui no-detail',right:G('bag','背包')})
   }
   if(['invite','inviteList','bindCode','reward','invitePoster'].includes(k)){
     const code=`<div class="iv-code"><div>我的邀请码<b>YJ8261</b></div>${F('copy','复制')}</div>`
     const options={cls:'fin-ui invite-ui',right:F('ivRules','活动规则')}
     if(p.rules)return view('活动规则',B(L('邀请好友')+P('从邀请页复制邀请码或打开海报，分享给好友。')+L('绑定邀请人')+P('输入邀请码，核对邀请人后确认绑定。已绑定后不可重复操作。')+L('查看收益')+P('邀请记录和收益明细分开展示。可领取的收益可选择金币或积分，成功后在钱包查看。')),{cls:'fin-ui',bottom:foot(ok('ivRules','返回活动'))})
     if(k==='invitePoster')return view('邀请海报',`<div class="iv-poster"></div>`+B(`<div class="iv-pass">${face(S.avatar,16)}<span>我的邀请码<b>YJ8261</b>加入云鲸</span></div>`)+ok('savePoster','保存海报')+F('copy','复制邀请码','j-secret'),{cls:'fin-ui invite-ui'})
     const art='<div class="iv-art"></div>'
     const none=k==='invite'&&m===1
     const val=none||S.claim?'0':'1,000'
     const list=(k==='inviteList'?m:none)?empty('暂无记录'):t?S.claim?record('邀请奖励','已领取',S.claim):link('reward','邀请奖励','待领取'):person(3,'已注册',`<small>${S.bound?'已绑定':'已注册'}</small>`)
     const feed=tabs(['我的邀请','收益明细'],t)+B(list)+((k==='invite')?link('inviteList','全部明细'):'')
     if(k==='inviteList')return view('邀请明细',feed,{cls:'fin-ui'})
     const share=p.share?dialog('邀请好友',code+`<div class="iv-actions">${['微信好友','朋友圈','复制邀请码','邀请海报'].map((s,i)=>F(['mockShare:0','mockShare:1','copy','poster'][i],`<i></i>${s}`)).join('')}</div>`+F('ivShare','取消','j-secret'),true):''
     const main=art+`<div class="iv-amount"><span>可兑换收益<strong>${val}</strong></span>${none?'':G('reward',S.claim?'已领取':'去兑换 ›')}<div>今日收益 <b>${none?'0':'1,000'}</b><i></i>累计收益 <b>${none?'0':'1,000'}</b></div></div>`+
       ok('ivShare','立即邀请')+`<div class="iv-link">${F('copy','我的邀请码　<b>YJ8261</b>　⧉')}${G('bindCode',S.bound?'已绑定 ›':'填写邀请码 ›')}</div>`+feed+share
     if(k==='invite')return view('邀请有奖',main,options)
     if(k==='bindCode'){
       const popup=p.invalid?dialog('绑定失败','<i class="iv-error"></i>'+L('邀请码错误')+P('请向好友确认邀请码后重新填写。')+ok('retryBind','重新填写')):p.confirm&&!S.bound?dialog('确认绑定',person(0,'邀请码：YJ1024')+ok('bind','确认绑定')+F('cancelConfirm','重新输入','j-secret')):''
       return view('填写邀请码',art+B(m?L('绑定成功')+person(0,'已绑定')+A('nav','返回活动','invite','j-btn'):L('填写好友邀请码')+P('仅使用演示邀请码 YJ1024')+input('inviteCode','请输入邀请码',p.code||'','text',6)+P('绑定后无法更换邀请人，请确认邀请码。')+ok('checkCode','确认绑定')+A('back','返回活动','','j-secret'))+popup,options)
     }
     const value=t?'1,000 积分':'1,000 金币'
     const result=S.claim?dialog('兑换成功',`<i class="fund-icon ${S.claim.includes('积分')?'gem':'coin'}"></i>`+L(S.claim+' 已到账')+P('奖励已存入我的钱包')+A('nav','查看我的钱包',S.claim.includes('积分')?'points':'wallet','j-btn')+A('back','返回活动','','j-secret')):
       p.stage===2?dialog('兑换失败','<i class="iv-error"></i>'+P('请稍后重试。')+ok('retry','重新兑换')):
       p.stage===1?dialog('确认兑换',L(value)+ok('claim','确认领取')+F('retry','取消','j-secret')):
       dialog(t?'兑换积分':'兑换金币',`<div class="iv-total">可兑换收益<b>${val}</b></div>`+tabs(['金币','积分'],t)+P('本次兑换 '+value)+ok('askClaim','确认兑换')+A('back','取消','','j-secret'))
     return view('邀请有奖','<div inert>'+main+'</div>'+result,options)
   }
   if(k==='agentLog')return view('代充记录',t?empty('暂无记录'):B(jump('order','代充订单 · 09:20','已完成')+(p.order?record('示例订单 YJ008','金币已到账','18万金币'):'')),{top:tabs(['今天','昨天'],t)})
   if(k==='withdraw'){
     const linked=t?S.company:S.personal
     const type=t?'对公账户':'个人银行卡'
     const account=t?'示例公司 · 0326':'示例银行 · 6218'
     const opts={right:G('withdrawLog','提现记录'),cls:'fin-ui'}
     const badge=`<div class="fin-balance">可提现积分<b>${num(S.point)} <small>积分</small></b></div>`
     if((!linked||p.choose)&&!p.entry&&!p.confirm)return view('积分提现',badge+`<h3>选择提现方式</h3>`+
       ['个人提现','对公提现'].map((title,i)=>F('cashTab:'+i,`<i class="fund-icon bank-${i}"></i><span>${title}<small>${i?'提现至已签约的对公账户':'提现至本人银行卡'}</small></span><em></em>`,'fin-option '+(i===t?'selected':''))).join(''),
       {...opts,bottom:foot(ok('nextCash','下一步'))})
     if(p.confirm)return view('确认提现',B(L('请核对提现信息')+
       record('收款类型','',type)+record('收款账户','',account)+record('提现积分','',num(p.amount)+' 积分')),
       {...opts,bottom:foot(ok('sendCash','确认提交')+F('cancelConfirm','返回修改','j-secret'))})
     return view(t?'对公提现':'个人提现',F('account',`<i class="fund-icon bank-${t}"></i><span><small>到账账户</small>${linked?account:'选择'+type}</span><strong>${linked?'更换':'添加'}</strong>`,'fin-option')+
       B(L('提现积分')+`<div class="fin-amount">${input('withdraw-value','请输入整数积分',p.value||'','text',16)}${F('allCash','全部提现')}</div>`+
       P('可提现 '+num(S.point)+' 积分')+record('收款类型','',type)+
       (t?jump('agreement','对公提现协议',p.signed?'已同意':'阅读'):'')+
       (p.showTerms?P('演示对公收款流程，请核对账户与主体。')+F('sign','同意协议','j-secret'):'')+
       F('chooseCash','切换提现方式','j-secret'))+P('仅演示申请流程，不进行真实转账。'),{...opts,bottom:foot(ok('requestCash','下一步'))})
   }
   if(k==='payee'){
     const corp=p.arg==='company'
     const data=corp?[['企业 / 机构名称','示例公司'],['统一社会信用代码','9144 ******** 321X'],['企业 / 机构地址','示例科技园'],['对公账户开户行','示例银行科技园支行'],['对公账户卡号','7559 **** **** 0326']]:[['姓名','陈＊'],['手机号','138 **** 0268'],['开户银行','示例银行'],['银行支行','示例银行科技园支行'],['银行卡号','6222 **** **** 6218']]
     if(corp&&!p.form)return view('对公账户',L('选择到账账户')+F('savePayee','<em></em><span>示例公司　<mark>签约通过</mark><small>示例银行 · 尾号 0326</small></span>','fin-option selected')+
       B(jump('conditions','＋　新增对公账户'))+
       (p.conditions?dialog('对公账户申请条件',P('请核对主体信息和对公银行账户，确认资料一致。演示中仅展示示例资料。')+ok('openCorp','我已了解，开始签约')+F('conditions','取消','j-secret'),true):''),
       {cls:'fin-ui',bottom:foot(F('conditions','查看申请条件','j-secret')+ok('savePayee','使用此账户'))})
     if(p.submitted)return view('对公签约',`<div class="fin-result"><i class="fund-icon clock"></i><h2>签约资料已提交</h2><mark>等待审核</mark></div>`+P('示例资料未上传至任何服务。'),{cls:'fin-ui',bottom:foot(ok('corpList','返回对公账户'))})
     return view(corp?'对公签约':'银行卡资料',(corp?B('提交资料　　　　→　　　　平台审核'):'')+
       B(L(corp?'企业 / 机构信息':'本人银行卡')+data.map(([title,value])=>`<div class="fin-line"><small>${title}</small>${value}</div>`).join(''))+P('仅展示模拟资料，无需填写真实信息。'),
       {cls:'fin-ui',bottom:foot(corp?ok('corpSubmit','提交审核'):ok('savePayee','保存并使用'))})
   }
   if(k==='withdrawLog'){
     const list=S.withdrawals.filter(x=>(!t||x.type===t-1)&&(!p.status||x.status===p.status-1))
     return view('提现记录',`<div class="fin-switch">${tabs(['全部','审核中','已到账','失败或退回'],p.status||0,'cash-filter')}</div>`+
       (m||!list.length?empty('暂无记录','withdraw','前往提现'):list.map(x=>F('cashDetail:'+x.id,`<span>${num(x.amount)} 积分<small>${x.type?'对公 · 0326':'个人 · 6218'}　${x.at||'示例记录'}</small></span><mark class="st${x.status}">${cashStatus(x,x.status)}</mark>`+I('more'),'fin-option')).join('')),{cls:'fin-ui',top:tabs(['全部账户','个人','对公'],t)})
   }
   if(k==='cashDetail'){
     const x=application(p)||{type:0,amount:1000}
     return view('提现结果',`<div class="fin-result"><i class="fund-icon ${m?'state'+m:'clock'}">${['','✓','!'][m]}</i><h2>${['提现申请已提交','提现成功','提现已退回'][m]}</h2><mark class="st${m}">${cashStatus(x,m)}</mark><small>提现积分</small><strong>${num(x.amount)}</strong></div>`+
       B(record('收款类型','',x.type?'对公账户':'个人银行卡')+record('到账账户','示例银行',x.type?'•••• 0326':'•••• 6218')+record('申请时间','',x.at||'示例记录')+
       (m===2?P('退回原因：收款信息不匹配，请核对后重新申请。'):'')),
       {cls:'fin-ui',bottom:foot((m===2?ok('retryCash','重新申请'):'')+A('nav','查看提现记录','withdrawLog',m===2?'j-secret':'j-btn')+G('wallet','返回钱包'))})
   }
 }
 function handle(p,arg){
   const [op,v]=arg.split(':'),n=Number(v)
   switch(op){
     case 'offline':return api.switchRoom('liveEnded',String(S.host))
     case 'state':if(p.key==='guildDesk')Object.assign(p,{tab:0,edit:null,q:''});return change(p,n)
     case 'ratio':case 'unbind':
       if(mode(p)!==0||!(S.guild.members.includes(n)||n===-1&&op==='ratio'))return
       p.edit=n;break
     case 'gcCancel':p.edit=null;break
     case 'gcConfirm':{
       const i=p.edit,g=S.guild
       if(mode(p)!==0||i==null)return
       if(p.tab===5){
         const raw=field('gc-ratio')
         if(!raw||!Number.isFinite(+raw)||+raw<0||+raw>100)return toast('请输入 0 至 100 之间的比例')
         ;(g.ratios??={})[i]=Number(raw)
         toast('已更新推荐礼物分成比例（演示）')
       }else if(p.tab===2&&g.members.includes(i)){
         // 解绑只预览操作反馈，不变更演示名册和任何周期的收礼明细。
         toast('已演示解绑，主播仍保留在公会')
       }
       p.edit=null;break
     }
     case 'gcDates':{
       const from=field('gc-from'),to=field('gc-to')
       if(!from||!to||from>to)return toast('请检查起止日期')
       Object.assign(p,{from,to,expand:null});break
     }
     case 'recommend':p.expand=p.expand===v?null:v;break
     case 'free':(p.tab?S.blocks:S.muted).delete(n);break
     case 'mute':case 'block':{
       const list=op==='mute'?S.muted:S.blocks
       list.has(n)?list.delete(n):list.add(n);p.menu=false;break
     }
     case 'adminPanel':p.addAdmin=!p.addAdmin;break
     case 'adminHelp':p.help=!p.help;break
     case 'wordInput':p.addWord=!p.addWord;break
     case 'addAdmin':if(!S.blocks.has(n))S.admins.add(n);p.addAdmin=false;break
     case 'removeAdmin':S.admins.delete(n);break
     case 'addWord':{
       const word=field('word')
       if(!word||S.words.includes(word))return toast('请输入未添加的屏蔽词')
       S.words.push(word);p.addWord=false;break
     }
     case 'removeWord':S.words.splice(n,1);break
     case 'tagMode':p.deleting=!p.deleting;break
     case 'newTag':p.adding=true;return refresh(false)
     case 'addTag':{
       const tag=field('tag-input')
       if(!tag)return
       if([...commonTags,...p.customTags].includes(tag))return toast('此标签已存在')
       p.customTags.push(tag);p.tags.push(tag);p.adding=false;break
     }
     case 'removeTag':{
       const [removed]=p.customTags.splice(n,1)
       p.tags=p.tags.filter(x=>x!==removed)
       if(!p.customTags.length)p.deleting=false
       break
     }
     case 'tag':case 'customTag':{
       const tag=(op==='tag'?commonTags:p.customTags)[n]
       p.tags=p.tags.includes(tag)?p.tags.filter(x=>x!==tag):[...p.tags,tag];break
     }
     case 'saveTags':{
       const target=api.prev?.key==='edit'?api.prev:S
       target.tags=[...p.tags];target.customTags=[...p.customTags]
       return back({completed:true})
     }
     case 'reason':p.reason=n;break
     case 'describe':if(p.reason==null)return;p.describe=true;return refresh(false)
     case 'report':if(p.reason==null)return toast('请选择原因');p.describe=false;back({completed:true});return toast('举报已提交（演示）')
     case 'query':p.q=field(v);p.confirm=false;break
     case 'file':p.files=(p.files||0)^(1<<n);p.mode=p.files===7?2:[3,5,6].includes(p.files)?1:0;break
     case 'proofAgree':p.agreed=!(p.agreed??!!(p.filled||p.files));break
     case 'fill':p.filled=true;if(p.key==='machine')p.mode=1;break
     case 'verifySubmit':
       if(S.reviewMode===0||S.verified)return api.finishFlow('review',['verify'])
       if(p.key==='manual'?p.files!==7:!p.filled)return toast('请先补全演示资料')
       S.method=p.key;S.reviewMode=p.key==='manual'?0:2;S.verified=S.reviewMode===2
       return api.finishFlow('review',['verify','manual','machine'])
     case 'reviewNext':
       if(S.reviewMode===1){S.reviewMode=null;return replace(S.method||'manual')}
       return api.finishFlow(S.verified?S.next||'anchor':'me',['verify','manual','machine'])
     case 'period':return go('summary','',{tab:p.tab})
     case 'leader':p.leader=!p.leader;p.rankTab=0;p.y=0;return refresh(false)
     case 'day':return go('summary',n)
     case 'selectGuild':p.confirm=v;break
     case 'materials':p.name=field('guildName');p.filled=true;break
     case 'submitGuild':{
       if(!p.preview&&(S.guildMode===1||S.guildMode>=3))return toast('已申请或已加入公会')
       const create=p.key==='newGuild'
       const name=create?field('guildName'):p.confirm
       if(!name||create&&!p.filled)return toast('请补全申请资料')
       const id=create?String(2000+guilds.size):catalog.find(([s])=>s===name)?.[1]
       if(!id)return toast('请选择公会')
       if(p.preview){
         p.confirm=null;refresh(false)
         return toast('已演示提交审核，当前公会不变')
       }
       selectGuild(name,id)
       S.guildMode=1
       return api.finishFlow('union',['applyGuild','newGuild'])
     }
     case 'sendInvite':
       if(S.guild.sent.has(n)||S.guild.members.includes(n)||S.guild.pending.includes(n))return
       S.guild.sent.add(n);toast('已发送邀请（演示）');break
     case 'reject':case 'accept':
       if(mode(p)!==0||!S.guild.pending.includes(n))return
       S.guild.pending=S.guild.pending.filter(i=>i!==n)
       ;(S.guild.reviewed??=[]).unshift([n,op==='accept'?'已同意':'已拒绝'])
       if(op==='accept'&&!S.guild.members.includes(n))S.guild.members.push(n)
       toast(op==='accept'?'已加入成员列表':'已拒绝申请')
       break
     case 'desk':return go('guildDesk',S.guildMode===4?'admin':'member')
     case 'board':return go('guildBoard',mode(p)?'member':'admin')
     case 'boardSave':
       if(!canPublish(p))return
       if(!field('board'))return toast('请填写公告')
       S.guild.board=field('board');back({completed:true});return toast('已发布（演示）')
     case 'quit':
       if(mode(p))return
       api.finishFlow('union',['guildDesk','guildBoard'])
       return toast('已演示退出公会，当前公会归属不变')
     case 'owned':return go('wear',v)
     case 'number':p.preview=n;break
     case 'rules':p.rules=!p.rules;break
     case 'closeNo':p.preview=null;break
     case 'claimNo':p.confirm=true;break
     case 'confirmNo':{
       const id='2'+p.preview
       if(!p.confirm||![2,4].includes(mode(p))||S.inv.includes(id))return
       S.inv.push(id);p.confirm=false;toast('领取成功');break
     }
     case 'ivShare':p.share=!p.share;p.mode=p.share?2:0;break
     case 'ivRules':p.rules=!p.rules;break
     case 'mockShare':p.share=false;p.mode=0;toast(n?'已模拟分享到朋友圈':'已模拟分享给微信好友');break
     case 'savePoster':return toast('模拟保存成功，未写入相册')
     case 'poster':return go('invitePoster')
     case 'copy':return navigator.clipboard?.writeText('YJ8261').then(()=>toast('邀请码已复制'),()=>toast('请手动复制 YJ8261'))??toast('邀请码 YJ8261')
     case 'share':return toast('仅预览分享，不会实际发送')
     case 'retryBind':p.invalid=false;p.code='';break
     case 'checkCode':p.code=field('inviteCode').toUpperCase();p.invalid=p.code!=='YJ1024';p.confirm=!p.invalid;break
     case 'bind':if(p.confirm)S.bound=true;p.confirm=false;break
     case 'cancelConfirm':p.confirm=false;break
     case 'askClaim':p.stage=1;break
     case 'retry':p.stage=0;p.mode=0;break
     case 'claim':
       if(S.claim)return toast('已领取')
       if(p.mode){p.stage=2;break}
       S.claim=p.tab?'1,000 积分':'1,000 金币';S[p.tab?'point':'gold']+=1000;toast('领取成功');break
     case 'order':p.order=!p.order;break
    case 'cashDetail':return go('cashDetail',v)
    case 'retryCash':return go('withdraw','',{tab:application(p)?.type||0})
    case 'chooseCash':p.choose=true;p.entry=false;break
    case 'nextCash':
      if(!(p.tab?S.company:S.personal))return go('payee',p.tab?'company':'personal')
      p.entry=true;break
    case 'conditions':p.conditions=!p.conditions;break
    case 'openCorp':p.form=true;p.conditions=false;break
    case 'corpSubmit':p.submitted=true;break
    case 'corpList':p.form=p.submitted=false;break
    case 'allCash':p.value=S.point;break
    case 'cashTab':if(p.tab!==n){p.tab=n;p.value='';p.signed=false;p.confirm=false;p.showTerms=false}break
    case 'account':p.confirm=false;return go('payee',p.tab?'company':'personal')
    case 'savePayee':if(api.prev?.key==='withdraw'){
        const type=Number(p.arg==='company')
        if(api.prev.tab!==type)Object.assign(api.prev,{tab:type,value:'',signed:false,confirm:false})
        api.prev.entry=true
      }
      S[p.arg==='company'?'company':'personal']=true;return back({completed:true})
    case 'agreement':p.showTerms=!p.showTerms;break
    case 'sign':toast('');p.signed=true;p.showTerms=false;break
    case 'requestCash':case 'sendCash':{
      if(!(p.tab?S.company:S.personal))return go('payee',p.tab?'company':'personal')
      const raw=op==='sendCash'?String(p.amount):field('withdraw-value')
      const q=/^\d+$/.test(raw)?Number(raw):NaN
      if(!Number.isSafeInteger(q)||q<1||q>S.point)return toast('请输入可用范围内的整数积分')
      if(p.tab&&!p.signed)return toast('请先阅读对公提现协议')
      if(op==='requestCash'){p.confirm=true;p.value=q;p.amount=q;p.y=0;return refresh(false)}
      if(!p.confirm)return
      S.point-=q
      const id=S.withdrawals.length+1
      S.withdrawals.unshift({id,amount:q,type:p.tab,status:0,at:new Date().toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})})
      return replace('cashDetail',id)
    }
    default:throw Error('Unknown flow '+arg)
   }
   refresh()
 }
 // 快照保留公会对象与当前身份之间的引用，演示状态不串到自由浏览。
 const capture=()=>structuredClone({data:S,list:guilds})
 function restore(frame,seed={}){
   const {data,list}=structuredClone(frame)
   guilds.clear()
   list.forEach((value,key)=>guilds.set(key,value))
   for(const key of Object.keys(S))delete S[key]
   Object.assign(S,data,structuredClone(seed))
 }
 return {draw,states,handle,capture,restore}
}
