import { developerNotes, noteFocus, noteTabs } from './developer-notes.js'

export function createDeveloperPanel(root, openRequirements) {
  const get = selector => root.querySelector(selector)
  const scope = get('#developer-scope')
  const tabs = [...root.querySelectorAll('[data-developer-tab]')]
  const directory = get('.developer-catalog')
  const overview = get('[data-developer-overview]')
  const detail = get('[data-developer-detail]')
  const title = get('[data-developer-title]')
  const ref = get('[data-developer-ref]')
  const follow = get('[data-developer-follow]')
  const requirement = get('[data-developer-requirement]')
  let edition, contextKey, autoTopic, layoutCount, manualTopic, lastContent, catalogEdition
  let tab = 'flow'
  const chapters = {
    overview: 'version-scope', anchor: 'fr-01', start: 'fr-05', random: 'fr-06',
    layouts: 'fr-03', guest: 'fr-04', fixed: 'fr-04', group: 'fr-05',
    review: 'fr-07', history: 'fr-07', replay: 'fr-07', exit: 'fr-08', recovery: 'fr-09',
    backend: 'fr-10', feedback: 'feedback'
  }

  const element = (tag, value, className) => {
    const node = document.createElement(tag)
    if (value != null) node.textContent = value
    if (className) node.className = className
    return node
  }

  function paint() {
    const { edition: info, sections, topics, active } = developerNotes(edition, manualTopic ?? autoTopic, layoutCount)
    if (catalogEdition !== edition) {
      catalogEdition = edition
      const facts = element('dl', null, 'developer-facts')
      for (const [name, value] of info.facts) {
        const row = element('div')
        row.append(element('dt', name), element('dd', value))
        facts.append(row)
      }
      overview.replaceChildren(element('span', '当前版本', 'developer-kicker'),
        element('h2', info.title), element('p', info.scope, 'developer-scope-copy'), facts)
      directory.replaceChildren(...sections.map(([group, ids]) => {
        const section = element('section', null, 'developer-catalog-group')
        const list = element('ul')
        section.append(element('h3', group), list)
        for (const id of ids) {
          const li = element('li')
          const button = element('button', topics[id].title)
          button.type = 'button'
          button.dataset.developerTopic = id
          button.setAttribute('aria-controls', 'developer-spec')
          li.append(button)
          list.append(li)
        }
        return section
      }))
      scope.scrollTop = 0
    }
    for (const button of directory.querySelectorAll('button')) {
      if (button.dataset.developerTopic === active) button.setAttribute('aria-current', 'true')
      else button.removeAttribute('aria-current')
    }
    follow.hidden = !manualTopic
    const key = [edition, active, active === 'layouts' ? layoutCount : '', tab].join(':')
    if (key === lastContent) return
    // 只移动目录自身，不滚动中间演示或外层页面。
    if (!manualTopic && active !== 'overview') {
      const current = directory.querySelector('[aria-current]')
      if (current) {
        const item = current.getBoundingClientRect()
        const area = scope.getBoundingClientRect()
        if (item.bottom > area.bottom) scope.scrollTop += item.bottom - area.bottom + 8
        else if (item.top < area.top) scope.scrollTop -= area.top - item.top + 8
      }
    }
    lastContent = key
    const spec = topics[active]
    requirement.dataset.chapter = chapters[active]
    title.textContent = spec.title
    ref.textContent = spec.ref
    for (const button of tabs) button.setAttribute('aria-pressed', String(button.dataset.developerTab === tab))
    const list = element('ol', null, 'developer-points')
    for (const [heading, body] of spec.tabs[tab]) {
      const item = element('li')
      item.append(element('h3', heading), element('p', body))
      list.append(item)
    }
    detail.replaceChildren(list)
    detail.scrollTop = 0
  }

  directory.addEventListener('click', event => {
    const button = event.target.closest('[data-developer-topic]')
    if (!button) return
    manualTopic = button.dataset.developerTopic
    tab = 'flow'
    paint()
  })
  follow.addEventListener('click', () => {
    manualTopic = null
    tab = 'flow'
    paint()
    title.focus({ preventScroll: true })
  })
  if (openRequirements) requirement.addEventListener('click', () => openRequirements(requirement.dataset.chapter))
  else requirement.closest('footer').hidden = true
  for (const button of tabs) button.addEventListener('click', () => {
    if (!Object.hasOwn(noteTabs, button.dataset.developerTab)) return
    tab = button.dataset.developerTab
    paint()
  })

  return {
    sync(id, walkthrough) {
      const scene = walkthrough.mode === 'guide' ? walkthrough.scene?.id : null
      const key = [id, walkthrough.mode, scene].join(':')
      const next = scene === 'anchor' && walkthrough.index >= 2 ? 'start' : noteFocus[scene] ?? 'overview'
      if (contextKey === key && autoTopic === next && layoutCount === walkthrough.layoutCount) return
      if (contextKey !== key || (autoTopic !== next && !manualTopic)) {
        manualTopic = null
        tab = 'flow'
      }
      edition = id
      contextKey = key
      autoTopic = next
      layoutCount = walkthrough.layoutCount
      paint()
    }
  }
}
