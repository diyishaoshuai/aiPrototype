// 公会长中心。流水来自礼物明细，积分和两类收益是独立示例，不从面值推算分成。
export function guildCenter(ctx,p,{days,weekSize,dateNow,sample,metrics,record,dialog,detail}){
 const {S,A,G,I,E,view,block:B,label:L,para:P,empty,person,face,people,num,uid}=ctx
 const guild=S.guild,{members,pending,sent,receipts}=guild
 const F=(key,label,cls='')=>A('flow',label,key,cls)
 const tab=(n,name)=>A('tab',name,n)
 const tools=[['people','主播管理',2],['doc','入会审核',4],['settings','比例调整',5]]
 const page=(title,body,opts={})=>view(title,body,{cls:'studio-ui gc',...opts})
 const name=i=>i===-1?S.name:people[i][0], id=i=>i===-1?'1098216':uid(i)
 const member=(i,subtitle,btn)=>i===-1?'<div class="j-person">'+G('mine',face(S.avatar)+'<span><b>'+E(S.name)+'</b><small>'+subtitle+'</small></span>')+btn+'</div>':person(i,subtitle,btn)
 const action=(i,ratio)=>F((ratio?'ratio:':'unbind:')+i,ratio?'修改':'解绑','gc-edit')
 const find='<div class="u-find">'+sample('dataQuery','请输入昵称 / ID / 靓号',p.q)+'</div>'
 const t=p.tab
 const home=tab(0,'‹ 返回公会中心')
 if(t===2||t===5){
   const peopleHere=[-1,...members].filter(i=>(name(i)+id(i)).includes(p.q||''))
   const list=peopleHere.map(i=>member(i,'ID: '+id(i)+(t===5?'　推荐: '+(guild.ratios?.[i]??100)+'%':''),i===-1&&t===2?'公会长':action(i,t===5))).join('')
   const pop=p.edit==null?'':dialog(t===5?'推荐礼物分成比例':'解绑主播',
    (t===5?'<p>单位（%）</p><input id="gc-ratio" type="number" min="0" max="100" placeholder="请输入比例" aria-label="推荐礼物分成比例">':P('确定要将「'+E(name(p.edit))+'」从公会解绑吗？'))+
    '<div class="gc-buttons">'+F('gcCancel','取消')+F('gcConfirm','确认','j-btn')+'</div>')
   return page(t===2?'主播管理':'比例调整',find+(list?B(list):empty('未找到主播'))+pop,{right:home})
 }
 if(t===4)return page('入会审核',(pending.length?B(pending.map(i=>person(i,'申请加入 · ID: '+uid(i),F('reject:'+i,'拒绝')+F('accept:'+i,'同意','j-follow'))).join('')):empty('暂无待审核申请'))+
   (guild.reviewed?.length?L('处理记录')+B(guild.reviewed.map(([i,result])=>person(i,result)).join('')):''),{right:home,bottom:P('提示：48 小时后将无法进行确认')})
 if(t===3)return page('邀请加入',ctx.link('memberFind')+([...sent].map(i=>person(i,'已邀请')).join('')||P('暂无已发送的邀请')),{right:home})
 const ranges=['今日','本周','上周','本月']
 const bounds=[[0,1],[0,weekSize],[weekSize,weekSize+7],[0,dateNow.getUTCDate()]]
 const range=p.period??0
 const dayRows=i=>receipts.flatMap(({rows},j)=>i?days[(i+j)%days.length].rows:rows)
 const history=days.map((day,i)=>{
   const rows=dayRows(i),sum=n=>rows.reduce((s,r)=>s+(r.category===n?r.amount:0),0)
   return {date:new Date(dateNow-i*86400000).toISOString().slice(0,10),rows,
     values:[sum(0),sum(1),i?(receipts.length?day.points:0):receipts.reduce((s,r,j)=>s+11000+j*1000,0),rows.length?68+i:0,rows.length?110+i:0,receipts.length]}
 })
 const labels=['趣味流水','推荐流水','主播积分','公会长趣味收益','公会长推荐收益','有效人数']
 const grid=(rows)=>metrics(labels.map((label,i)=>[label,num(i===5?(rows.length?receipts.length:0):rows.reduce((s,d)=>s+d.values[i],0))]))
 if(t===1){
   const [start,end]=bounds[range]
   const from=p.from??history[end-1].date,to=p.to??history[start].date
   const dates=[['from',from,'开始日期'],['to',to,'结束日期']].map(([key,val,title])=>'<input type="date" id="gc-'+key+'" aria-label="'+title+'" value="'+val+'" max="'+history[0].date+'">').join(' 至 ')
   const rows=history.filter(d=>d.date>=from&&d.date<=to)
   const body=rows.map(d=>B('<h3>'+d.date+F('recommend:'+d.date,p.expand===d.date?'收起详情':'推荐详情 ›')+'</h3>'+grid([d])+(p.expand===d.date?(d.rows.length?detail(d.rows.filter(r=>r.category===1)):P('暂无推荐礼物')):''),'gc-summary')).join('')
   return page('数据详情','<div class="gc-dates">'+dates+F('gcDates','查询')+'</div>'+(body||empty('该时段暂无数据')),{right:home})
 }
 const cards=receipts.map(({host,rows},j)=>{
   const [fun,rec]=[0,1].map(k=>rows.reduce((s,r)=>s+(r.category===k?r.amount:0),0))
   return B(person(host,'ID: '+uid(host),G('earnings',(j+1)*12+' 分钟 ›','guild:'+host))+
     '<div class="gc-data">'+[['今日趣味',fun],['今日推荐',rec],['总流水',fun+rec],['总积分',11000+j*1000]].map(([k,n])=>record(k,'',num(n))).join('')+'</div>','gc-host')
 }).join('')
 const picker='<select id="gc-range" aria-label="公会数据周期">'+ranges.map((label,i)=>'<option value="'+i+'" '+(range===i?'selected':'')+'>'+label+'数据</option>').join('')+'</select>'
 return page('公会中心',
   '<div class="gc-brand">'+face(S.avatar,13)+'<span><b>'+E(S.guildName)+'</b><small>ID: '+E(S.guildId)+'</small>昨日趣味总流水：'+num(history[1].values[0])+'</span>'+I('medal')+'</div>'+
   B('<h3>'+picker+tab(1,'数据详情 ›')+'</h3>'+grid(history.slice(...bounds[range])),'gc-summary')+
   B('<h3>基础功能</h3><div class="u-menu">'+tools.map(([ic,title,i])=>tab(i,I(ic)+title)).join('')+'</div>','gc-summary')+
   '<div class="gc-today"><b>今日数据 ('+receipts.length+' / '+(members.length+1)+')</b>　开播人数 / 公会总人数</div>'+
   (cards||P('今日暂无开播记录'))+'<div class="gc-buttons">'+tab(3,'邀请加入')+F('board','公会公告')+'</div>')
}
