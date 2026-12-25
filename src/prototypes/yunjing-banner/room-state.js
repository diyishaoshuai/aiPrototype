// 仅用于当前演示。对局分数、点亮进度与钱包相互独立；预设场景从新快照开始。
export const startingScores=()=>[3860,2900]
export const initialGoal=8
export const initialCoins=180000
// 为两边的分数保留展示空间，比分以数字为准。
export function scoreSplit(a=0,b=0){
  return a+b?Math.min(80,Math.max(20,100*a/(a+b))):50
}


// 单屏切房只切换观察者：参赛名单、截止时间和双方分数属于同一局。
export function viewerDuel(account,pool,host,now){
  const index=pool.indexOf(host)
  if(index<0)return null
  const first=index-index%2
  const members=pool.slice(first,first+2)
  const key=members.join(':')
  const rounds=account.duels??={}
  let round=rounds[key]
  if(!round||round.end<=now){
    round=rounds[key]={members,points:startingScores(),end:now+300000}
  }
  return {round,seat:index%2}
}

export function clockText(ms){
  const t=Math.max(0,Math.ceil(ms/1000))
  return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}

// 暂离三端不撤回匹配、上麦申请或已接收的邀请。计时按原截止点继续。
export function roomPrompt(cast,now){
  if(!cast)return null
  const d=cast.data
  const t=cast.time+d.offset+Math.max(0,now-cast.savedAt)
  const timed=(text,end)=>end>t?{text,remaining:end-t}:null
  if(d.match)return timed(d.match.accepted.includes(0)?'等待对方接受':'匹配成功，待确认',d.match.expires)
  if(d.queueAt[0]!=null)return timed('匹配中',d.queueAt[0])
  if(d.invite)return timed(d.invite.from===0?'等待对方回复':'收到邀请',d.invite.expires)
  if(d.guestInvite)return timed('上麦邀请中',d.guestInvite.expires-(d.guestInviteOffset||0))
  if(d.request===0)return {text:cast.viewer?'等待连线':'收到连线申请'}
  if(d.kickoff||d.replay||d.addInvite)return timed('等待确认',(d.kickoff||d.replay||d.addInvite).expires)
  return null
}

export function saveResultScores(state,roster){
  const result=state.result
  if(!result)return
  for(const id of result.members)result.scores[id]=state.points[id]||0
  const high=Math.max(...Object.values(result.scores))
  const winners=result.members.filter(i=>result.scores[i]===high)
  if(result.loser==null)result.result=winners.length===1?roster[winners[0]].name+' 胜':'平局'
}

export function awardGift({wallet,progress,host,scores,seat,gift,quantity,stockIndex}) {
  const [name,price]=gift
  if(wallet.teen)return '青少年模式暂不可赠礼'
  if(!Number.isSafeInteger(quantity)||quantity<1)return '请选择赠送数量'
  const cost=price*quantity
  if(stockIndex!=null){
    if(!(wallet.stock[stockIndex]>=quantity))return '背包礼物数量不足'
    wallet.stock[stockIndex]-=quantity
  }else{
    if(wallet.gold<cost)return '余额不足，请先充值'
    wallet.gold-=cost
  }
  if(name==='亲吻')progress[host]=Math.min(12,(progress[host]??initialGoal)+quantity)
  if(scores)scores[seat]=(scores[seat]||0)+cost
  return ''
}
