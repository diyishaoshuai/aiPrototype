// 直播间内的礼物和充值共用同一套操作，页面与联动演示分别提供自己的指令和余额。
export const amounts=[18,58,98,298,598,998,1998,2998,4998]
export const channels=['支付宝','微信支付','抖音支付']
export const newCharge=(short=false)=>({amount:0,channel:0,agreed:true,short})

export function roomCharge(order,gold,attr){
  const btn=(op,label,k='',picked=false)=>'<button '+attr(op,k)+' aria-pressed="'+picked+'">'+label+'</button>'
  if(order.read)return `<section class="room-recharge" role="dialog">
    <h3>${order.read==='terms'?'云鲸充值协议':'充值安全协议'}</h3>
    <p>协议阅读页示意，非正式协议。</p>
    <p>${order.read==='terms'?'确认购买前请核对充值账号、金额和支付方式。充值到账后可在充值记录中查看。':'请使用官方充值渠道，勿向他人透露密码或验证码。'}</p>
    <button class="charge-pay" ${attr('return')}>返回充值</button></section>`
  return `<section class="room-recharge" role="dialog" aria-label="充值">
    <h3>充值</h3>
    <div class="charge-balance">余额：${gold} 金币${order.short?'<span>余额不足，请先充值</span>':''}</div>
    <div class="charge-grid">${amounts.map((n,k)=>btn('amount','<strong><i class="fund-icon coin"></i>'+n*10000+'</strong><small>￥'+n+' 元</small>',k,k===order.amount)).join('')}</div>
    <h4>充值方式</h4>
    <div class="charge-channels">${channels.map((name,k)=>btn('channel','<i></i>'+name,k,k===order.channel)).join('')}</div>
    <button class="charge-pay" ${attr('buy')} ${order.agreed?'':'disabled'}>确认购买</button>
    <div class="charge-terms">${btn('agree','<i></i>已阅读并同意','',order.agreed)}<button ${attr('terms')}>《云鲸充值协议》</button><button ${attr('privacy')}>《充值安全协议》</button></div>
  </section>`
}

export function chooseCharge(order,op,arg){
  if(op==='amount'&&amounts[arg])order.amount=arg
  if(op==='channel'&&channels[arg])order.channel=arg
  if(op==='agree')order.agreed=!order.agreed
  if(op==='terms'||op==='privacy')order.read=op
  if(op==='return')order.read=null
  if(op==='buy'&&order.agreed&&!order.read)return {yuan:amounts[order.amount],channel:channels[order.channel]}
}
