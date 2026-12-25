function liveRibbon(i){
 const [title,sub,key,style,art]=[
   ['万粉达人<br>挑战赛','人气榜单 · 等你登顶','event','challenge','🏆'],
   ['邀请有奖','','invite','invitation','🎁'],
   ['主播规范','','penalty','rules','📖'],
   ['人气榜单','','ranking','challenge','🏅'],
   ['文明公约','','covenant','rules','🛡️'],
   ['安全直播','','safety','invitation','🛡️']
 ][i]
 if(i<3)return `<button data-to="${key}"${i===0?' data-arg="challenge"':''} class="yt-slide wave-${style} art-${style}" aria-label="${title.replace('<br>','')}"></button>`
 return `<button data-to="${key}"${i===0?' data-arg="challenge"':''} class="yt-slide wave-${style}"><strong>${title}</strong>${sub?`<small>${sub}</small>`:''}<i aria-hidden="true">${art}</i></button>`
}
export function createHome({A,G,I,people,count,pic,face}){
 const sets=[[0,1,2,3,4,5,6,7,9],[4,7,2,3],[1,5,9,0,6,3],[3,2,6,4],[9,7,6,4]]
 const inDuel=i=>sets[1].includes(i)
 function bar(k,unread){
   const items=[['home','home','首页'],['feed','spark','动态'],['ready'],['messages','msg','消息'],['me','me','我的']]
   return `<nav class="j-bottom" aria-label="主导航">${items.map(([key,icon,label])=>{
     if(key==='ready')return A('broadcast',`<span aria-label="开播">${I('plus')}</span>`,key,'wave-add')
     return A('switch-tab',I(icon)+label+(key==='messages'&&unread?`<i>${unread}</i>`:''),key,k===key?'on':'')
   }).join('')}</nav>`
 }
 function header(active){
   return `<div class="j-hometop">
     ${G('search',I('search')+'<span>搜索主播、ID 或靓号</span>')}
     ${G('hourRank','小时榜')}
     ${A('broadcast','开播','ready')}
   </div><div class="j-channels">${['热门','PK','颜值','舞蹈','新人'].map((n,i)=>A('live-channel',n,i,i===active?'on':'')).join('')}</div>`
 }
 function cards(list,feature=false,pk=false,compact=false){
   return `<div class="yt-grid${compact?' yt-mini':''}">${list.map((i,j)=>{
     const [name,,level,city]=people[i],large=feature&&!j
     const inPK=inDuel(i)
     const badge=large?'<b class="wave-corner">热门推荐</b>':inPK?'<b class="wave-corner pk">PK</b>':compact&&!j?'<b class="yt-top">♛</b>':''
     return A('room',`${pic(i)}${badge}
       <span class="yt-info">
        ${compact?'':`<span><b class="yt-level ${level>15?'high':''}"><i>✦</i>${level}</b>${city}市${!large&&!pk&&i<4?'<em>热门卡</em>':''}</span>`}
        <span><strong>${name}</strong>${large?`<b class="wave-by">${face(5,9)}${people[5][0]} 推荐</b>`:''}<small>${compact||large?'':'<i class="online-bars" aria-hidden="true"></i>'}${count(i)}</small></span>
       </span>`,i,'yt-host'+(large?' wave-large':''))
   }).join('')}</div>`
 }
 return {bar,header,cards,sets,inDuel,compact:list=>cards(list,false,false,true)}
}

export function promoGrid(){
  return `<div class="yt-promo">${[[0,3,5],[1,3,4],[2,4,5]].map(slides=>`<div class="yt-slot">
    <div class="yt-strip">${slides.map(liveRibbon).join('')}</div>
    <div class="yt-dots" aria-hidden="true"><i class="picked"></i><i></i><i></i></div>
  </div>`).join('')}</div>`
}

export function connectPromos(p){
  p.slides??=[0,0,0]
  document.querySelectorAll('.yt-strip').forEach((strip,i)=>{
    const dots=strip.nextElementSibling.children
    const mark=()=>{
      for(let j=0;j<dots.length;j++)dots[j].classList.toggle('picked',j===p.slides[i])
    }
    strip.scrollLeft=strip.clientWidth*p.slides[i]
    mark()
    // 触屏和触控板使用原生横向吸附。桌面鼠标拖动后不再触发横幅跳转。
    let start,dragged=false
    strip.onpointerdown=e=>{
      if(e.pointerType!=='mouse'||e.button!==0)return
      dragged=false
      start={x:e.clientX,page:p.slides[i]}
    }
    strip.onpointermove=e=>{
      if(!start||!(e.buttons&1))return
      const dx=e.clientX-start.x
      if(!dragged&&Math.abs(dx)<5)return
      if(!dragged)strip.setPointerCapture(e.pointerId)
      dragged=true
      strip.style.scrollSnapType='none'
      strip.scrollLeft=start.page*strip.clientWidth-dx
    }
    strip.onpointerleave=()=>{if(!dragged)start=null}
    strip.onpointerup=strip.onpointercancel=e=>{
      if(start&&dragged){
        const dx=start.x-e.clientX
        const step=e.type==='pointerup'&&Math.abs(dx)>22?Math.sign(dx):0
        p.slides[i]=Math.min(dots.length-1,Math.max(0,start.page+step))
        strip.style.scrollSnapType=''
        strip.scrollLeft=p.slides[i]*strip.clientWidth
        mark()
      }
      start=null
    }
    strip.addEventListener('click',e=>{
      if(dragged&&e.detail){e.preventDefault();e.stopPropagation()}
      dragged=false
    },true)
    strip.onscroll=()=>{
      if(!strip.clientWidth)return
      p.slides[i]=Math.round(strip.scrollLeft/strip.clientWidth)
      mark()
    }
  })
}
