// 只按字面量高亮；用户输入不作为 HTML 或正则表达式执行。
export function searchHits(text, query) {
  const terms = [...new Set(query.trim().split(/\s+/).filter(Boolean))]
  if (!terms.length) return [text]
  const pattern = terms.sort((a,b) => b.length - a.length)
    .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  return text.split(new RegExp('(' + pattern + ')', 'gi'))
}
