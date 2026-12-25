// 云麓房内面板，单屏和三端共用内容。state 只挂在当前房间的临时弹层上。
const activities=[
  ['西游','西游','sun'],['星核远征','星核','star'],['急速弯道','弯道','speed'],['云虚宝箓','宝箓','cloud']
]
const actions=(cast)=>(op,arg='')=>cast?'data-live="V:'+op+(arg===''?'':':'+arg)+'"':
  'data-action="'+op+'" data-arg="'+arg+'"'
const emblem=i=>'<i aria-hidden="true" class="ri-emblem ri-'+activities[i][2]+'"><b>'+activities[i][1]+'</b></i>'
export function launcher(cast=false){
 const a=actions(cast)
 return '<div class="ri-choices">'+activities.map(([name],i)=>
   '<button '+a('play-choice',i)+'>'+emblem(i)+name+'</button>').join('')+'</div>'
}

export function playAction(p,cmd,arg){
 switch(cmd){
  case 'play-choice':
   if(activities[arg])Object.assign(p,{gameIndex:arg,stage:'notice',agreed:false,warn:false})
   break
  case 'play-terms':p.stage='terms';break
  case 'play-check':p.agreed=!p.agreed;p.warn=false;break
  case 'play-enter':
   if(p.agreed)p.stage='inside'
   else p.warn=true
   break
  case 'play-back':
   if(p.stage==='terms')p.stage='notice'
   else Object.assign(p,{stage:'',agreed:false,warn:false})
   break
 }
}
const reader=(title,body,back)=>`<section class="ri-reading" role="dialog" aria-label="${title}">
  <header><button ${back} aria-label="返回">‹</button>${title}</header><div>${body}</div></section>`
const agreement=`<h4>云鲸游戏服务协议</h4><p>本页为原型演示节选，不产生真实授权或交易。</p>
<h5>参与规则</h5><p>参与前请阅读所选玩法的规则、参与条件、金币消耗及奖励说明。您可选择暂不参与，继续观看直播。</p>
<h5>金币与虚拟权益</h5><p>参与互动不额外收取服务费。获得的虚拟道具及权益仅限在平台内按规则使用，不支持兑换现金或私下交易。</p>
<h5>公平参与</h5><p>请理性参与，禁止利用外挂、系统漏洞或虚假交易获取不当利益。未成年人不得参与付费互动。</p>
<h5>问题反馈</h5><p>如对参与记录或结果有疑问，可通过平台客服反馈。</p>`

export function playSheet(p,cast=false,tools=''){
 const a=actions(cast), back=a('play-back')
 const title=activities[p.gameIndex]?.[0]
 const mask='<button class="ri-mask" '+a(cast?'dismiss':'back')+' aria-label="收起当前面板"></button>'
 if(p.stage==='terms')return mask+reader('云鲸游戏服务协议',agreement,back)
 if(p.stage==='inside')return mask+`<section class="ri-inside ri-${activities[p.gameIndex][2]}" role="dialog" aria-label="${title}">
   <button ${back} aria-label="关闭玩法">×</button>${emblem(p.gameIndex)}<b>${title}</b>
   <span>玩法入口演示 · 不消耗金币</span></section>`
 if(p.stage==='notice')return mask+`<section class="ri-notice" role="dialog" aria-label="游戏服务须知">
   <header>游戏服务须知<small>${title}</small></header>
   <article><b>游戏规则</b>
   <p>欢迎参与云鲸互动玩法。平台不收取服务费；参与玩法所需消耗的金币、参与方式及可获得的内容，以对应玩法页面展示的规则为准。</p>
   <p>请理性参与。玩法中获得的虚拟道具或权益仅限在云鲸平台内按规则使用，不支持兑换现金或私下交易。如对规则或参与结果有疑问，可联系平台客服。</p>
   <p>参与前请阅读对应玩法规则。点击“同意并进入”，即表示您已阅读并同意以上内容；点击“暂不参与”则退出本次玩法。</p></article>
   <div class="ri-check"><button role="checkbox" aria-checked="${p.agreed}" ${a('play-check')}><i>${p.agreed?'✓':''}</i>我已阅读并同意</button><button ${a('play-terms')}>《游戏服务协议》</button></div>
   ${p.warn?'<small role="alert">请先阅读并勾选《游戏服务协议》</small>':''}
   <footer><button ${back}>暂不参与</button><button ${a('play-enter')}>同意并进入</button></footer></section>`
 return mask+`<section class="ri-tray" role="dialog" aria-label="${tools?'直播工具':'互动玩法'}">${tools?'<h4>直播工具</h4>'+tools:''}<h4>互动玩法</h4>${launcher(cast)}</section>`
}

