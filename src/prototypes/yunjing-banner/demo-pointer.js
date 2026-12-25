// 与直播间重构一致：移动 → 高亮停留 → 按压和波纹 → 执行 → 留出观察结果的时间。
// 只在自动演示期间显示。每次都使用当前画面中的真实控件，不缓存手机坐标。
export function createDemoPointer(node) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const translate = p => 'translate3d('+p.x+'px,'+p.y+'px,0)'
  let point, target, timer

  function release() {
    target?.classList.remove('pointer-target')
    target = null
    node.classList.remove('pressed')
  }

  function cancel() {
    clearTimeout(timer)
    release()
    node.hidden = true
    point = null
  }

  function locate(button) {
    if (!button?.isConnected || button.disabled || button.closest('[inert]')) return
    const r = button.getBoundingClientRect()
    // 大图、抽屉外层等控件的中心可能被其他按钮挡住。
    const samples = [[.5,.5],[.83,.7],[.7,.65],[.5,.24],[.5,.12]]
    for (const [u,v] of samples) {
      const x=Math.round(r.left+r.width*u), y=Math.round(r.top+r.height*v)
      if (button.contains(document.elementFromPoint(x,y))) return {x,y}
    }
  }

  function play(resolve, execute, interrupt, gesture) {
    clearTimeout(timer)
    let retries=0
    function aim() {
      release()
      const button=resolve()
      button?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
      const to=locate(button)
      if (!to) {
        if (++retries<=3) { timer=setTimeout(aim,120); return }
        cancel()
        return interrupt()
      }
      const from=point ?? {x:Math.max(15,to.x-65),y:Math.max(15,to.y-54)}
      const duration=530+Math.min(160,Math.hypot(to.x-from.x,to.y-from.y)*.14)
      node.hidden=false
      node.style.transitionDuration='0ms'
      node.style.transform=translate(from)
      node.getBoundingClientRect()
      node.style.transitionDuration=reduced.matches?'0ms':duration+'ms'
      node.style.transform=translate(to)
      point=to

      // 在缩放、滚动、重绘发生后重新瞄准，不能隔着弹窗推进旧步骤。
      const check=fn=>()=>{
        const spot=locate(resolve())
        if (!spot || spot.x!==to.x || spot.y!==to.y || resolve()!==button) return aim()
        fn()
      }
      timer=setTimeout(check(()=>{
        target=button
        target.classList.add('pointer-target')
        timer=setTimeout(check(()=>{
          node.dataset.gesture=gesture||'tap'
          node.classList.add('pressed')
          timer=setTimeout(check(()=>{
            release()
            execute()
          }),gesture==='hold'?580:gesture==='zoom'?390:310)
        }),240)
      }),reduced.matches?70:duration)
    }
    timer=setTimeout(aim,point?350:120)
  }
  return {play,cancel}
}
