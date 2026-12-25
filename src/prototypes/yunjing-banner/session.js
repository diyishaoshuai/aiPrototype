// 所有角色只提交自己的动作；时限均保留为同一演示时钟上的绝对截止点。
export const other = id => id === 'A' ? 'B' : 'A'
const hosts = ['A', 'B']
const pair = value => ({ A:value, B:value })
export function newRoom(scene, giftList) {
  const playing = ['rematch','end'].includes(scene)
  return {
    scene, phase:playing ? 'game' : 'solo', until:playing ? 300 : 0, now:0,
    queued:pair(0), accepted:pair(false), invite:null,
    watching:'A', gifts:giftList, chosen:0, quantity:1,
    score:playing ? { A:3860, B:2900 } : pair(0), round:playing ? 1 : 0,
    gold:scene === 'refill' ? 0 : 900000, goal:pair(10),
    seat:'', muted:false, panel:{}, away:pair(false),
    received:{ A:[], B:[] }, log:{ A:[], B:[] }, event:'', end:null, last:null
  }
}
export const deadline = s => s.invite?.until || s.until || s.queued.A || s.queued.B
export const timeLeft = (s,end=deadline(s)) => Math.max(0,Math.ceil(end-s.now))
const clear = s => {
  s.invite=null
  s.queued=pair(0)
  s.accepted=pair(false)
  s.panel.A=s.panel.B=''
}
function solo(s) {
  clear(s)
  s.phase='solo'
  s.until=0
}
function linked(s) {
  clear(s)
  s.phase='link'
  s.until=0
}
function kickOff(s) {
  clear(s)
  s.phase='game'
  s.until=s.now+300
  s.round++
  s.score=pair(0)
  s.event='双方已确认，第 '+s.round+' 局 PK 开始'
}
export function advance(s,now) {
  s.now=now
  if (s.phase==='game' && now>=s.until) {
    s.last={...s.score}
    s.until+=60
    s.phase='result'
    s.event='本局结束，比分已锁定'
    s.panel.A=s.panel.B=''
  }
  if (s.phase==='result' && now>=s.until) {
    linked(s)
    s.event='赛后时间结束，恢复普通连线'
  } else if (s.invite && now>=s.invite.until) {
    if(s.invite.kind==='direct')s.panel[s.invite.from]='direct'
    s.invite=null
    s.event='对方未响应，邀请已过期'
  } else if (s.phase==='pair' && now>=s.until) {
    solo(s)
    s.event='确认超时，双方未开局'
  } else if (s.phase==='solo') {
    for (const h of hosts) if(s.queued[h] && now>=s.queued[h]) {
      s.queued[h]=0
      s.event='主播 '+h+' 匹配超时，已返回单播'
    }
  }
}
const record = (s,id,text) => {
  s.log[id]=s.log[id].slice(-3).concat(text)
}
// 入口只分发屏幕上当前可见的操作，拒绝、取消和超时均不代替另一方做决定。
export function perform(s,id,action,value) {
  const peer=other(id), room=s.watching
  const panel=key=>{s.panel[id]=key}
  const close=()=>panel('')
  s.event=''
  switch(action) {
    case 'match':
      if(s.phase!=='solo'||s.invite||s.queued[id])return
      close()
      s.queued[id]=s.now+30
      if(s.panel[peer]==='direct')s.panel[peer]=''
      if(s.queued[peer]){
        s.phase='pair'
        s.until=s.now+10
        s.event='两位主播已匹配，请分别确认'
      }
      break
    case 'cancel':
      s.queued[id]=0
      s.event='主播 '+id+' 已取消匹配'
      break
    case 'yes':
      if(s.phase!=='pair')return
      s.accepted[id]=true
      if(s.accepted[peer])kickOff(s)
      break
    case 'no': {
      const until=s.queued[peer]
      solo(s)
      if(until>s.now)s.queued[peer]=until
      s.event='主播 '+id+' 拒绝，'+peer+(s.queued[peer]?' 按原时间继续匹配':' 的匹配时间已到')
      break
    }
    case 'link':case 'direct':case 'challenge':case 'again':
      if(s.invite||s.queued[peer]||s.queued[id])return
      s.panel.A=s.panel.B=''
      s.invite={kind:action,from:id,until:action==='again'?s.until:s.now+10}
      break
    case 'accept':
      if(!s.invite||s.invite.from===id)return
      if(s.invite.kind==='link'){
        linked(s)
        s.event='已连线，双方可以发起 PK'
      }else kickOff(s)
      break
    case 'withdraw':case 'reject':
      if(!s.invite)return
      if(s.invite.kind==='direct')s.panel[s.invite.from]='direct'
      s.invite=null
      s.event='主播 '+id+(action==='reject'?' 已拒绝邀请':' 已撤回邀请')
      break
    case 'continue': linked(s);break
    case 'disconnect':
      solo(s)
      s.event='已断开，两位主播各自回到单播'
      break
    case 'switch':
      if(s.seat)return
      s.watching=other(room)
      close()
      break
    case 'apply':
      if(s.seat)return
      s.seat='pending'
      s.event='观众已申请上麦'
      close()
      break
    case 'allow':case 'deny':
      if(id!==room||s.seat!=='pending')return
      s.seat=action==='allow'?'online':''
      s.muted=false
      s.event=s.seat?'观众已上麦':'主播拒绝了连麦申请'
      break
    case 'leave':
      s.event=s.seat==='pending'?'申请已撤回':'观众已下麦'
      s.seat=''
      s.muted=false
      break
    case 'mute':s.muted=!s.muted;break
    case 'select': s.chosen=Number(value);break
    case 'qty': s.quantity=Number(value);break
    case 'send': {
      if(id!=='V'||s.panel.V!=='gift')return
      const [name,price]=s.gifts[s.chosen]
      const total=price*s.quantity
      if(s.gold<total)return panel('refill')
      s.gold-=total
      if(name==='亲吻')s.goal[room]=Math.min(12,s.goal[room]+s.quantity)
      if(s.phase==='game')s.score[room]+=total
      s.event='观众送给主播 '+room+' '+name+' × '+s.quantity
      record(s,room,s.event)
      s.received[room].push(s.event)
      close()
      break
    }
    case 'pay':
      if(s.panel.V!=='order')return
      s.gold+=180000
      s.event='模拟充值成功，请再次确认赠送'
      panel('gift')
      break
    case 'message':
      if(value.trim())record(s,id==='V'?room:id,(id==='V'?'观众':'主播 '+id)+'：'+value.trim())
      close()
      break
    case 'stop':
      solo(s)
      s.away[id]=true
      if(s.seat&&id===room)s.muted=false
      s.event='主播 '+id+' 已下播'
      if(room===id){s.seat='';s.panel.V=''}
      break
    case 'restart':
      s.away[id]=false
      s.event='主播 '+id+' 已恢复直播'
      break
    case 'open':panel(value);break
    case 'close':close();break
    case 'skip':advance(s,deadline(s));break
  }
}
