const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

export function walkthroughCue(action, state) {
  const [who, op, label] = action
  if (who === 'advance') return op || '推进倒计时'
  if (who === 'batch') return label || '切换演示状态'
  if (op === 'away-demo') return 0 in state.away ? '恢复主播 A' : '模拟主播 A 暂离'
  return ''
}

export function createWalkthroughPointer(node) {
  let point = null
  let target = null
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const transform = p => 'translate3d(' + p.x + 'px,' + p.y + 'px,0)'

  function clearTarget() {
    target?.classList.remove('pointer-target')
    target = null
    node.classList.remove('pressed')
  }

  function hide(reset = false) {
    clearTarget()
    node.hidden = true
    if (reset) point = null
  }

  async function click(button, current) {
    if (!button || !current()) return
    button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    const r = button.getBoundingClientRect()
    const to = { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
    const from = point ?? { x: Math.max(15, to.x - 65), y: Math.max(15, to.y - 54) }
    const duration = 530 + Math.min(160, Math.hypot(to.x - from.x, to.y - from.y) * .14)
    node.hidden = false
    node.style.transitionDuration = '0ms'
    node.style.transform = transform(from)
    // Commit the start position so the first movement animates, not just later ones.
    node.getBoundingClientRect()
    node.style.transitionDuration = reduced.matches ? '0ms' : duration + 'ms'
    node.style.transform = transform(to)
    point = to
    await wait(reduced.matches ? 70 : duration)
    if (!current()) return
    target = button
    target.classList.add('pointer-target')
    await wait(240)
    if (!current()) return
    node.classList.add('pressed')
    await wait(310)
    if (!current()) return
    clearTarget()
  }

  return { click, hide }
}
