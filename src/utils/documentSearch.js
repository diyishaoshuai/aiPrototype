export function searchSections(sections, query) {
  const key = query.trim().toLowerCase()
  if (!key) return []
  const results = []
  for (const section of sections) {
    const titleMatch = section.label.toLowerCase().includes(key)
    const text = section.text
    const index = text.toLowerCase().indexOf(key)
    if (!titleMatch && index === -1) continue
    const start = Math.max(0, index - 18)
    const end = Math.min(text.length, start + Math.max(62, key.length + 26))
    const snippet = (start ? '…' : '') + text.slice(start,end) + (end < text.length ? '…' : '')
    results.push({ id:section.id, titleMatch, title:splitMatch(section.label,key), snippet:splitMatch(snippet,key) })
  }
  return results.sort((a,b) => Number(b.titleMatch) - Number(a.titleMatch))
}

function splitMatch(text, key) {
  const start = text.toLowerCase().indexOf(key)
  if (start === -1) return [text,'','']
  return [text.slice(0,start), text.slice(start,start+key.length), text.slice(start+key.length)]
}

// Highlight only text nodes. Never put the search string in HTML or a selector.
export function highlightSection(container, id, query) {
  const key = query.trim().toLowerCase()
  if (!container || !key) return null
  let active = false, first
  for (const block of container.children) {
    if (block.matches('h2,h3')) active = block.id === id
    if (!active || block.matches('figure')) continue
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walker.nextNode()) nodes.push(walker.currentNode)
    for (const node of nodes) {
      if (node.parentElement.closest('svg, .prd-chapter-scope')) continue
      const text = node.data
      const lower = text.toLowerCase()
      let at = lower.indexOf(key), offset = 0
      if (at < 0) continue
      const fragment = document.createDocumentFragment()
      while (at !== -1) {
        const mark = document.createElement('mark')
        mark.className = 'prd-match'
        mark.textContent = text.slice(at, at + key.length)
        if (!first) first = mark
        fragment.append(text.slice(offset,at),mark)
        offset = at + key.length
        at = lower.indexOf(key, offset)
      }
      fragment.append(text.slice(offset))
      node.replaceWith(fragment)
    }
  }
  return first
}

export function clearHighlights(container) {
  if (!container) return
  for (const mark of container.querySelectorAll('mark.prd-match')) {
    const parent = mark.parentNode
    mark.replaceWith(mark.textContent)
    parent.normalize()
  }
}