// 道具名称、单价、缩略图和规则页的流水倍数（以翠玉宝箱为基数）。
export const boxes=[['翠玉宝箱',50000,chest(0),1],['赤焰宝箱',200000,chest(1),4],['星耀宝箱',500000,chest(2),10]]
const amounts=[10,20,30,60,80,100,250,300,500,1000,2000]
const chances=[26.8,23.4,15.4,22.5,7.5,2.1,1.1,0.6,0.3,0.2,0.1]
export const boxValid=(index,count)=>!!boxes[index]&&[1,5].includes(count)
// 演示可重复：每个箱子单独取一档示例流水，合并为一条公屏消息，不修改金币或 PK 计分。
export function boxResult(index,count){
 if(!boxValid(index,count))return ''
 const total=[1,0,2,3,0].slice(0,count).reduce((sum,tier)=>sum+amounts[tier],0)
 return '，获得'+total*boxes[index][3]+'万流水'
}

function chest(i,active=false){return `<i aria-hidden="true" class="ri-box ri-box-${i}${active?' ri-open':''}"><i></i><b>✦</b></i>`}
const rules=`<h5>玩法说明</h5>
 <p>1、宝箱是平台提供的互动玩法，打开宝箱可直接送给主播不同数量的流水。</p>
 <p>2、严禁主播、公会长和用户以返现、返利等方式诱导消费。</p>
 <p>3、本玩法提供的奖励与苹果公司无关。</p>
 <p>4、平台严禁以盈利为目的的私下交易。</p>
 <h5>概率说明</h5><div class="ri-chart" tabindex="0" aria-label="左右滑动查看各宝箱概率"><table><thead><tr>${boxes.map(([name],i)=>'<th colspan="2">'+chest(i)+name+'</th>').join('')}</tr>
 <tr>${boxes.map(()=>'<th>流水（万）</th><th>占比（%）</th>').join('')}</tr></thead>
 <tbody>${amounts.map((v,k)=>'<tr>'+boxes.map(b=>'<td>'+v*b[3]+'</td><td>'+chances[k]+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`

export function boxPanel({host,gold,index,count,layer,error,cast=false}){
 const a=actions(cast), sel=boxes[index]
 const back=a(layer?'box-back':cast?'dismiss':'back')
 const mask='<button class="ri-mask" '+a(cast?'dismiss':'back')+' aria-label="收起面板"></button>'
 if(layer==='rules')return mask+reader('规则说明',rules,back)
 const tab=cast?'giftTab':'tab', pick=cast?'select':'pickGift'
 const tabbar=['趣味','推荐','互动','背包'].map((name,i)=>`<button ${a(tab,i)} aria-pressed="${i===2}">${name}</button>`).join('')
 const detail=sel?`<button class="ri-info" ${a('box-rules')}><b>礼物说明</b>主播随机获得流水，具体点击这里查看</button>
  <div class="ri-unit">${sel[0]}  价格：${sel[1]}  主播收益:0.00</div>`:''
 const grid=boxes.map(([name,cost],i)=>`<button ${a(pick,i)} aria-pressed="${i===index}">${chest(i,i===index)}${name}<strong>${cost/10000}w</strong>${i===index?'<span>×'+count+'</span>':''}</button>`).join('')
 const list=layer==='amount'?`<button class="ri-cover" ${back} aria-label="收起数量"></button><div class="ri-counts">${[1,5].map(v=>'<button '+a('box-count',v)+'>'+v+'</button>').join('')}</div>`:''
 return mask+`<section class="ri-gift" role="dialog" aria-label="互动礼物">
   <div class="ri-recipient">送给：${host}</div><nav>${tabbar}</nav><div class="ri-items j-scroll" data-gift-list="2">${grid}</div>
   ${detail}
   <div class="ri-warn" role="status">${error||''}</div>
   <footer><button ${a(cast?'refill':'room-refill')}><i class="fund-icon coin"></i> ${gold.toLocaleString('zh-CN')} 充值 〉</button>
    <button ${a('box-amount')} aria-label="赠送数量" aria-expanded="${layer==='amount'}">${count}</button>
    <button ${a(cast?'present':'give')}>赠送</button>${list}</footer>
  </section>`
}
