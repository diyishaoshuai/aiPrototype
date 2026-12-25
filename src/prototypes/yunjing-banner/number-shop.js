// 靓号只是本地样例，按商品类型 + 完整下标与背包关联。
const samples=[
  '666888','888999',
  '130','168','182','199','222','345','555','666','777','987',
  '1380','3614','4386','5752','6668','1234','8888','4321',
  '11660','12056','38000','45678','68888','76543','55555','36669',
  '102600','107248','135047','135514','138078','277787','326555','384715','654321','345678',
  '1338767','1370106','2057031','2330279','2436628','2583049','3095278','3741963','1366689','1466698','8888888','1234567'
]
export const numberGoods=samples.map(name=>[name,'靓',0,null])
const groups=[3,4,5,6,7]
function pattern(value){
  let same=0,run=0,step=0
  for(let j=1;j<value.length;j++){
    const diff=Number(value[j])-Number(value[j-1])
    same=diff===0?same+1:0
    run=Math.abs(diff)===1?(diff===step?run+1:1):0
    step=diff
    if(same>=2||run>=2)return {kind:same>=2?1:2,start:j-2}
  }
  return {kind:0}
}
const numbers=samples.map((name,id)=>({id,name,...pattern(name)}))
const tiers=[
  ['当日','1,000','7位普通靓号'],['当日','5,000','7位含顺子或豹子片段'],
  ['当日','10,000','7位完整顺子或豹子'],['当月','50,000','6位靓号'],
  ['当月','100,000','6位完整顺子或豹子'],['当月','200,000','5位靓号'],
  ['当月','300,000','5位完整顺子或豹子'],['当年','500,000','4位靓号'],['当年','1,000,000','3位靓号']
]

