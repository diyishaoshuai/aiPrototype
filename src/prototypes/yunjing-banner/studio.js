// 主播工具：仅编辑本次演示数据，草稿留在当前面板，关闭不写入。
export const studioBases = {
  hostCard:'ready', giftMenu:'ready', giftEntry:'ready',
  coHost:'host', audioFx:'host', hostGifts:'host'
}
export function createStudio({api,S,A,G,I,E,uid,ids,people,gifts,face,pic,person,input,tabs,block,big,para,empty}) {
 const {go,back,refresh,feedback:toast}=api
 Object.assign(S,{
   studioCard:{show:false,height:S.traits.height,weight:S.traits.weight,talent:''},
   menuItems:[],menuOn:false,mirror:false,voice:0,template:0,touch:0,quality:0
 })
 const choices=gifts.slice(0,3).flat()
 const invoke=(op,txt,cls='',label='')=>A('studio',txt,op,cls,label)
 const save=(op,txt='保存')=>big('studio',txt,op)
 const wrapBox=html=>block(html,'studio-box')
 const read=id=>document.getElementById(id).value.trim()
 const effects=[
   ['美颜模板','template',['原图','自然','清新','明艳']],
   ['美颜','touch',['关闭','轻柔','细腻','柔光']],
   ['画质调整','quality',['原图','明亮','对比','鲜明']],
   ['滤镜','filter',['原图','清透','暖阳','柔雾']]
 ]
 function look(){
   return [
    ['','saturate(1.08)','brightness(1.08) saturate(.92)','saturate(1.25) contrast(1.06)'][S.template],
    ['','brightness(1.03)','brightness(1.06) contrast(.96)','contrast(.86) brightness(1.16)'][S.touch],
    ['','brightness(1.12)','contrast(1.2)','saturate(1.2)'][S.quality],
    ['','saturate(.85) brightness(1.1)','sepia(.4)','contrast(.83) brightness(1.16)'][S.filter]
   ].filter(Boolean).join(' ')||'none'
 }
 function frame(){
   return `style="--host-look:${look()}" class="ready-bg${S.flip?' mirror':''}"`
 }
 function beauty(p){
   const [,key,names]=effects[p.tab]
   return wrapBox(`<div class="j-filter" style="filter:${look()}">${pic(S.cover)}</div>`+
    tabs(effects.map(t=>t[0]),p.tab)+tabs(names,S[key],'studio-look')+
    `<div class="studio-pair">${invoke('reset','重置')}${big('back','完成')}</div>`)
 }
 function card(p){
   const d=p.draft??={...S.studioCard}
   const field=(k,label,unit,max)=>`<label class="studio-field"><b>${label}</b>${input('studio-'+k,'请输入'+label,d[k],'text',max)}<small>${unit}</small></label>`
   return wrapBox(invoke('cardSwitch','<span>展示主播资料</span><i class="j-switch '+(d.show?'on':'')+'"></i>','j-row')+
    para('开启后将在公屏展示你的资料卡。')+field('height','身高','cm',3)+field('weight','体重','kg',3)+field('talent','才艺','',20)+save('saveCard'))
 }
 function menu(){
   const rows=S.menuItems.map(({gift,title},i)=>{
     const [name,,symbol]=choices[gift]
     return `<div class="studio-row"><i>${symbol}</i><div><b>${E(title)}</b><small>${name}</small></div>${invoke('edit:'+i,'编辑')}${invoke('delete:'+i,'移除')}</div>`
   }).join('')
   return wrapBox(invoke('newItem',I('plus')+'添加礼物','studio-add')+
     (rows||para('暂无内容，添加礼物后即可开启菜单。'))+
     save('toggleMenu',S.menuOn?'关闭礼物菜单':'开启礼物菜单'))
 }

 function editor(p){
   const item=S.menuItems[p.arg]
   const selector='<select aria-label="关联礼物" id="studioGift"><option value="">请选择关联礼物</option>'+
    choices.map(([name,,symbol],i)=>`<option value="${i}" ${item?.gift===i?'selected':''}>${symbol} ${name}</option>`).join('')+'</select>'
   return wrapBox('<label class="studio-field"><b>关联礼物</b>'+selector+'</label>'+
    '<label class="studio-field"><b>菜单名称</b>'+input('studioTitle','请输入名称',item?.title||'','text',24)+'</label>'+
    para('仅支持中文或英文字母，最多 6 个字。')+save('saveItem'))
 }
 function linkPanel(p){
   if(p.invited!=null)return wrapBox(`<div class="studio-wait">${face(p.invited,19)}<b>${people[p.invited][0]}</b><span>等待对方接受连线邀请…</span></div>`)
   const q=p.q||''
   const rows=ids.filter(i=>i!==9&&i!==8&&(p.tab||S.follow.has(i))&&
     (people[i][0].includes(q)||uid(i).includes(q)))
   return wrapBox('<div class="u-find">'+input('coSearch','请输入昵称或 ID',q,'search')+A('flow','搜索','query:coSearch')+'</div>'+
    tabs(['关注','推荐列表'],p.tab)+(rows.map(i=>person(i,'ID：'+uid(i),invoke('invite:'+i,'邀请','j-follow'))).join('')||empty('暂无可邀请的主播')))
 }
 function sheet(p,wrap){
   switch(p.key){
    case 'hostCard':return wrap(card(p))
    case 'giftMenu':return wrap(menu())
    case 'giftEntry':return wrap(editor(p),p.arg===''?'添加礼物':'编辑礼物')
    case 'beauty':return wrap(beauty(p))
    case 'coHost':return wrap(linkPanel(p))
    case 'hostGifts':return wrap(wrapBox((api.base.session?.received||[]).slice(-3).map(msg=>para(E(msg))).join('')+tabs(['趣味','推荐','互动'],p.tab)+
      '<div class="j-gifts j-scroll" data-gift-list="'+p.tab+'">'+gifts[p.tab].map(([name,price,symbol])=>`<div><i>${symbol}</i>${name}<small>${price.toLocaleString('zh-CN')} 金币</small></div>`).join('')+'</div>'+
      G('giftMenu','管理礼物菜单'+I('more'))))
    case 'audioFx':return wrap(wrapBox(para('选择人声效果，仅演示选中状态。')+tabs(['原声','音乐厅','录音棚','回声'],S.voice,'studio-voice')+big('back','完成')))
   }
 }

 function control(p,arg){
   const [op,index]=arg.split(':')
   const i=Number(index)
   switch(op){
    case 'cardSwitch':p.draft.show=!p.draft.show;break
    case 'saveCard':{
     const {height,weight,talent,show}=p.draft
     if([height,weight].some(v=>v&&(!/^\d+$/.test(v)||!+v)))return toast('身高和体重请填写正整数')
     if(show&&!height&&!weight&&!talent)return toast('请先完善主播资料')
     S.studioCard={height,weight,talent,show}
     back({completed:true});return toast('资料卡已保存')
    }
    case 'newItem':return go('giftEntry')
    case 'edit':return go('giftEntry',i)
    case 'saveItem':{
     const gift=read('studioGift'),title=read('studioTitle')
     if(!gift)return toast('请选择关联礼物')
     if(!/^[\p{Script=Han}a-zA-Z]{1,6}$/u.test(title))return toast('请输入 1 至 6 个中文或英文字母')
     const entry={gift:Number(gift),title}
     if(p.arg===''||!S.menuItems[p.arg])S.menuItems.push(entry)
     else S.menuItems[p.arg]=entry
     return api.finishFlow('giftMenu',[])
    }
    case 'delete':
     S.menuItems.splice(i,1)
     if(!S.menuItems.length)S.menuOn=false
     break
    case 'toggleMenu':
     if(!S.menuItems.length)return toast('请先添加礼物')
     S.menuOn=!S.menuOn
     back({completed:true});return toast(S.menuOn?'礼物菜单已开启':'礼物菜单已关闭')
    case 'reset':for(const [,key] of effects)S[key]=0;break
    case 'invite':p.invited=i;p.y=0;break
    case 'declined':delete p.invited;toast('对方已拒绝连线');break
    case 'accepted':
     if(p.invited==null)return
     S.opponent=p.invited
     return api.sameRoom('linked')
   }
   refresh(false)
 }

 function panel(){
   const opt=(key,icon,title,on=false)=>A('toggle','<i>'+I(icon)+'</i>'+title,key,on?'studio-lit':'')
   const tool=(key,icon,title)=>A('nav','<i>'+I(icon)+'</i>'+title,key)
   return block([
     opt('mute','mic','麦克风:'+(S.mute?'关':'开')),tool('manage','people','直播管理'),
     tool('audioFx','soundfx','音效'),tool('beauty','spark','美颜'),
     opt('flip','refresh','翻转',S.flip),opt('mirror','mirror','镜像',S.mirror),
     tool('giftMenu','gift','礼物菜单'),tool('roomMail','msg','私信'),
     tool('effects','star','特效'),opt('sound','sound','声音:'+(S.sound?'开':'关')),
     opt('vibrate','shake','震动:'+(S.vibrate?'开':'关')),tool('font','font','字体大小'),
     tool('share','share','分享')
   ].join(''),'j-tiles studio-tiles')
 }
 function publicCard(){
   const card=S.studioCard
   const detail=[card.height&&card.height+' cm',card.weight&&card.weight+' kg',card.talent].filter(Boolean)
   return card.show?'<div class="studio-public">'+I('badge')+E(detail.join(' · '))+'</div>':''
 }
 function menuChip(){
   return S.menuOn?A('nav',I('gift')+'礼物菜单','giftMenu','studio-chip'):''
 }
 return {panel,control,sheet,frame,look,publicCard,menuChip,
   changeLook:(tab,n)=>{S[effects[tab][1]]=n}}
}
