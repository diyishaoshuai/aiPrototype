// 预览链接只记录原型登记过的页面和可重建的演示参数，不外传输入内容。
export function pagesOf(nodes = []) {
  return nodes.flatMap(node => [node, ...pagesOf(node.children)]).filter(node => node.url)
}

export function findPage(item, href) {
  const target = new URL(href, 'https://preview.invalid')
  return pagesOf(item.pageStructure).find(page => {
    const ref = new URL(page.url, target.origin)
    return ref.pathname === target.pathname && ref.hash === target.hash.split('?')[0]
  })
}

const validDay = day => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) &&
  new Date(day).toISOString().slice(0, 10) === day

export function previewState(item, input = {}) {
  const state = {}
  const pick = (key, values) => {
    if (values.includes(input[key])) state[key] = input[key]
  }
  const pages = pagesOf(item.pageStructure)
  if (pages.length) pick('page', pages.map(p => p.id))
  switch (item._id) {
    case 'live-pk-link':
      pick('edition', ['standard', 'yunlu', 'ranlive'])
      if (typeof input.scene === 'string' && /^[a-z-]{1,36}$/.test(input.scene)) {
        state.scene = input.scene
        if (/^[1-9]\d?$/.test(input.step)) state.step = String(input.step)
        if (input.scene === 'layouts' && /^[3-9]$/.test(input.seats)) state.seats = String(input.seats)
      }
      break
    case 'admin-overview':
      pick('range', ['1', '7', '30', 'date'])
      pick('channel', ['all', '0', '1', '2'])
      if (state.range === 'date' && validDay(input.date)) state.date = input.date
      break
    case 'activity-statistics':
      pick('table', ['user', 'anchor'])
      pick('game', ['极速弯道', '云虚宝箓', '星核远征', '全部玩法'])
      if (state.table === 'user') pick('mode', ['按用户统计', '按礼物统计'])
      break
    case 'feedback-prototype':
      pick('screen', ['admin', 'form', 'settings', 'records', 'messages', 'system'])
      break
  }
  return state
}

export function frameSource(item, input) {
  const { page, ...params } = previewState(item, input)
  const pages = pagesOf(item.pageStructure)
  const base = pages.find(p => p.id === page)?.url || pages[0]?.url || item.filePath
  const url = new URL(base, 'https://preview.invalid')
  if (item._id === 'activity-statistics') params.hub = '1'
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url.pathname + url.search + url.hash
}

export function sharePath(item, input, documentOpen = false, chapter = '') {
  const params = new URLSearchParams({ shared: 'true' })
  if (documentOpen && item.requirementsDocument) {
    params.set('view', 'document')
    if (chapter && chapter !== 'document-home') params.set('chapter', chapter)
  }
  for (const [key, value] of Object.entries(previewState(item, input))) params.set(key, value)
  return '/preview/' + encodeURIComponent(item._id) + '?' + params
}

export function previewSize(type, width, height, zoom, minimum = {}, contentHeight = 0) {
  const phone = type === 'phone'
  const w = phone ? 390 : Math.max(width, minimum.width || (type === 'client' ? 1280 : 1100))
  const h = phone ? 844 : Math.max(height, minimum.height || 640, contentHeight)
  const fit = Math.min(width / w, height / h, 1)
  const scale = zoom || fit
  return { w, h, scale, width: Math.round(w * scale), height: Math.round(h * scale) }
}