export function createNumberShop({S,api,A,G,I,E,view,face,empty,F,ok,field,dialog,shopFrame}){
 const {refresh,feedback:toast}=api
 const owner=()=>S.inv.find(id=>id[0]==='2')
 const canApply=(p,id)=>!S.inv.includes('2'+id)&&(p.mode===4||p.mode===2&&!owner())
 function rules(){
   const rows=tiers.map(([period,total,label],i)=>`<tr><td>${i+1}级</td><td>${period} ${total} 元</td><td>${label}</td></tr>`).join('')
   return view('规则说明',`<h3>一、什么是靓号</h3>靓号是特殊的账号 ID。达到对应充值条件后，可选择心仪的号码，领取成功后绑定当前账号。
     <h3>二、如何获得申请资格</h3>按对应周期累计充值，达到门槛可解锁该等级及以下的靓号。
     <table><thead><tr><th>等级</th><th>累计充值要求</th><th>可申请靓号</th></tr></thead><tbody>${rows}</tbody></table>
     顺子为连续递增或递减的数字，如 123、321。豹子为连续相同的数字，如 666。已解锁的最高资格不会随周期结束清空。
     <h3>三、如何申请</h3>浏览推荐靓号或按位数筛选，输入至少 3 位连续数字可搜索包含该片段的号码。点击号码预览，确认领取后以审核结果为准。已被占用或审核中的号码不可领取。
     <h3>四、升级与更换</h3>每个账号同时只能持有 1 个充值靓号。解锁更高等级后，可再次申请。新号发放成功后原号释放，申请未成功则保留原号。
     <h3>五、靓号回收</h3>连续 30 天未登录，充值靓号将被回收。等级资格保留，再次登录可重新领取。
     <h3>六、活动赠送靓号</h3>按对应活动规则发放，不占用充值靓号资格。`,{cls:'no-rules'})
 }
 function digits(n,q){
   const match=n.name.indexOf(q||'')
   const start=q&&match>=0?match:n.start
   if(start==null)return n.name
   const end=start+(q?.length||3)
   return n.name.slice(0,start)+'<em>'+n.name.slice(start,end)+'</em>'+n.name.slice(end)
 }
 function list(p){
   const len=p.lengthFilter||0,kind=p.kind||0,q=p.q||''
   const search=`<div class="no-search"><label>${I('search')}<input type="search" inputmode="numeric" maxlength="7" id="numberSearch" placeholder="请输入靓号" aria-label="请输入靓号" value="${E(q)}">${F('query:numberSearch','搜索')}</label>${F('rules','规则'+I('more'))}</div>`
   const filters=len?`<div class="no-filters">${['全部','豹子','顺子'].map((t,i)=>F('kind:'+i,t,i===kind?'on':'')).join('')}</div>`:''
   const body=(len?[len]:groups).map(size=>{
     const hits=numbers.filter(n=>n.name.length===size&&(!kind||kind===n.kind)&&n.name.includes(q))
     if(len)hits.sort((a,b)=>a.name.localeCompare(b.name))
     if(!hits.length)return ''
     const cards=hits.slice(0,len||q?hits.length:4).map(n=>{
       const held=owner()==='2'+n.id
       const status=held?'已领取':canApply(p,n.id)?'可领取':'未满足要求'
       return F('number:'+n.id,`<b><i>靓</i>${digits(n,q)}</b><small>${status}</small>`,canApply(p,n.id)?'eligible':'')
     }).join('')
     return (len?'':F('length:'+size,size+'位号'+I('more'),'no-all'))+'<div class="no-grid">'+cards+'</div>'
   }).join('')
   return search+filters+(body||empty('没有匹配的靓号'))
 }
 function preview(p){
   const item=numbers[p.preview],held=owner()==='2'+item.id
   const cta=held?ok('owned:2'+item.id,'已领取 · 去背包'):canApply(p,item.id)?ok('claimNo',p.mode===4?'再次申请':'领取'):
     '<button disabled>'+(owner()||p.mode===3?'再次申请':'未满足条件')+'</button>'
   return F('closeNo',I('close'),'no-return')+
     `<div class="no-preview"><h3>${item.name.length}位靓号 · 效果预览</h3><div>${face(S.avatar,16)}<span>${E(S.name)}<b>靓　${item.name}</b></span></div>
     <p>领取后永久保留，连续 30 天未登录将被收回。</p>${cta}</div>`
 }
 function draw(p){
   if(p.rules)return rules()
   const frame=shopFrame({key:'store',tab:2})
   const allowed=p.mode===4||p.mode===2&&!owner()
   const hint=allowed?(p.mode===4?'已升级，可重新申请靓号':'可申请 1 个靓号'):owner()||p.mode===3?'申请机会已使用，升级后可再次申请':'暂未达到靓号领取条件'
   const account=`<div class="no-account">${face(S.avatar,10.6)}<div><b>${E(S.name)}</b> <small>ID: 1098216</small><span>${hint}</span></div>${G('wallet','立即充值')}</div>`
   const nav=[0,...groups].map(i=>F('length:'+i,i?i+'位号':'推荐',i===(p.lengthFilter||0)?'on':'')).join('')
   const content=account+'<div class="no-groups">'+nav+'</div>'+list(p)
   const bottom=p.confirm?dialog('确认领取','<p>确定领取靓号 '+samples[p.preview]+' 吗？'+(owner()?'新号码发放成功后，原号码将被替换。':'')+'</p>'+F('cancelConfirm','取消')+F('confirmNo','确认')):''
   const sheet=p.preview==null?'':`<div class="ui-shade bottom">
     ${A('back','','','shop-dismiss','关闭预览')}<section class="shop-detail" role="dialog" aria-label="靓号预览">${preview(p)}</section></div>`
   return view('',content,{...frame,cls:'shop-ui number-shop',bottom:sheet+bottom})
 }
 function handle(p,op,n){
   const scroll=()=>document.querySelector('#screen .j-scroll')?.scrollTop||0
   let y=0
   switch(op){
    case 'length':p.lengthFilter=n;p.kind=0;break
    case 'kind':p.kind=n;break
    case 'query':{
      const q=field('numberSearch')
      if(q&&!/^\d{3,7}$/.test(q))return toast('请输入 3 至 7 位数字')
      p.q=q;break
    }
    case 'number':p.listY=y=scroll();p.preview=n;break
    case 'rules':
      if(!p.rules)p.listY=scroll()
      else y=p.listY
      p.rules=!p.rules;break
    case 'closeNo':p.preview=null;y=p.listY;break
    case 'cancelConfirm':p.confirm=false;y=scroll();break
    case 'claimNo':if(!canApply(p,p.preview))return;p.confirm=true;y=scroll();break
    case 'confirmNo':{
      if(!p.confirm||!numbers[p.preview]||!canApply(p,p.preview))return
      const id='2'+p.preview
      S.inv=S.inv.filter(code=>code[0]!=='2').concat(id)
      S.wear[2]=id
      p.confirm=false;p.mode=3;y=p.listY;toast('领取成功');break
    }
   }
   p.y=y||0
   refresh(false)
 }
 return {draw,handle}
}
