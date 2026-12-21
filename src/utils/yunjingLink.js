// Injected only after the deployment has verified the independent site.
const published = import.meta.env?.VITE_YUNJING_CODE
export function yunjingLink(reading = false, chapter = '', code = published) {
  if (!/^[0-9a-f]{32}$/.test(code || '')) return ''
  const url = new URL('/p/' + code + '/', 'https://prototypeview.filingservice.cn')
  if (reading) {
    url.searchParams.set('view', 'document')
    if (typeof chapter === 'string' && chapter !== 'document-home' &&
        /^[a-z][a-z0-9\p{L}-]{0,127}$/u.test(chapter)) url.searchParams.set('chapter', chapter)
  }
  return url.href
}
export function legacyYunjingLocation(route) {
  const {query, name, params} = route
  if (name === 'Dashboard' && query.project === 'yunjing') return yunjingLink()
  if (name !== 'Preview' || params.id !== 'yunjing-banner') return ''
  return yunjingLink(['document','compare'].includes(query.view), query.chapter)
}
