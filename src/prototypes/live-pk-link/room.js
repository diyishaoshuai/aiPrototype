import './room.css'

(() => {
 "use strict";
 const root=document.getElementById("live-pk-prototype"), grid=root?.querySelector("#pk-phones"), picker=root?.querySelector("#pk-device-picker");
 if(!root||!grid||!picker||root.dataset.pkMounted==="true")return;
 root.dataset.pkMounted="true";
 const identities=[
  ["小岚","#896688"],["阿澈","#4d7398"],["橙子","#9e6270"],["小满","#437f77"],["星野","#875c50"],
  ["云朵","#606999"],["阿木","#527580"],["林晚","#94618a"],["一一","#786c52"],["小橙","#a07160"]
 ];
 const guest=9, INVITE=10000, BATTLE=300000, REVIEW=60000;
 const list=()=>Array.from({length:game.n},(_,i)=>i);
 const name=i=>identities[i]?.[0]||"";
 const label=i=>i===guest?"观众端":"主播 "+String.fromCharCode(65+i);
 const initial=()=>({n:3, on:[true,true,true], room:0, group:[], since:0, invite:null, replay:null, relink:null, draft:null, pk:null, result:null, focusOwner:null, spotlight:null, roomFocus:{}, roomMuted:{}, mode:{}, permissions:{}, request:null, guest:null, guestInvite:null, msg:{}, toast:{}, mute:{}, offset:0});
 let game=initial(), view={}, selected=0, tiles=new Map(), changedPicker="", announcement="", scenario="single";
 const current=()=>Date.now()+game.offset;
 const defaultView=()=>({panel:"",query:"",mode:"fixed",target:null,text:""});
 const get=i=>view[i]||=defaultView();
 const set=(i,panel="")=>{ const v=get(i);v.panel=panel;v.query="";v.confirmed="";if(panel==="chat")v.text=""; };
 const online=i=>Number.isInteger(i)&&i>=0&&i<game.n&&game.on[i];
 const linked=i=>game.group.includes(i);
 const duoRoom=i=>linked(i)&&game.group.length===2;
 const guestEnabled=i=>duoRoom(i)||!linked(i)&&!!game.mode[i];
 const permissions=i=>game.permissions[i]||{approval:true,fans:false,inviteOnly:false};
 const atRoom=i=>i===guest?game.room:i;
 const isDuoPeer=(i,j)=>i!==guest&&i!==j&&game.group.length===2&&linked(i)&&linked(j)&&online(j);
 const inLinkStage=()=>!game.pk&&!game.result?.expires;
 const focusGroup=()=>game.group.length>=2&&game.group.length<=3;
 const isLinkSelf=(i,j)=>i!==guest&&i===j&&focusGroup()&&linked(i)&&online(j);
 const isControlPeer=(i,j)=>isDuoPeer(i,j)||(i!==guest&&i!==j&&focusGroup()&&inLinkStage()&&linked(i)&&linked(j)&&online(j));
 const usesRoomMute=()=>game.group.length===3&&inLinkStage();
 const roomPeers=i=>linked(i)?game.group.filter(j=>i!==j&&online(j)):[];
 const roomMuted=(i,j)=>usesRoomMute()&&linked(i)&&linked(j)&&(game.roomMuted?.[i]?.includes(j)??false);
 const allPeersMuted=i=>usesRoomMute()&&roomPeers(i).length>0&&roomPeers(i).every(j=>roomMuted(i,j));
 const setRoomMuted=(i,peers)=>{const rooms=game.roomMuted||={};if(peers.length)rooms[i]=peers;else delete rooms[i];};
 const heardMuted=(i,j)=>usesRoomMute()?roomMuted(i,j):get(i).mutedPeer===j;
 const hasDuoBattle=()=>game.pk?.kind==="duo"||game.result?.kind==="duo"&&game.result.expires>0;
 const allFocusOwner=i=>linked(i)&&focusGroup()&&(game.focusOwner??game.group[0])===i;
 const spotlightFor=r=>linked(r)&&focusGroup()&&inLinkStage()?(game.spotlight??game.roomFocus?.[r]??null):null;
 const resetSpotlight=()=>{game.spotlight=null;game.roomFocus={};};
 const escape=(s="")=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const btn=(text,act,n="",cls="",attrs="")=>`<button type="button" class="cursor-interaction ${cls}" data-op="${act}" data-n="${n}" ${attrs}>${text}</button>`;
 const glyph=(symbol,style="")=>`<span aria-hidden="true" class="tool-mark ${style}">${symbol}</span>`;
 const tool=(text,op,symbol,style="")=>btn(glyph(symbol,style)+`<span>${text}</span>`,op,"","stage-action tool",`aria-label="${text}"`);
 const inertBtn=(text,cls="")=>`<button type="button" class="${cls}" disabled aria-label="${text}（仅展示入口）">${text}</button>`;
 const icon=(lucide,backup)=>`<i data-icon="${lucide}" aria-hidden="true" style="font-style:normal">${backup}</i>`;
 const hbtn=(text,op,pressed)=>`<button type="button" class="btn btn-ghost" data-device-select="${op}" aria-pressed="${pressed}">${text}</button>`;
 const avatar=i=>`<span class="avatar" aria-hidden="true" style="--duo-bg:${identities[i][1]}">${name(i).slice(0,1)}</span>`;
 const row=(title,sub,button,i)=>`<div class="mobile-row"${i==null?"":` data-match="${name(i)} 92010${i}"`}>${i==null?"":avatar(i)}<div><strong>${title}</strong>${sub?`<small>${sub}</small>`:""}</div>${button||""}</div>`;
 const actions=(...items)=>`<div class="tools">${items.join("")}</div>`;
 const clock=(kind,at,sec=false)=>`<span data-clock="${kind}" data-time="${at}" data-format="${sec==="raw"?"raw":sec?"s":"mm"}" class="tabular-nums">--</span>`;
 const visibleNotice=(text,i)=>{announcement=text;if(i!=null)game.toast[i]=text;};
 const flash=(i,text)=>{if(i!=null)get(i).flash={text,at:current()+2400};announcement=text;};
 const scenes={
  single:"单播起点：主播 A 点「PK」发出邀请，主播 B 在自己手机上接受或拒绝。",
  duo:"双人 PK：点对手画面看资料卡，点小喇叭确认静音；也可邀请主播 C 或快进到赛后。",
  trio:"三人连线：在任一主播端打开「PK」，可开始多人／组队 PK，或从退出菜单选择主播重新连线。",
  guest:"观众上麦：观众端点「连线」申请，主播 A 从「连线 → 申请消息」接受；上麦后可演示视频预览和请下麦。"
 };
 function startScenario(key){
  if(!Object.hasOwn(scenes,key))return;
  game=initial();view={};selected=key==="guest"?guest:0;scenario=key;
  announcement=scenes[key];
  if(key==="duo"||key==="trio"){
   game.group=key==="duo"?[0,1]:[0,1,2];
   game.since=current();game.focusOwner=0;
   if(key==="duo")begin("duo");
  }else if(key==="guest")game.mode[0]="fixed";
 }
 const reverseInvite=(i,j)=>game.invite?.readyAt&&game.invite.from===j&&game.invite.to===i&&!game.invite.linkOnly&&!game.invite.multi;
 const inviteButton=(i,j)=>{
  const x=game.invite;
  if(x?.from===i&&x.to===j){
   if(x.readyAt)return '<button type="button" class="accent" disabled aria-label="发送邀请中"><span class="invite-loading" aria-hidden="true"></span></button>';
   return btn("取消邀请","cancel-invite",j,"accent cancel-invite",`aria-label="取消邀请 ${name(j)}"`);
  }
  return null;
 };
 const teamSide=(match,i)=>match.teams?.[i]??(match.order.indexOf(i)%2);
 const teamPoints=(match,side)=>match.order.reduce((a,i)=>a+(teamSide(match,i)===side?match.score[i]:0),0);
 const clearDraft=()=>{
  if(!game.draft)return;
  game.draft=null;
  game.group.forEach(i=>{if(get(i).panel==="team-setup")set(i);});
 };
 const begin=(kind,teams)=>{
  resetSpotlight();
  game.roomMuted={};
  game.pk={kind,at:current()+BATTLE,order:[...game.group],score:Object.fromEntries(game.group.map(i=>[i,0])),teams};
  clearDraft();game.result=null;game.replay=null;game.group.forEach(i=>{set(i);delete game.toast[i]});
  visibleNotice(kind==="duo"?"双人 PK 已开始":kind==="team"?"组队 PK 已开始":"多人 PK 已开始");
 };
 function endNatural(){
  const match=game.pk;
  if(!match)return;
  const scores=match.order.map(i=>match.score[i]);
  let winners=match.order.filter((_,i)=>scores[i]===Math.max(...scores));
  let text=match.kind==="solo"&&scores.every(n=>n===0)?"":winners.length>1?"平局":name(winners[0])+"获胜";
  if(match.kind==="team"){
   const r=teamPoints(match,0), b=teamPoints(match,1);
   text=r===b?"平局":"队伍 "+(r>b?"1":"2")+" 获胜";
  }
  game.result={...match,text,expires:match.at+REVIEW};game.pk=null;
  visibleNotice(text?"PK 结束："+text:"PK 结束");
 }
 function cancelInvite(reason){
  const x=game.invite;if(!x)return;
  game.invite=null;
  if(get(x.from).panel==="sent")set(x.from,"pk");
  if(get(x.to).panel==="incoming")set(x.to);
  if(reason==="timeout"||reason==="reject")flash(x.from,name(x.to)+"拒绝了你的邀请");
  if(reason==="cancel")flash(x.to,"邀请已被取消");
 }
 function clearReplay(){
  const x=game.replay;game.replay=null;
  if(x&&get(x.to).panel==="replay-in")set(x.to);
 }
 function clearRelink(){
  const x=game.relink;game.relink=null;
  if(x&&get(x.to).panel==="relink-in")set(x.to);
 }
 function clearGuestInvite(){
  game.guestInvite=null;
  if(get(guest).panel==="guest-in")set(guest);
 }
 function joinGuest(room){
  if(!online(room)||game.room!==room||game.guest)return;
  clearGuestInvite();game.request=null;
  game.guest={room,media:"voice",muted:false,since:current()};
  set(room);set(guest);delete game.toast[room];visibleNotice("观众已上麦");
 }
 function dropGuest(){
  const g=game.guest;if(!g)return;
  get(guest).duration=Math.max(0,Math.floor((current()-g.since)/1000));
  game.guest=null;set(guest,"left-guest");visibleNotice("观众已下麦",g.room);
 }
 function removeLink(i){
  const invite=game.invite;
  if(invite&&(invite.from===i||invite.to===i||linked(i)&&invite.multi))cancelInvite();
  if(game.replay&&(game.replay.from===i||game.replay.to===i))clearReplay();
  if(!linked(i))return;
  clearRelink();
  resetSpotlight();
  game.roomMuted={};
  clearDraft();
  const old=[...game.group], p=game.pk;
  game.group=old.filter(x=>x!==i);if(game.group.length<2)game.group=[];
  game.pk=null;game.result=null;if(p)game.since=current();game.focusOwner=game.group[0]??null;
  old.forEach(x=>{delete get(x).mutedPeer;set(x);});
  if(game.guest&&!guestEnabled(game.guest.room))dropGuest();
  if(p&&old.length===2){
   visibleNotice("由于我方主动结束PK，本场PK被判定为失败",i);
   visibleNotice("由于对方主动结束PK，本场PK被判定为胜利",old.find(x=>x!==i));
  }else if(p?.kind==="team")old.forEach(x=>{
   const same=teamSide(p,x)===teamSide(p,i);
   visibleNotice(same?"由于我方主动结束PK，本场PK被判定为失败":"由于对方主动结束PK，我方本场PK被判定为胜利",x);
  });
  else if(p)old.forEach(x=>visibleNotice("由于我方主动结束PK，本场PK被判定为失败",x));
 }
 function leaveRoom(){
  clearGuestInvite();
  if(game.request===game.room)game.request=null;
  if(game.guest?.room===game.room)game.guest=null;
  game.room=null;set(guest);delete get(guest).previous;delete get(guest).profile;delete game.toast[guest];
 }
 function closeLive(i){
  removeLink(i);if(game.room===i)leaveRoom();
  delete game.mode[i]; game.on[i]=false;set(i);
 }
 function tick(){
  const now=current();let changed=false;
  if(game.invite?.readyAt&&game.invite.readyAt<=now){delete game.invite.readyAt;set(game.invite.to,"incoming");changed=true}
  if(game.invite&&game.invite.at<=now){cancelInvite("timeout");changed=true}
  if(game.relink?.at<=now){clearRelink();changed=true}
  if(game.guestInvite?.at<=now){clearGuestInvite();changed=true}
  if(game.pk&&game.pk.at<=now){endNatural();changed=true}
  if(game.result?.expires&&game.result.expires<=now){
   game.since=game.result.expires;game.result.expires=0;
   // The pending request was verified through the result stage, not beyond it.
   clearReplay();changed=true
  }
  for(const v of Object.values(view))if(v.flash?.at<=now){delete v.flash;changed=true}
  return changed;
 }
 function status(i){
  if(i===guest)return game.room===null?"未进房":game.guest?"连线中":game.request!==null?"等候上麦":name(game.room)+"的直播间";
  return !online(i)?"未开播":game.replay?.to===i?"再来一局 · 待接受":game.invite?.to===i?"待接受":game.invite?.from===i?"等待应答":linked(i)?game.pk?"PK中":"连线中":game.request===i?"有连线申请":"直播中";
 }
 function feed(i,score,options={}){
  const mic=i===guest?game.guest?.muted:game.mute[i];
  const caption=options.profile?btn(name(i),"show-profile",i,"opponent-profile",`aria-label="查看${name(i)}的资料"`):`<b>${name(i)}${options.voice?" · 语音":""}${mic?" · 静音":""}</b>`;
  const localMute=options.peer&&heardMuted(options.listener,i);
  const peerActions=options.manageGuest?btn("","guest-seat","","peer-tap",'aria-label="操作观众麦位"'):options.peer?
   btn("","peer-card",i,"peer-tap",`aria-label="${options.linkOnly?"操作":"查看"}${name(i)}${options.linkOnly?"":"的资料卡"}"`)+
   (localMute||!options.linkOnly?btn(icon(localMute?"volume-x":"volume-2",localMute?"◖×":"◖))"),"peer-sound",i,"peer-sound"+(options.linkOnly?" link-sound":""),
    `aria-label="${localMute?"恢复":"关闭"}${name(i)}的声音" aria-pressed="${localMute}"`):""):
   options.own?btn("","peer-card",i,"peer-tap",'aria-label="操作自己的画面"'):"";
  const linkPoints=options.linkOnly?'<span class="link-points" aria-hidden="true">▣ 0</span>':"";
  return `<div class="feed${options.float?" float":""}${options.voice?" voice":""}${options.solo?" solo":""}" data-feed="${i}"${options.roomAudioOff?' data-audio="muted"':""} style="--duo-bg:${identities[i][1]}" aria-label="${name(i)}${score!=null?" · "+score+" 分":""}${options.roomAudioOff?" · 本房此路静音":""}">${avatar(i)}${peerActions}${linkPoints}<div class="feed-caption">${score!=null?`<b class="${options.teamClass||""}">▣ ${score}</b>`:"<span></span>"}${caption}</div></div>`;
 }
 function stage(i,inSheet){
  const r=atRoom(i), spectator=i===guest, inert=inSheet?" inert":"";
  if(!online(r))return `<div class="home"${inert}><strong>${spectator?"直播间列表":name(i)}</strong><p>${spectator?"尚未进入直播间":"当前未开播"}</p>${spectator?btn("进直播间","rooms","","accent"):btn("开始视频直播","start","","accent")}</div>`;
  const group=linked(r)?[r,...game.group.filter(x=>x!==r)]:[r];
  const focus=spotlightFor(r);
  const liveGuest=game.guest&&(game.guest.room===r||group.includes(game.guest.room))?game.guest:null, mode=game.mode[r];
  const guestPicture=liveGuest?feed(guest,null,{voice:liveGuest.media==="voice",manageGuest:!inSheet&&i===liveGuest.room}):"";
  const result=linked(r)?game.result:null,p=linked(r)?game.pk:null, running=p||(result?.expires?result:null);
  const side=running?.kind==="team"?teamSide(running,r):null;
  const timing=p?`<b class="pk-mark">PK</b> ${clock("down",p.at)}`:result?.expires?"PK结束 ("+clock("down",result.expires,true)+")":"连线中 "+clock("up",game.since);
  const points=running?.kind==="duo"?[running.score[r],running.score[group[1]]]:side!==null?[teamPoints(running,side),teamPoints(running,1-side)]:null;
  const resultLine=result?.expires&&result.text?`<span class="result-line${points?"":" full"}">${escape(result.text)}</span>`:"";
  const scores=group.length===1||focus!==null?"":`<div class="scorebar" aria-label="PK 状态"><div class="clockline">${timing}</div>${points?`<div class="points"><span class="red">${points[0]}</span><span class="blue">${points[1]}</span>${resultLine}</div>`:resultLine}</div>`;
  const layout=focus!==null?"spotlight-feeds":group.length>1?({2:"two",3:"three",4:"many four"}[group.length]||"many"):mode==="fixed"?"fixed":"";
  const vacant=(first)=>`<div class="feed empty">${spectator&&!inSheet&&first&&!liveGuest&&!linked(r)?btn("＋ 加入连线","apply","","stage-action"):('<span class="seat-label">＋<br>'+ (spectator?"加入连线":"邀请连线")+'</span>')}</div>`;
  const makeFeed=x=>feed(x,running?.kind!=="duo"?running?.score[x]:null,{solo:group.length===1,profile:spectator&&!inSheet&&x!==r,peer:isControlPeer(i,x),own:isLinkSelf(i,x)&&!running,listener:i,roomAudioOff:spectator&&roomMuted(r,x),linkOnly:group.length>1&&!running,teamClass:side===null?"":teamSide(running,x)===side?"own-team":"other-team"});
  const gridTail=group.length>=5&&group.length%3!==0?group.length%3:0;
  const shortRowStart=group.length-gridTail;
  const multiGrid=group.map((x,idx)=>gridTail&&idx>=shortRowStart?
   `<div class="grid-tail-cell ${gridTail===1?"one":"two"} ${idx===shortRowStart?"first":""}">${makeFeed(x)}</div>`:makeFeed(x)).join("");
  const pictures=(focus!==null?makeFeed(focus)+
   `<div class="spotlight-rail" aria-label="连线小窗"><span class="spotlight-focus-name">${focus===r?"本房":name(focus)}</span>${group.filter(x=>x!==focus).map(makeFeed).join("")}</div>`:
   multiGrid)+
   (group.length>1?(guestPicture?`<div class="during-pk-guest">${guestPicture}</div>`:""):
    mode?`<div class="guest-slots${mode==="float"?" float":""}">${guestPicture||vacant(true)}${vacant(false)}${vacant(false)}</div>`:"");
  const message=game.msg[r]||"欢迎进入直播间";
  const notice=game.toast[spectator?guest:r];
  const head=spectator?(online(get(i).previous)?btn("返回上个直播间","return-room","","stage-action"):btn("换房","rooms","","stage-action"))+btn("×","leave","","stage-action",'aria-label="退出直播间"'):btn("⏻","stop-menu","","stage-action",'aria-label="关闭直播间"');
  const viewerLink=liveGuest&&liveGuest.room===r?tool("连线中","guest-tools","↔"):game.request===r?tool("等待连线","waiting","↔"):guestEnabled(r)?tool(duoRoom(r)?"观众连线":"连线","apply","↔"):"";
  const foot=spectator?btn("说点什么…","chat","","stage-action chat-tool")+viewerLink+tool("礼物","gifts","▣","gift-mark")+tool("更多","more","···"):
    tool("PK","pk","PK","pk-mark")+tool(game.request===r?"连线 · 1":"连线","link","↔")+ '<span class="toolbar-gap"></span><span class="tool faint-tool" aria-hidden="true"><span class="tool-mark">◇</span>互动</span><span class="tool faint-tool" aria-hidden="true"><span class="tool-mark">✧</span>装扮</span>'+tool("更多","host-more","···");
  const resultBadge=result&&!result.expires&&!inSheet?btn("上场结果","last","","result-badge stage-action"):"";
  const activeLayout=linked(r)&&focus===null?group.length===2?" duo-live":" multi-live":"";
  return `<div class="camera-area"><div class="feeds ${layout}${activeLayout}${mode?" viewer-mode":""}" aria-label="直播画面">${pictures}${resultBadge}</div></div>
   <div class="identity"${inert}><div class="identity-copy">${avatar(r)}<div><strong>${name(r)}</strong><small>${spectator?"直播间":"直播中"}</small></div></div><div class="room-head-actions"><span class="audience-count" aria-label="观众 1 人">1</span>${head}</div></div>
   <div class="hud-row" aria-hidden="true"><span>小时榜</span><span>${spectator?"更多直播":"直播状态"} ›</span></div>${spectator?"":'<div class="hud-task" aria-hidden="true">进阶展馆<br><b>0</b>/20</div>'}${scores}
   <div class="public-chat" aria-label="公屏"><span class="base-message">平台提倡绿色健康直播。请文明互动，理性消费，谨防网络诈骗。</span><span>${escape(message)}</span>${notice?`<span class="flash">${escape(notice)}</span>`:""}</div><div class="bottom"${inert}>${foot}</div>`;
 }
 function mainTabs(active){
  const tab=(text,op,selected)=>btn(text,op,"","tab-choice",`aria-pressed="${selected}"`);
  const noop=(name,g,b)=>`<button type="button" class="actual-icon" aria-label="${name}" disabled>${icon(g,b)}</button>`;
  return `<div class="actual-tabs"><div>${tab("主播连线","anchor-link",active==="anchor")}${tab("发起PK","pk",active==="pk")}</div><div>
   ${active==="pk"?noop("邀请消息","user-round-search","♙")+btn(icon("search","⌕"),"pk-search","","actual-icon",'aria-label="搜索主播"')+noop("PK记录","list-filter","☰"):""}${noop("设置","settings","⚙")}</div></div>`;
 }
 function searchContent(i){
  const v=get(i),q=v.query.trim();
  const input=`<div class="actual-search"><input type="search" aria-label="搜索主播" placeholder="⌕ 搜索" data-search value="${escape(v.query)}">${btn("取消","pk","","dock-button")}</div>`;
  if(!q)return input;
  if(v.confirmed===q){
   const hits=list().filter(j=>j!==i&&(name(j).includes(q)||("92010"+j).includes(q)));
   return input+(hits.map(j=>row(name(j),"抖音号 92010"+j,inviteButton(i,j)||(online(j)&&!linked(j)&&!game.invite&&!game.group.length?btn("邀请PK","send-duo",j,"accent",`aria-label="邀请PK ${name(j)}"`):"<small>暂不可邀请</small>"),j)).join("")||"<p>没有找到相关主播</p>");
  }
  const hints=list().filter(j=>j!==i&&(name(j).includes(q)||("92010"+j).includes(q))&&name(j)!==q&&"92010"+j!==q);
  return input+`<div class="query-rows">${btn(escape(q)+"<span>↖</span>","pk-submit")}${hints.map(j=>btn(escape(/^\d/.test(q)?"92010"+j:name(j))+"<span>↖</span>","pk-suggestion",j)).join("")}</div>`;
 }
 function layoutPicker(v){
  const option=(text,key)=>btn(`<span class="layout-icon ${key}" aria-hidden="true"></span>${text}`,"set-mode",key,"",`aria-pressed="${v.mode===key}"`);
  return `<div class="mode-select"><div class="horizontal-cards"><div class="mode-card"><strong>观众连线</strong><small>嘉宾小画面，最多支持6人连线</small></div><div class="mode-card dormant"><strong>聊天室</strong><small>宫格聊天室，支持更多大画面布局</small></div></div></div>`+
   btn('布局 ｜ 预览 ›',"layout-preview","","mode-preview-link")+
   `<div class="tools layout-options">${option("浮动小窗","float")}${option("固定小窗","fixed")}</div>`+btn("立即开启","enable","","accent wide-action mode-confirm");
 }
 function candidates(i,multi,search=false){
  const targets=list().filter(j=>j!==i&&(!multi||!linked(j)));
  const matched=targets.filter(j=>online(j));
  const rows=targets.map(j=>{
   const reason=!online(j)?"未开播":linked(j)?"连线中":game.invite&&(multi||!reverseInvite(i,j))?"有邀请待处理":!multi&&game.group.length?"演示连线已占用":"";
   const action=multi?"邀请":"邀请PK";
   return row(name(j),search?"抖音号 92010"+j:"♙ 1",inviteButton(i,j)||(reason?`<small>${reason}</small>`:btn(action,multi?"send-multi":"send-duo",j,"accent",`aria-label="${action} ${name(j)}"`)),j);
  }).join("");
  const input=`<div class="searchbar"><input type="search" aria-label="搜索主播" placeholder="请输入主播昵称或抖音号" data-search value="${escape(get(i).query)}">${search&&!multi?btn("取消","pk","","dock-button"):""}</div>`;
  if(search)return input+rows+'<p data-no-match hidden>没有可显示的主播</p>';
  if(multi){
   return input+row("随机匹配2位主播","预计等待 13 秒，匹配成功后开启多人PK",game.group.length>2?"<small>超3人不可用</small>":inertBtn("立即匹配","accent"))+
    (game.pk?"<p>新主播加入会结束当前PK</p>":"")+'<span class="section-label">互关主播</span>'+rows+'<p data-no-match hidden>没有可显示的主播</p>';
  }
  return '<div class="event-banner" aria-hidden="true">PK 减分礼物上新<small>关键决胜时刻，出手正当其时</small></div>'+
   `<div class="random"><span class="random-avatars">${avatar(i)}<b class="pk-mark">PK</b>${avatar((i+1)%game.n)}</span><strong>随机PK</strong><p class="tool-context">为你寻找PK值相近对手　预计9s</p>${inertBtn("发起随机PK","accent wide-action")}</div>`+
   `<span class="section-label">互关主播在线 ${matched.length} 人</span>`+rows+'<span class="section-label">为你推荐</span>'+
   "<p>仅显示本次演示中可连线的主播。</p>";
 }
 function content(i,override){
  const v=get(i), k=override??v.panel, r=atRoom(i), x=game.invite;
  if(k==="rooms")return ["直播间列表",list().filter(online).map(j=>row(name(j)+"的直播间","直播中",btn("进直播间","room",j,"accent",`aria-label="进入${name(j)}的直播间"`),j)).join("")||"<p>暂无开播主播</p>"];
  if(k==="profile"&&online(v.profile)&&linked(r)&&linked(v.profile))return ["主播资料",
   `<div class="invite-profile">${avatar(v.profile)}<strong>${name(v.profile)}</strong></div>`+btn("去TA的直播间","visit-profile",v.profile,"accent wide-action")];
  if(k==="peer-room-menu"&&isLinkSelf(i,v.profile)&&inLinkStage()){
   const global=allFocusOwner(i)?btn(game.spotlight===i?"取消全员放大":"对全员放大","peer-enlarge",i):"";
   const local=game.spotlight===i?"":btn(game.roomFocus?.[i]===i?"取消本房放大":"对本房放大","peer-room-enlarge",i);
   return ["本房画面",`<div class="exit-stack">${local}${global}${btn("取消","close","","cancel-row")}</div>`,"peer-room-menu"];
  }
  if(k==="peer-tools"&&isControlPeer(i,v.profile)&&inLinkStage()){
   const who=v.profile, muted=heardMuted(i,who), many=game.group.length===3, owner=allFocusOwner(i);
   const shortcut=(glyphName,title,op)=>btn(icon(glyphName,"•")+"<span>"+title+"</span>",op,who);
   const inactive=(glyphName,title)=>'<button type="button" disabled>'+icon(glyphName,"•")+'<span>'+title+'</span></button>';
   return ["对 "+name(who),'<div class="peer-tool-row" style="--peer-tools:'+(3+Number(owner)+Number(many))+'">'+
    (owner?shortcut(game.spotlight===who?"minimize-2":"maximize-2",game.spotlight===who?"取消全员放大":"对全员放大","peer-enlarge"):"")+
    (many?shortcut("users",allPeersMuted(i)?"取消全员静音":"全员静音","peer-all-mute"):"")+inactive("user-check",owner?"已关注":"取消关注")+
    shortcut(muted?"volume-x":"volume-2",muted?"取消静音":"静音","peer-quick-mute")+
    shortcut("contact","查看资料","peer-card-quick")+'</div>',"peer-tools",owner&&many?btn("移出连线","peer-remove",who,"dock-button"):""];
  }
  if(k==="peer-remove"&&usesRoomMute()&&allFocusOwner(i)&&isControlPeer(i,v.profile)){
   const title="将「"+name(v.profile)+"」移出连线";
   return [title,'<h2>'+title+'</h2><div class="sound-actions">'+btn("取消","close")+btn("确定","peer-remove-confirm",v.profile,"accent")+'</div>',"peer-remove"];
  }
  if(k==="peer-card"&&isControlPeer(i,v.profile)){
   const who=v.profile;
   return [name(who)+"的资料卡",btn("本场观看时长&lt;5分钟 ›","peer-card-size","","watch-chip",`aria-expanded="${!v.peerCollapsed}"`)+
    '<div class="peer-card-body"><div class="peer-card-top">'+
     btn(avatar(who),"peer-card-avatar",who,"peer-avatar",`aria-label="查看${name(who)}的主页"`)+
     inertBtn("⇄ 互相关注")+'<button type="button" disabled aria-label="举报">'+icon("triangle-alert","△")+'</button></div>'+
     '<h2>'+name(who)+'</h2><p>6关注　4粉丝</p><div class="peer-segment"><b>粉丝团</b><br>团成员：0</div>'+
     (v.peerCollapsed?"":'<div class="peer-segment achievement"><b>家园成就</b><br>月度 0 星　进阶展馆 0/20</div>')+'</div>',"peer-card"];
  }
  if(k==="peer-mute"&&isControlPeer(i,v.peerMuteTarget)){
   const who=v.peerMuteTarget;
   return ["是否关闭"+name(who)+"声音？",'<h2>是否关闭"'+name(who)+'"声音？</h2><div class="sound-actions">'+
    btn("取消","close")+btn("确定","peer-mute-confirm",who,"accent")+
    '</div><label class="sound-skip"><input type="checkbox" data-mute-skip '+(v.skipThisMute?"checked":"")+'>不再提醒</label>',"peer-mute"];
  }
  if(k==="peer-mute-all"&&usesRoomMute()&&linked(i)){
   const title="是否关闭所有主播的声音？";
   return [title,'<h2>'+title+'</h2><div class="sound-actions">'+btn("取消","close")+btn("确定","peer-all-confirm","","accent")+'</div>',"peer-mute-all"];
  }
  if(k==="incoming"&&x?.to===i&&!x.readyAt){
   const peers=game.group.filter(j=>j!==x.from).map(name).join("、");
   return [x.linkOnly?name(x.from)+"邀请你加入连线":x.multi?name(x.from)+"邀请你加入多人连线":"来自「互相关注」主播的PK邀请",
    `<div class="invite-profile">${avatar(x.from)}<strong>${name(x.from)}</strong><small>${x.linkOnly?"连线后可开启PK":"0观众"+(x.multi?" ｜ 你关注了TA":"")}</small>${x.multi?`<small>正在与${peers}连线</small>`:""}</div>`+
    `<div class="tools invite-actions">${btn("拒绝("+clock("down",x.at,"raw")+")","reject","","",'aria-label="拒绝"')}${btn("接受","accept","","accent")}</div>`,"incoming",
    x.multi||x.linkOnly?"":inertBtn("勿扰设置","dock-button")];
  }
  if(k==="replay-in"&&game.replay?.to===i)return ["邀请你来一局PK",
   '<h2>邀请你来一局PK</h2><div class="replay-actions">'+btn("取消","replay-cancel")+btn("接受","replay-accept")+'</div>',"replay-in"];
  if(k==="relink-in"&&game.relink?.to===i){
   const from=game.relink.from;
   return ["邀请你重新连线",`<div class="invite-profile">${avatar(from)}<strong>${name(from)}</strong><small>邀请你退出当前连线并重新连线</small></div>`+
    actions(btn("拒绝("+clock("down",game.relink.at,"raw")+")","relink-reject","","",'aria-label="拒绝重新连线"'),btn("接受","relink-accept","","accent")),"incoming"];
  }
  if(k==="guest-in"&&game.guestInvite?.room===r){
   const prompt=duoRoom(r)?"主播邀请你加入连线":"主播邀请你连线";
   return [prompt,`<div class="invite-profile">${avatar(r)}<strong>${name(r)}</strong><small>${prompt}</small></div>`+
    (duoRoom(r)?actions(btn("拒绝("+clock("down",game.guestInvite.at,"raw")+")","guest-reject","","",'aria-label="拒绝上麦"'),btn("接受","guest-accept","","accent")):btn("接受","guest-accept","","accent wide-action")),"incoming"];
  }
  if(k==="pk-search")return ["搜索主播",searchContent(i),"pk-search"];
  if(k==="anchor-link"){
   const matches=list().filter(j=>j!==i&&online(j));
   return ["主播连线",
    `<div class="actual-search"><input type="search" aria-label="搜索主播" placeholder="⌕ 请输入要搜索的主播昵称或抖音号" data-search value="${escape(v.query)}"></div>
    <div class="random"><strong>随机连线</strong><p class="tool-context">为你匹配合适的朋友　预计等待15s</p>
    ${actions(inertBtn("多人连线"),inertBtn("发起双人随机连线","accent"))}</div>
    <span class="section-label">${matches.length?"在线主播":"暂无好友开播，为你推荐"}</span>`+
    matches.map(j=>row(name(j),"♙ 1",inviteButton(i,j)||(x||game.group.length?inertBtn("邀请连线","accent"):btn("邀请连线","send-link",j,"accent",`aria-label="邀请${name(j)}连线"`)),j)).join("")+'<p data-no-match hidden>没有可显示的主播</p>',
    "anchor-link",mainTabs("anchor")];
  }
  if(k==="team-setup"&&game.draft&&linked(i)){
   const side=game.draft.teams[i];
   const line=n=>{
    const members=game.group.filter(j=>game.draft.teams[j]===n);
    return '<div class="team-side" data-team-side="'+n+'">'+members.map(j=>
     '<div class="team-member" data-team-member="'+j+'">'+avatar(j)+'<b>'+name(j)+'</b>'+
     (j===i?btn("⇄ 换队伍","team-switch","","team-swap"+(members.length===1?" single":""),'aria-label="换队伍"'):"")+'</div>').join("")+'</div>';
   };
   return ["组队PK",'<div class="team-divider" aria-label="两队主播">'+line(0)+'<b class="pk-mark" aria-hidden="true">PK</b>'+line(1)+'</div>'+
    btn("开始PK","team-start","","accent wide-action",side===undefined?"disabled":""),"team-setup",
    btn("‹","pk","","dock-button",'aria-label="返回 PK 面板"')];
  }
  if(k==="team-rules"&&linked(i)&&game.group.length>2)return ["组队PK设置",
   '<p class="team-rule-preview">选择本场PK计分维度，可组合榜位、礼物</p><b>榜位</b><div class="team-ranks">'+
   ["＋ 添加榜位","榜3","榜5","榜10","榜50","榜100"].map(t=>'<span class="'+(t==="榜5"?"current":"")+'">'+t+'</span>').join("")+'</div><b>指定礼物</b>'+
   '<div class="team-ranks"><span>＋ 添加礼物</span></div><p class="team-rule-preview">本场玩法　比拼榜5贡献值高者胜</p>',
   "team-rules",btn("‹","pk","","dock-button",'aria-label="返回 PK 面板"')];
  if(k==="pk"){
   if(!linked(i))return ["发起PK",candidates(i,false),"pk-start",mainTabs("pk")];
   const n=game.group.length;
   const peers=game.group.filter(j=>j!==i), first=name(peers[0]), running=!!(game.pk||game.invite), solo=n>2;
   const headline="与"+first+(peers.length>1?"…等"+peers.length+"人":"")+" "+(game.pk?"PK中":"连线中");
   const replay=game.replay;
   const launch=game.pk?.kind==="duo"&&!solo?
    (replay?inertBtn("再来一局","accent"):btn("再来一局","replay-send","","accent")):
    running?inertBtn("再来一局","accent"):btn("立即开始",solo?"solo":"again","","accent",solo?'aria-label="立即开始多人PK"':"");
   return [headline,
    btn("＋寻找更多主播","find","","accent wide-action",n>=9?"disabled":"")+
    row("多轮积分赛","任选玩法，按排名积分，总分高获胜",inertBtn("立即开始","accent"))+
    row(solo?"多人PK":"常规PK",solo?"各自为战 | 3–9人 | 时长5分钟":"各自为战 | 2人 | 时长5分钟",launch)+
    row(game.pk?.kind==="team"?"组队PK · 进行中":"组队PK",solo?"分成2队PK | 3–9人 | 时长5分钟":"匹配两位已组队主播",
     solo?actions(btn("✎","team-rules","","dock-button",'aria-label="组队PK设置"'),
      !running?btn("立即开始","team","","accent",'aria-label="立即开始组队PK"'):inertBtn(game.pk?.kind==="team"?"再来一局":"立即开始","accent")):
     inertBtn("匹配队伍","accent"))+
    row("互动投票","自定义投票话题 | 2–9人 | 时长5分钟",inertBtn("立即开始","accent"))+
    row("动态竞争","多种动态布局玩法 | 2–9人 | 时长5分钟",inertBtn("选择玩法","accent")),
    "pk-active",btn("⚙","pk-settings","","dock-button",'aria-label="连线设置"')+btn("⏻","exit-link","","dock-button power",'aria-label="退出连线"'),game.pk?'<span class="pill">PK挑战</span>':""];
  }
  if(k==="pk-settings"&&linked(i))return ["连线设置",
   btn('常规PK的时长 <span>5分钟 ›</span>',"pk-duration","","permission-row"),
   "pk-settings",btn("‹","pk","","dock-button",'aria-label="返回 PK 面板"')];
  if(k==="pk-duration"&&linked(i))return ["常规PK的时长",
   [2,5,10,15].map(n=>btn(n+"分钟"+(n===(v.durationChoice||5)?' <span role="presentation">✓</span>':""),"duration-sample",n,"permission-row",`aria-pressed="${n===(v.durationChoice||5)}"`)).join("")+
   btn("取消","pk-settings","","wide-action")+ "<p>本轮仅对标选项与取消；对局仍按 5 分钟演示。</p>"];
  if(k==="find"&&linked(i))return ["邀请主播",candidates(i,true),"find",btn("‹","pk","","dock-button",'aria-label="返回 PK 面板"')];
  if(k==="exit-link"&&linked(i))return ["退出连线",`<div class="exit-stack">${btn("确认退出","unlink")}${game.pk?.kind==="team"?inertBtn("邀请队友一起退出"):""}${game.group.length===3?btn("选择主播重新连线","relink-pick"):game.group.length>3?inertBtn("选择主播重新连线"):""}${btn("取消","pk","","cancel-row")}</div>`];
  if(k==="relink-pick"&&linked(i)&&game.group.length===3){
   const choices=v.relinkChoices||[];
   return ["选择重连主播",'<div class="relink-choices">'+game.group.map(j=>
    btn(avatar(j)+escape(name(j))+(i===j?"（自己）":""),"relink-toggle",j,"relink-choice",`aria-pressed="${i===j||choices.includes(j)}" ${i===j?"disabled":""}`)).join("")+
    '</div>'+btn("邀请连线","relink-send","","accent wide-action",choices.length!==1||game.relink?"disabled":""),"relink-pick",
    btn("‹","exit-link","","dock-button",'aria-label="返回退出菜单"')];
  }
  if(k==="stop-menu")return [game.pk&&linked(i)?"你正在PK中":"关闭直播间",
   `<div class="exit-stack">${game.pk&&linked(i)?btn("断开PK","unlink"):""}${btn("关闭直播间","stop")}${btn("再想想","close","","cancel-row")}</div>`];
  if(k==="last"&&linked(r)&&game.result){
   const last=game.result, order=[r,...last.order.filter(j=>j!==r)];
   const lines=ids=>ids.map(j=>row(name(j),j===r?"我方主播":order.length===2?"对方主播":"参与主播",`<span>${last.score[j]} 分</span>`,j)).join("");
   const side=last.kind==="team"?teamSide(last,r):null;
   const label=side===null&&last.text?`<p class="last-tie">${escape(last.text)}</p>`:"";
   const record=side===null?lines(order):'<div class="last-team-score">'+[side,1-side].map(n=>`<span>${teamPoints(last,n)}${last.text==="平局"?" · 平局":""}</span>`).join("")+'</div>'+
     [side,1-side].map((n,idx)=>`<span class="section-label">${idx===0?"红方":"蓝方"}</span>`+lines(order.filter(j=>teamSide(last,j)===n))).join("");
   return ["上场PK结果",label+record+
    (order.every(j=>last.score[j]===0)?'<p class="last-tie">上场PK无人助力</p>':"")];
  }
  if(k==="link")return guestEnabled(i)?contentRequests(i):["连线模式",layoutPicker(v),"link"];
  if(k==="link-settings"&&game.mode[i]){
   const pref=permissions(i);
   return ["连线设置",`<p>观众连线 · ${game.mode[i]==="fixed"?"固定小窗":"浮动小窗"}</p>`+
    btn("连线申请权限 <span>"+(pref.inviteOnly?"仅允许邀请":pref.approval?"需要申请":"不需要申请")+" ›</span>","link-permissions","","permission-row"),
    "link-settings",btn("‹","requests","","dock-button",'aria-label="返回申请消息"')];
  }
  if(k==="link-permissions"&&game.mode[i]){
   const pref=permissions(i);
   const option=(text,val)=>btn(text+`<span role="presentation">${!pref.inviteOnly&&pref.approval===val?"✓":""}</span>`,"approval",String(val),"permission-row",`aria-pressed="${pref.approval===val}" ${pref.inviteOnly?"disabled":""}`);
   const toggle=(text,key)=>btn(text+'<span class="switch" aria-hidden="true"></span>',"permission-toggle",key,"permission-row",`aria-pressed="${pref[key]}"`);
   return ["连线申请权限",option("不需要申请",false)+option("需要申请",true)+toggle("仅接收粉丝的连线申请","fans")+toggle("仅允许通过邀请连线","inviteOnly"),
    "link-permissions",btn("‹","link-settings","","dock-button",'aria-label="返回连线设置"')];
  }
  if(k==="friends")return ["邀请连线",
   `<input type="search" aria-label="搜索用户" placeholder="请输入要搜索的用户昵称或抖音号" data-search value="${escape(v.query)}">`+
   '<p>点击好友头像发起连线邀请</p><div class="friend-list">'+list().filter(j=>j!==i&&online(j)).map(j=>
    `<span data-match="${name(j)} 92010${j}">${btn(avatar(j)+escape(name(j)),"friend-busy",j,"",`aria-label="邀请好友 ${name(j)}"`)}</span>`).join("")+'</div>'+
   (v.friendNotice?'<p data-friend-toast>对方正在直播，暂时无法邀请</p>':"")+
   '<span class="section-label">房内观众</span>'+
   audienceRows(i),
   "friends",linkControls(i),btn("申请消息","requests","","dock-button")];
  if(k==="audience")return ["房内观众",audienceRows(i)];
  if(k==="mode")return ["连线模式",layoutPicker(v),"mode"];
  if(k==="layout-preview")return [(v.mode==="float"?"浮动":"固定")+"小窗布局预览",
   `<div class="layout-photo${v.mode==="float"?" float":""}" aria-label="主播主画面与右列嘉宾小窗示意" role="img"><div class="layout-photo-seats" aria-hidden="true">${[0,1,2,3,4,5].map(j=>`<i style="--sample-seat:${identities[j][1]}"></i>`).join("")}</div></div>`,
   "layout-preview",btn("‹","link","","dock-button preview-back",'aria-label="返回连线模式"')+btn("立即开启","enable","","preview-enable")];
  if(k==="requests")return contentRequests(i);
  if(k==="more")return ["更多",'<div class="menu-list">'+btn("↔ 连线","apply","","",linked(r)&&!duoRoom(r)?"disabled":"")+inertBtn("分享")+inertBtn("清屏")+'</div>'];
  if(k==="host-more")return ["更多功能",'<div class="menu-list">'+btn(game.mute[i]?"开启麦克风":"关闭麦克风","host-mute")+inertBtn("镜像")+inertBtn("分享")+'</div>'];
  if(k==="waiting"){
   const pending=game.request===r;
   return [pending?"1人正在等待":"0人正在等待",'<div class="queue-banner">上麦是嘉宾，开播即明星</div>'+
    `<div class="queue-pills"><span>普通连线 ${pending?1:0}</span><span>抢先连线 0</span></div>`+
    (pending?row(name(guest),"刚刚","",guest):"<p>暂无申请</p>"),"waiting",pending?btn("撤回申请","withdraw","","dock-button"):btn("再次申请","apply","","dock-button")];
  }
  if(k==="guest-tools"&&game.guest?.room===r)return ["连线互动",
   actions(btn("语音聊天","media","voice","",`aria-pressed="${game.guest?.media==="voice"}"`),btn("视频聊天","media","video","",`aria-pressed="${game.guest?.media==="video"}"`),
    btn(game.guest.muted?"取消静音":"静音","viewer-mute"),inertBtn("快速连线"),inertBtn("麦位装扮")),
   "guest-tools",inertBtn("设置","dock-button")+btn("断开连线","guest-down","","dock-button")];
  if(k==="guest-preview"&&game.guest?.room===r)return ["美颜预览",'<div class="guest-preview-camera" aria-label="本机摄像头预览 · 未对外展示"></div>'+
   actions(btn("取消","guest-tools"),btn(duoRoom(r)?"开启视频连线":"确定","media-start","","accent"))];
  if(k==="guest-seat"&&i===game.guest?.room)return [duoRoom(i)?"控制者":"对 "+name(guest),'<div class="exit-stack">'+btn("断开连线","guest-down")+'</div>'];
  if(k==="guest-down"&&game.guest?.room===r&&(i===guest||i===r)){
   const title="确认要与 "+name(i===guest?r:guest)+"断开连线吗？";
   return [title,`<h2>${title}</h2>`+actions(btn("取消",i===guest?"guest-tools":"guest-seat"),btn("断开","guest-disconnect","","accent")),"guest-down"];
  }
  if(k==="left-guest")return ["已断开连线",'<p>连线数据</p>'+
   `<div class="guest-stats"><div><strong>0</strong><small>收获音浪</small></div><div><strong>0</strong><small>新增粉丝</small></div><div><strong>${v.duration||0}秒</strong><small>连线时长</small></div></div>`+
   '<div class="queue-banner">连麦意犹未尽？自己开播接着玩</div>'+actions(btn("关闭","close","","accent"))];
  if(k==="gifts"){
   if(!linked(r)||!game.pk)return ["礼物","<p>当前未进行 PK，暂无演示积分。</p>"];
   const target=game.group.includes(v.target)?v.target:r;
   return ["模拟送礼",game.group.map(j=>row(name(j),"",btn(target===j?"已选择":"选择","gift-target",j,"",`aria-label="选择 ${name(j)}" aria-pressed="${target===j}"`),j)).join("")+
    actions(btn("送礼 +100 分","gift",target,"accent"))+"<p>仅演示比分变化，不扣币。</p>"];
  }
  if(k==="chat")return ["公屏",`<input aria-label="输入公屏消息" data-chat maxlength="48" value="${escape(v.text)}">`+actions(btn("发送","say","","accent"))];
  return null;
 }
 function audienceRows(i){
  return game.room===i?row(name(guest),"观众",game.guest?.room===i?"<small>连线中</small>":game.guestInvite?.room===i?"<small>已邀请</small>":btn("邀请","invite-viewer","","accent"),guest):"<p>暂无房内观众</p>";
 }
 function linkControls(i){
  return game.mode[i]?btn("⚙","link-settings","","dock-button",'aria-label="连线设置"')+
   btn("⏻","disable","","dock-button power",'aria-label="关闭观众连线"'):"";
 }
 function contentRequests(i){
  const pending=game.request===i;
  return ["申请消息",
   `<div class="queue-pills"><span>普通连线 ${pending?1:0}</span><span>抢先连线 0</span></div>`+
   (pending?row(name(guest),"刚刚",game.mode[i]?btn("接受","accept-viewer","","accent"):btn("先开启","mode","","accent"),guest):"<p>暂无申请</p>"),
   "requests",linkControls(i),btn("邀请连线","friends","","dock-button")];
 }
 function applyFilter(tile,i){
  const by=get(i).query.trim().toLowerCase(), rows=[...tile.querySelectorAll(".sheet [data-match]")];
  if(!tile.querySelector("[data-search]"))return;
  rows.forEach(el=>{el.hidden=!el.dataset.match.toLowerCase().includes(by)});
  const empty=tile.querySelector("[data-no-match]"); if(empty)empty.hidden=rows.some(el=>!el.hidden);
 }
 function draw(){
  const hosts=list();
  const order=[...hosts.slice(0,3),guest,...hosts.slice(3)];
  if(!order.includes(selected))selected=order[0];
  for(const [i,t] of tiles)if(!order.includes(i)){t.el.remove();tiles.delete(i)}
  const focus=document.activeElement;
  for(const [position,i] of order.entries()){
   let t=tiles.get(i);
   if(!t){
    const el=document.createElement("section");el.className="device";el.dataset.device=String(i);el.setAttribute("aria-label",label(i));grid.append(el);t={el,html:"",panel:"",focusOp:""};tiles.set(i,t);
   }
   t.el.style.order=position;t.el.classList.toggle("picked",selected===i);
   const data=content(i), oldPanel=t.panel, newPanel=data?get(i).panel:"";
   const wasFocus=t.el.contains(focus);
   const face=stage(i,!!data);
   const screen=data?.[2]||newPanel;
   const bare=["pk-start","anchor-link"].includes(screen);
   const noClose=["incoming","pk-active","waiting","guest-tools","exit-link","stop-menu","link","mode","layout-preview","replay-in","team-setup","team-rules","guest-down"].includes(screen);
   const header=!data||["pk-search","replay-in","exit-link","peer-card","peer-mute","peer-mute-all","peer-remove","peer-room-menu"].includes(screen)?"":bare?`<header>${data[3]}</header>`:`<header><div class="top-tabs"><h2>${data[0]}</h2>${data[4]||""}</div><div class="head-controls">${data[3]||""}${noClose?"":btn("×","close","","dock-button",'aria-label="关闭面板"')}</div></header>`;
   const under=screen==="exit-link"?content(i,"pk"):null;
   const stacked=under?`<section class="sheet" data-screen="pk-active" inert><header><div class="top-tabs"><h2>${under[0]}</h2>${under[4]||""}</div><div class="head-controls">${under[3]||""}</div></header>${under[1]}</section><div class="nested-shade" aria-hidden="true"></div>`:"";
   const sheet=data?`<div class="shade${["peer-mute","peer-mute-all","peer-tools"].includes(screen)?" sound-shade":""}" data-tap-dismiss aria-hidden="true"></div>${stacked}<section class="sheet" data-screen="${screen}" role="${["incoming","guest-down","replay-in","peer-card","peer-mute","peer-mute-all","peer-remove","peer-tools","peer-room-menu"].includes(screen)?"dialog":"region"}" aria-label="${escape(data[0])}">${header}${data[1]}</section>`:"";
   const connected=linked(atRoom(i)), linkOnly=connected&&!game.pk&&!game.result?.expires;
   const focused=spotlightFor(atRoom(i))!==null;
   const badge=bare?'<div class="rank-hint" aria-hidden="true"><b>◇</b><div>暂无段位<small>0/3场PK</small></div></div>':"";
   const toast=get(i).flash?.text;
   const html=`<div class="device-label"><b>${label(i)}${i===guest?"":" · "+name(i)}</b><span>${status(i)}</span></div><div class="phone"><div class="system-bar" aria-hidden="true"><span>14:39</span><span>▮▮  ▱</span></div><div class="room-stage${connected?" is-connected":""}${linkOnly?" is-link-only":""}${focused?" is-spotlight":""}"${data?" inert":""}>${face}</div>${badge}${sheet}${toast?`<span class="notice-toast" role="status">${escape(toast)}</span>`:""}<div class="home-bar" aria-hidden="true"></div></div>`;
   if(t.html!==html){
    if(wasFocus&&!oldPanel&&newPanel)t.focusOp=focus.dataset.op;
    const typing=wasFocus&&(focus.matches("[data-search]")||focus.matches("[data-chat]"));
    const caret=typing&&focus.selectionStart;
    const scroll=t.el.querySelector(".sheet")?.scrollTop||0;
    t.el.innerHTML=html;t.html=html;t.panel=newPanel;
    if(oldPanel===newPanel&&scroll>0&&data)t.el.querySelector(".sheet").scrollTop=scroll;
    if(wasFocus){
     const field=typing&&oldPanel===newPanel?t.el.querySelector(focus.matches("[data-search]")?"[data-search]":"[data-chat]"):null;
     const selector=focus.dataset.op?`[data-op="${focus.dataset.op}"][data-n="${focus.dataset.n||""}"]`:"";
     const next=field||(newPanel?(newPanel==="pk-search"?t.el.querySelector("[data-search]"):null)||(selector&&t.el.querySelector(".sheet "+selector))||t.el.querySelector(".sheet button:not([disabled])"):
       (t.focusOp&&t.el.querySelector(`[data-op="${t.focusOp}"]`))||t.el.querySelector(".bottom button"));
     next?.focus({preventScroll:true});if(field&&typeof caret==="number")field.setSelectionRange(caret,caret);
    }
    applyFilter(t.el,i);
   }
  }
  const nextPicker=[...hosts,guest].map(i=>hbtn((i===guest?"观众":String.fromCharCode(65+i))+(game.invite?.to===i||game.replay?.to===i||game.relink?.to===i||i===guest&&game.guestInvite?" · 待接受":""),i,selected===i)).join("");
  if(nextPicker!==changedPicker){
   const pick=picker.contains(focus)?focus.dataset.deviceSelect:null;
   picker.innerHTML=nextPicker;changedPicker=nextPicker;
   if(pick!=null)picker.querySelector(`[data-device-select="${pick}"]`)?.focus({preventScroll:true});
  }
  root.querySelector("#pk-deck-label").textContent=game.n+" 位主播 · 1 位观众";
  const hint=root.querySelector("#pk-scene-hint");
  if(hint.textContent!==scenes[scenario])hint.textContent=scenes[scenario];
  root.querySelectorAll("[data-scenario]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.scenario===scenario)));
  root.querySelector('[data-deck="add"]').disabled=game.n>=9;
  root.querySelector('[data-deck="remove"]').disabled=game.n<=2;
  root.querySelector('[data-deck="advance"]').disabled=!(game.invite||game.relink||game.guestInvite||game.pk||game.result?.expires);
  root.querySelector("#pk-announcement").textContent=announcement;updateClocks();
 }
 function updateClocks(){
  const t=current();
  for(const el of grid.querySelectorAll("[data-clock]")){
   const n=Number(el.dataset.time), sec=Math.max(0,el.dataset.clock==="up"?Math.floor((t-n)/1000):Math.ceil((n-t)/1000));
   const value=el.dataset.format==="raw"?String(sec):el.dataset.format==="s"?sec+"s":String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");
   if(el.textContent!==value)el.textContent=value;
  }
 }
 const panelNames=new Set(["pk","pk-search","pk-settings","pk-duration","anchor-link","find","exit-link","stop-menu","last","link","friends","audience","mode","layout-preview","requests","rooms","more","host-more","waiting","guest-tools","gifts","chat","team-rules","link-settings","link-permissions","guest-seat","guest-down"]);
 function dispatch(i,op,raw=""){
  tick(); const x=game.invite,j=Number(raw),r=atRoom(i),v=get(i);
  if(panelNames.has(op)){if(op==="friends")v.friendNotice=false;if(op==="pk-duration")v.durationChoice=5;set(i,op);return}
  switch(op){
   case "close":
    if(v.panel==="incoming"&&x?.to===i)cancelInvite("reject");
    else if(v.panel==="replay-in"&&game.replay?.to===i)clearReplay();
    else if(v.panel==="relink-in"&&game.relink?.to===i)clearRelink();
    else if(v.panel==="guest-in"&&i===guest)clearGuestInvite();
    else if(v.panel==="exit-link")set(i,"pk");
    else set(i);
    break;
   case "room":
    if(i===guest&&online(j)){if(game.room!==j)leaveRoom();game.room=j;set(i);}
    break;
   case "show-profile":
    if(i===guest&&r!==j&&linked(r)&&linked(j)&&online(j)){v.profile=j;set(i,"profile");}
    break;
   case "peer-card":
    if(isControlPeer(i,j)){v.profile=j;v.peerCollapsed=false;set(i,inLinkStage()?"peer-tools":"peer-card");}
    else if(isLinkSelf(i,j)&&inLinkStage()){v.profile=j;set(i,"peer-room-menu");}
    break;
   case "peer-room-enlarge":
    if(v.panel==="peer-room-menu"&&v.profile===j&&isLinkSelf(i,j)&&inLinkStage()){
     const local=game.roomFocus||=( {});
     if(local[i]===j)delete local[i];else local[i]=j;
     set(i);
    }
    break;
   case "peer-card-quick":
    if(v.panel==="peer-tools"&&v.profile===j&&isControlPeer(i,j)){v.peerCollapsed=false;set(i,"peer-card");}
    break;
   case "peer-remove":
    if(v.panel==="peer-tools"&&v.profile===j&&usesRoomMute()&&allFocusOwner(i)&&isControlPeer(i,j))set(i,"peer-remove");
    break;
   case "peer-remove-confirm":
    if(v.panel==="peer-remove"&&v.profile===j&&usesRoomMute()&&allFocusOwner(i)&&isControlPeer(i,j)){
     const linkedSince=game.since;
     removeLink(j);game.since=linkedSince;
    }
    break;
   case "peer-quick-mute":
    if(v.panel==="peer-tools"&&v.profile===j&&usesRoomMute()&&isControlPeer(i,j)){
     if(roomMuted(i,j)){setRoomMuted(i,roomPeers(i).filter(x=>x!==j&&roomMuted(i,x)));set(i);}
     else if(v.noGroupMutePrompt){setRoomMuted(i,roomPeers(i).filter(x=>x===j||roomMuted(i,x)));set(i);flash(i,'已关闭"'+name(j)+'"的声音');}
     else{v.peerMuteTarget=j;v.skipThisMute=false;set(i,"peer-mute");}
    }else if(v.panel==="peer-tools"&&v.profile===j&&isDuoPeer(i,j)&&!hasDuoBattle()){
     if(heardMuted(i,j))delete v.mutedPeer;else v.mutedPeer=j;
     set(i);
    }
    break;
   case "peer-all-mute":
    if(v.panel==="peer-tools"&&v.profile===j&&usesRoomMute()&&isControlPeer(i,j)){
     if(allPeersMuted(i)){setRoomMuted(i,[]);set(i);flash(i,"已关闭全员静音");}
     else set(i,"peer-mute-all");
    }
    break;
   case "peer-all-confirm":
    if(v.panel==="peer-mute-all"&&usesRoomMute()&&linked(i)){
     setRoomMuted(i,roomPeers(i));set(i);flash(i,"已开启全员静音");
    }
    break;
   case "peer-enlarge":
    if((v.panel==="peer-tools"&&isControlPeer(i,j)||v.panel==="peer-room-menu"&&isLinkSelf(i,j))&&v.profile===j&&inLinkStage()&&allFocusOwner(i)){
     const cancel=game.spotlight===j;
     game.spotlight=cancel?null:j;set(i);
     game.group.forEach(x=>flash(x,"发起者将"+name(j)+(cancel?"取消放大":"对全员放大")));
    }
    break;
   case "peer-card-size":
    if(v.panel==="peer-card"&&isControlPeer(i,v.profile))v.peerCollapsed=!v.peerCollapsed;
    break;
   case "peer-card-avatar":
    if(v.panel==="peer-card"&&isControlPeer(i,j))flash(i,"正在直播，无法跳转");
    break;
   case "peer-sound":
    if(roomMuted(i,j)&&isControlPeer(i,j))setRoomMuted(i,roomPeers(i).filter(x=>x!==j&&roomMuted(i,x)));
    else if(isDuoPeer(i,j)){
     if(heardMuted(i,j))delete v.mutedPeer;
     else if(hasDuoBattle()){
      if(v.noMutePrompt){v.mutedPeer=j;flash(i,'已关闭"'+name(j)+'"的声音');}
      else{v.peerMuteTarget=j;v.skipThisMute=false;set(i,"peer-mute");}
     }
    }
    break;
   case "peer-mute-confirm":
    if(v.panel==="peer-mute"&&v.peerMuteTarget===j&&isControlPeer(i,j)){
     if(usesRoomMute()){setRoomMuted(i,roomPeers(i).filter(x=>x===j||roomMuted(i,x)));if(v.skipThisMute)v.noGroupMutePrompt=true;}
     else{v.mutedPeer=j;if(v.skipThisMute)v.noMutePrompt=true;}
     set(i);flash(i,'已关闭"'+name(j)+'"的声音');
    }
    break;
   case "visit-profile":
    if(i===guest&&v.profile===j&&r!==j&&linked(r)&&linked(j)&&online(j)){leaveRoom();game.room=j;v.previous=r;}
    break;
   case "return-room":
    if(i===guest&&online(v.previous)){const back=v.previous;leaveRoom();game.room=back;}
    break;
   case "leave":if(i===guest)leaveRoom();break;
   case "start":if(i!==guest){game.on[i]=true;set(i)}break;
   case "pk-submit":
    if(v.panel==="pk-search")v.confirmed=v.query.trim();
    break;
   case "pk-suggestion":
    if(v.panel==="pk-search"&&Number.isInteger(j)&&j>=0&&j<game.n){v.query=/^\d/.test(v.query)?"92010"+j:name(j);v.confirmed=v.query;}
    break;
   case "stop":if(i!==guest)closeLive(i);break;
   case "host-mute":if(i!==guest)game.mute[i]=!game.mute[i];break;
   case "send-duo":case "send-link":case "send-multi":{
    const multi=op==="send-multi";
    if(op==="send-duo"&&reverseInvite(i,j)){
     delete x.readyAt;set(i,"incoming");flash(i,name(j)+"正在连线邀请中，请稍后重试");
     break;
    }
    if(i!==guest&&j!==i&&online(i)&&online(j)&&!x&&!linked(j)&&!game.relink&&
      (multi?linked(i)&&game.group.length<9:game.group.length===0)){
     const readyAt=current()+440;
     delete v.flash;game.invite={from:i,to:j,multi,linkOnly:op==="send-link",readyAt,at:readyAt+INVITE};
    }
    break;
   }
   case "accept":
    if(x?.to!==i||x.readyAt||!online(x.from))break;
    game.invite=null;set(x.from);set(i);
    if(x.multi&&linked(x.from)){
     clearReplay();clearDraft();resetSpotlight();game.roomMuted={};game.group.forEach(j=>{delete get(j).mutedPeer;});game.group.push(i);game.pk=null;game.result=null;game.since=current();
     if(game.guest)dropGuest();
     game.group.forEach(j=>{set(j);delete game.toast[j]});visibleNotice("已加入多人连线，待手动发起 PK");
    }else if(!x.multi){
     game.group=[x.from,i];game.focusOwner=x.from;game.since=current();
     if(x.linkOnly){game.pk=null;game.result=null;set(x.from,"pk");set(i,"pk");visibleNotice("主播已连线，未开启PK");}
     else begin("duo");
    }
    if(game.request===x.from||game.request===i){game.request=null;set(guest)}
    break;
   case "reject":if(x?.to===i)cancelInvite("reject");break;
   case "cancel-invite":if(x?.from===i)cancelInvite("cancel");break;
   case "replay-send":
    if(game.pk?.kind==="duo"&&game.group.length===2&&linked(i)&&!game.invite&&!game.replay){
     const peer=game.group.find(j=>j!==i);
     game.replay={from:i,to:peer};set(i);set(peer,"replay-in");visibleNotice(name(peer)+"收到再来一局邀请");
    }
    break;
   case "replay-cancel":if(game.replay?.to===i)clearReplay();break;
   case "replay-accept":
    if(game.replay?.to===i&&(game.pk?.kind==="duo"||game.result?.kind==="duo"&&game.result.expires>current())&&
      game.group.length===2&&linked(i)&&linked(game.replay.from))begin("duo");
    break;
   case "again":case "solo":
    if(linked(i)&&!x&&!game.pk&&(op==="again"?game.group.length===2:game.group.length>=3))begin(op==="again"?"duo":op);
    break;
   case "team":
    if(linked(i)&&!x&&!game.pk&&game.group.length>=3){
     if(!game.draft){
      game.draft={teams:Object.fromEntries(game.group.map((j,idx)=>[j,idx%2]))};
      game.group.forEach(j=>{set(j,"team-setup");if(j!==i)flash(j,name(i)+"发起组队PK，可选择自己的队伍啦");});
     }else set(i,"team-setup");
    }
    break;
   case "team-switch":
    if(v.panel==="team-setup"&&game.draft&&linked(i)&&!game.pk){
     const side=game.draft.teams[i];
     if(game.group.filter(j=>game.draft.teams[j]===side).length<2)flash(i,"PK组队对抗，需双方阵营均>0人方可开始");
     else{game.draft.teams[i]=1-side;visibleNotice(name(i)+"已换队伍");}
    }
    break;
   case "team-start":
    if(v.panel==="team-setup"&&game.draft&&linked(i)&&!x&&!game.pk&&game.group.length>=3&&
       new Set(game.group.map(j=>game.draft.teams[j])).size===2)begin("team",{...game.draft.teams});
    break;
   case "unlink":removeLink(i);break;
   case "relink-pick":
    if(linked(i)&&game.group.length===3){v.relinkChoices=[];set(i,"relink-pick");}
    break;
   case "relink-toggle":
    if(v.panel==="relink-pick"&&linked(i)&&linked(j)&&i!==j){
     const choices=v.relinkChoices||[];
     v.relinkChoices=choices.includes(j)?choices.filter(x=>x!==j):[...choices,j];
    }
    break;
   case "relink-send":
    if(v.panel==="relink-pick"&&linked(i)&&game.group.length===3&&!game.relink&&!game.invite&&v.relinkChoices?.length===1&&linked(v.relinkChoices[0])){
     const to=v.relinkChoices[0];
     game.relink={from:i,to,at:current()+INVITE};set(i);set(to,"relink-in");
     visibleNotice(name(to)+"收到重新连线邀请");
    }
    break;
   case "relink-reject":
    if(game.relink?.to===i)clearRelink();
    break;
   case "relink-accept":{
    const re=game.relink;
    if(re?.to===i&&linked(re.from)&&linked(i)&&game.group.length===3){
     const old=[...game.group];clearRelink();clearReplay();clearDraft();cancelInvite();resetSpotlight();
     game.roomMuted={};game.pk=null;game.result=null;game.group=[re.from,i];game.focusOwner=re.from;game.since=current();
     old.forEach(a=>{set(a);delete game.toast[a];delete get(a).mutedPeer;});
     visibleNotice("两位主播已重新连线，其他主播回到单播");
    }
    break;
   }
   case "set-mode":if(raw==="fixed"||raw==="float")v.mode=raw;break;
   case "enable":
    if(i!==guest&&!linked(i)&&!x&&online(i)){game.mode[i]=v.mode;set(i,"requests")}
    break;
   case "disable":
    if(game.mode[i]){delete game.mode[i];if(game.guest?.room===i)dropGuest();if(game.guestInvite?.room===i)clearGuestInvite();if(game.request===i){game.request=null;set(guest);}set(i);}
    break;
   case "approval":
    if(i!==guest&&game.mode[i]&&v.panel==="link-permissions"&&!permissions(i).inviteOnly)game.permissions[i]={...permissions(i),approval:raw==="true"};
    break;
   case "permission-toggle":
    if(i!==guest&&game.mode[i]&&v.panel==="link-permissions"&&["fans","inviteOnly"].includes(raw)){
     game.permissions[i]={...permissions(i),[raw]:!permissions(i)[raw]};
    }
    break;
   case "apply":
    if(i===guest&&online(r)&&!game.guest&&(!linked(r)||duoRoom(r))){
     const pref=permissions(r);
     if(duoRoom(r)){
      if(pref.fans||pref.inviteOnly||!pref.approval){flash(i,"PK 中沿用哪项上麦权限，尚待核实");break;}
      if(game.pk?.kind==="duo")joinGuest(r);
      else flash(i,"可由主播发起观众连线邀请");
      break;
     }
     if(guestEnabled(r)&&pref.inviteOnly){set(i);flash(i,"只能通过主播邀请连麦哦");break;}
     // The prototype audience is an existing follower of the selected room.
     if(guestEnabled(r)&&!pref.approval){joinGuest(r);break;}
     game.request=r;set(i,"waiting");visibleNotice("收到 1 条观众连线申请",r);
    }
    break;
   case "withdraw":
    if(i===guest&&game.request===r&&r!=null){game.request=null;set(i,"waiting");delete game.toast[r]}
    break;
   case "accept-viewer":
    if(i!==guest&&game.request===i&&game.room===i&&game.mode[i]&&!game.guest&&!linked(i)){
     joinGuest(i);
    }
    break;
   case "invite-viewer":
    if(i!==guest&&game.room===i&&guestEnabled(i)&&!game.guest&&!game.guestInvite){
     game.guestInvite={room:i,at:current()+INVITE};set(guest,"guest-in");visibleNotice("已邀请",i);
    }
    break;
   case "guest-accept":if(i===guest&&game.guestInvite?.room===r&&guestEnabled(r))joinGuest(r);break;
   case "guest-reject":if(i===guest&&game.guestInvite?.room===r)clearGuestInvite();break;
   case "friend-busy":
    if(i!==guest&&online(j)){v.friendNotice=true;visibleNotice("对方正在直播，暂时无法邀请");}
    break;
   case "media":
    if(i===guest&&game.guest?.room===r){
     if(raw==="video"&&game.guest.media!=="video")set(i,"guest-preview");
     if(raw==="voice")game.guest.media="voice";
    }
    break;
   case "media-start":
    if(i===guest&&game.guest?.room===r&&v.panel==="guest-preview"){game.guest.media="video";set(i,"guest-tools");}
    break;
   case "viewer-mute":if(i===guest&&game.guest)game.guest.muted=!game.guest.muted;break;
   case "guest-disconnect":
    if((i===guest||i===r)&&game.guest?.room===r&&v.panel==="guest-down"){dropGuest();if(i!==guest)set(i);}
    break;
   case "gift-target":if(i===guest&&linked(j))v.target=j;break;
   case "duration-sample":if(v.panel==="pk-duration"&&[2,5,10,15].includes(j))v.durationChoice=j;break;
   case "gift":
    if(i===guest&&linked(r)&&game.pk?.order.includes(j)){game.pk.score[j]+=100;set(i);visibleNotice(name(j)+"收到模拟礼物 · +100 分",r)}
    break;
   case "say":
    if(i===guest&&online(r)&&v.text.trim()){game.msg[r]="小橙："+v.text.trim().slice(0,48);set(i);}
    break;
  }
 }
 root.addEventListener("click",e=>{
  const dismiss=e.target.closest("[data-tap-dismiss]");
  if(dismiss){
   const id=Number(dismiss.closest("[data-device]").dataset.device);
   if(!["incoming","replay-in","relink-in","guest-in"].includes(get(id).panel)){dispatch(id,"close");draw()}
   return;
  }
  const control=e.target.closest("button");
  if(!control||control.disabled||!root.contains(control))return;
  if(control.dataset.scenario){startScenario(control.dataset.scenario);draw();return}
  if(control.dataset.deviceSelect!==undefined){selected=Number(control.dataset.deviceSelect);draw();return}
  const cmd=control.dataset.deck;
  if(cmd){
   if(cmd==="add"&&game.n<9){game.n++;game.on.push(true)}
   if(cmd==="remove"&&game.n>2){const id=game.n-1;closeLive(id);game.n--;game.on.pop();delete view[id];delete game.permissions[id];delete game.msg[id];delete game.toast[id];delete game.mute[id]}
   if(cmd==="reset"){startScenario("single");announcement="演示已重置"}
   if(cmd==="advance"){
    const due=Math.min(...[game.invite?.at,game.relink?.at,game.guestInvite?.at,game.pk?.at,game.result?.expires].filter(x=>x>0));
    if(Number.isFinite(due)){game.offset+=Math.max(0,due-current())+100;tick()}
   }
  }else if(control.dataset.op){
   const device=control.closest("[data-device]");if(!device)return;
   dispatch(Number(device.dataset.device),control.dataset.op,control.dataset.n);
  }else return;
  draw();
 });
 root.addEventListener("input",e=>{
  const el=e.target, tile=el.closest("[data-device]");if(!tile)return;
  const id=Number(tile.dataset.device);
  if(el.matches("[data-search]")){
   const v=get(id);v.query=el.value;
   if(v.panel==="pk-search"){v.confirmed="";if(!e.isComposing)draw();}else applyFilter(tile,id);
  }
  if(el.matches("[data-chat]"))get(id).text=el.value;
  if(el.matches("[data-mute-skip]"))get(id).skipThisMute=el.checked;
 });
 root.addEventListener("compositionend",e=>{
  const tile=e.target.closest("[data-device]");
  if(!tile||!e.target.matches("[data-search]"))return;
  const id=Number(tile.dataset.device),v=get(id);
  if(v.panel==="pk-search"){v.query=e.target.value;v.confirmed="";draw();}
 });
 root.addEventListener("keydown",e=>{
  const device=e.target.closest("[data-device]");if(!device)return;
  const id=Number(device.dataset.device);
  if(e.key==="Escape"&&get(id).panel){e.preventDefault();dispatch(id,"close");draw()}
  if(e.key==="Enter"&&e.target.matches("[data-chat]")&&!e.isComposing){e.preventDefault();dispatch(id,"say");draw()}
  if(e.key==="Enter"&&e.target.matches("[data-search]")&&!e.isComposing&&get(id).panel==="pk-search"){e.preventDefault();dispatch(id,"pk-submit");draw();}
 });
 draw();
 const timer=setInterval(()=>{if(tick()){draw()}else updateClocks()},220);
 window.addEventListener("pagehide",()=>clearInterval(timer),{once:true});
})();
