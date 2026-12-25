// 大图只保留照片和黑底，操作菜单与缩放不进入页面历史栈。
export function pictureView(id,frame){
 const aspect=({0:'862/1825',mic:'356/228',night:'107/106',alley:'107/106',lake:'107/106'})[id]||'1'
 return `<div class="photo-view">
  <button type="button" class="photo-surface" data-action="back" aria-label="关闭大图">
    <span class="j-photo-full" style="aspect-ratio:${aspect}">${frame(id)}</span>
  </button>
  <div class="photo-options" role="dialog" aria-label="照片操作" hidden>
   <button class="photo-shade" data-action="photo-cancel" aria-label="收起菜单"></button>
   <div><button data-action="photo-save">保存照片</button><button data-action="photo-cancel">取消</button></div>
  </div>
 </div>`
}

const tapDelay=300, holdDelay=550, slop=10
const clamp=(value,limit)=>Math.max(-limit,Math.min(limit,value))

export function bindPicture(root,feedback,onGesture){
 let surface,image,menu,press,hold,close,previous
 let zoom=1,x=0,y=0
 function reset(){
   clearTimeout(close);clearTimeout(hold)
   press=previous=null
 }
 function fit(){
   if(!surface?.isConnected)return
   x=clamp(x,Math.max(0,(image.offsetWidth*zoom-surface.clientWidth)/2))
   y=clamp(y,Math.max(0,(image.offsetHeight*zoom-surface.clientHeight)/2))
   image.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+zoom+')'
 }
 const observer=new ResizeObserver(fit)
 function mount(){
   reset()
   observer.disconnect()
   surface=root.querySelector('.photo-surface')
   image=surface?.querySelector('.j-photo-full')
   menu=root.querySelector('.photo-options')
   zoom=1;x=y=0
   if(surface)observer.observe(surface)
 }
 function command(op,point){
   if(!surface?.isConnected)return
   reset()
   surface.classList.remove('panning')
   if(op==='zoom'){
     const rect=surface.getBoundingClientRect()
     zoom=zoom===1?2.2:1
     x=point?(rect.left+rect.width/2-point.x)*(zoom-1):0
     y=point?(rect.top+rect.height/2-point.y)*(zoom-1):0
     surface.classList.toggle('zoomed',zoom!==1)
     fit()
     return
   }
   menu.hidden=op!=='hold'
   surface.inert=!menu.hidden
   if(!menu.hidden)menu.querySelector('[data-action=photo-save]').focus({preventScroll:true})
   else surface.focus({preventScroll:true})
   if(op==='save')feedback('模拟保存成功，未写入相册')
 }
 function gesture(op,point){
   if(!onGesture(op,point))command(op,point)
 }
 const point=e=>({x:e.clientX,y:e.clientY})
 const distance=(e,p)=>Math.hypot(e.clientX-p.x,e.clientY-p.y)
 const inside=e=>surface?.contains(e.target)
 const cancel=()=>{
   reset()
   surface?.classList.remove('panning')
 }
 // 长按后菜单会出现在手指下面，拦截这次触摸生成的兼容 click，避免松手即点中遮罩或保存。
 root.addEventListener('touchstart',e=>{
   if(inside(e)&&e.cancelable)e.preventDefault()
 },{passive:false})
 root.addEventListener('pointerdown',e=>{
   if(!inside(e)||!menu.hidden)return
   if(!e.isPrimary||e.button!==0){cancel();return}
   clearTimeout(close)
   const photo=image.contains(e.target)
   const twice=photo&&previous&&distance(e,previous)<28&&e.timeStamp-previous.time<=tapDelay
   previous=null
   press={...point(e),id:e.pointerId,x0:x,y0:y,photo,twice}
   surface.setPointerCapture(e.pointerId)
   if(photo)hold=setTimeout(()=>gesture('hold'),holdDelay)
 })
 root.addEventListener('pointermove',e=>{
   if(e.pointerId!==press?.id)return
   if(!press.moved&&distance(e,press)<slop)return
   press.moved=true
   clearTimeout(hold)
   if(zoom===1||!press.photo)return
   surface.classList.add('panning')
   x=press.x0+e.clientX-press.x
   y=press.y0+e.clientY-press.y
   fit()
 })
 root.addEventListener('pointerup',e=>{
   if(e.pointerId!==press?.id)return
   const down=press
   cancel()
   if(down.moved||distance(e,down)>=slop)return
   if(down.twice)return gesture('zoom',down)
   if(down.photo)previous={...point(e),time:e.timeStamp}
   const target=surface
   close=setTimeout(()=>{
     previous=null
     // 引导模式匹配一步后会自行执行 click()；不能嵌套调用同一按钮的 click()。
     if(target.isConnected&&menu.hidden)target.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))
   },down.photo?tapDelay:0)
 })
 for(const event of ['pointercancel','lostpointercapture']){
   root.addEventListener(event,e=>{if(e.pointerId===press?.id)cancel()})
 }
 // 系统 click 紧跟 pointerup，必须在演示引导之前拦截，键盘与脚本点击仍然可用。
 root.addEventListener('click',e=>{
   if(inside(e)&&e.detail){
     e.preventDefault()
     e.stopImmediatePropagation()
   }
 },true)
 root.addEventListener('contextmenu',e=>{if(inside(e))e.preventDefault()})
 window.addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',cancel)
 return {mount,command,get options(){return !!menu&&!menu.hidden}}
}
