export const officialOrigin = 'https://prototype.filingservice.cn'
export const collectionPath = '/dashboard?shared=true'

// 链接使用稳定的项目标识；中文展示名与原型登记表中的 projects 对应。
export const projects = [
  { id: 'yunlu', name: '云麓' },
  { id: 'ranlive', name: '燃Live' },
  { id: 'xingqu', name: '星趣' },
  { id: 'whale', name: '鲸鱼Live' },
  { id: 'yunjing', name: '云鲸' },
  { id: 'common', name: '通用' }
]

export function localPreview(hostname) {
  return ['127.0.0.1', 'localhost', '[::1]'].includes(hostname)
}

export function projectPath(project) {
  return collectionPath + '&project=' + encodeURIComponent(project.id)
}

export function projectItems(items, project) {
  return items.filter(item => item.projects?.includes(project.name))
    .map(item => ({ ...item, projects: [project.name] }))
}

// 这是静态站的展示范围，并非访问权限。无效项目不能降级成完整首页。
export function portfolioContext(query, hostname) {
  if (Object.hasOwn(query, 'project')) {
    const project = projects.find(item => item.id === query.project)
    if (!project) return { shared: true, organizing: false, invalidProject: true, back: '', params: {} }
    const params = { shared: 'true', from: 'portfolio', project: project.id }
    return { shared: true, organizing: false, project, back: projectPath(project), params }
  }
  if (query.shared === 'true') {
    const collection = query.from === 'portfolio'
    return {
      shared: true, organizing: false, back: collection ? collectionPath : '',
      params: collection ? { shared: 'true', from: 'portfolio' } : { shared: 'true' }
    }
  }
  const organizing = localPreview(hostname) && query.organize === '1'
  return {
    shared: false, organizing, back: organizing ? '/dashboard?organize=1' : '/dashboard',
    params: organizing ? { organize: '1' } : {}
  }
}

// 选择项目只切换演示版本，不改变访客范围或返回地址。
export function projectEdition(id, context, scope) {
  if (id !== 'live-pk-link') return
  const project = context.project || projects.find(item => item.name === scope)
  if (project && ['yunlu', 'ranlive'].includes(project.id)) return project.id
}

export function workLocation(id, context, document = false, scope = '') {
  const query = { ...context.params }
  if (context.shared) query.from = 'portfolio'
  const edition = projectEdition(id, context, scope)
  if (edition) query.edition = edition
  if (document) query.view = 'document'
  const name = id === 'yunjing-banner' && !context.shared && import.meta.env?.PROD ? 'YunjingWorkspace' : 'Preview'
  return { name, params: { id }, query }
}
