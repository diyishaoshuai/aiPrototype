import { developerNotes, noteFocus, noteTabs } from './developer-notes.js'

export function createDeveloperPanel(root, openRequirements) {
  const get = selector => root.querySelector(selector)
  const wide = window.matchMedia('(min-width: 1780px)')
  const toggles = [...root.querySelectorAll('[data-developer-toggle]')]
  const tabs = [...root.querySelectorAll('[data-developer-tab]')]
  const directory = get('.developer-catalog')
  const overview = get('[data-developer-overview]')
  const detail = get('[data-developer-detail]')
  const title = get('[data-developer-title]')
  const ref = get('[data-developer-ref]')
  const follow = get('[data-developer-follow]')
  const requirement = get('[data-developer-requirement]')
  const labels = { scope: '开发目录', spec: '开发说明' }
  const panes = Object.fromEntries(toggles.map(button => {
    const key = button.dataset.developerToggle
    return [key, {
      button, dock: button.closest('.developer-dock'), content: get('#' + button.getAttribute('aria-controls')),
      pill: button.querySelector('.developer-toggle-label'), open: false
    }]
  }))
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

  function setPane(key, open) {
    const pane = panes[key]
    if (open && !wide.matches) {
      const other = key === 'scope' ? 'spec' : 'scope'
      if (panes[other].open) setPane(other, false)
    }
    const restoreFocus = !open && pane.content.contains(document.activeElement)
    pane.open = open
    pane.dock.dataset.expanded = String(open)
    pane.content.hidden = !open
    pane.pill.hidden = open
    pane.button.setAttribute('aria-expanded', String(open))
    pane.button.setAttribute('aria-label', (open ? '收起' : '展开') + labels[key])
    if (restoreFocus) pane.button.focus({ preventScroll: true })
  }

  // Expanded on a presentation-size monitor; the narrow overlay opens on demand.
  for (const key of Object.keys(panes)) setPane(key, wide.matches)
  wide.addEventListener('change', () => {
    if (!wide.matches && panes.scope.open && panes.spec.open) {
      const focusedOnScope = panes.scope.dock.contains(document.activeElement)
      setPane(focusedOnScope ? 'spec' : 'scope', false)
    }
  })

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
      panes.scope.content.scrollTop = 0
    }
    for (const button of directory.querySelectorAll('button')) {
      if (button.dataset.developerTopic === active) button.setAttribute('aria-current', 'true')
      else button.removeAttribute('aria-current')
    }
    follow.hidden = !manualTopic
    const key = [edition, active, active === 'layouts' ? layoutCount : '', tab].join(':')
    if (key === lastContent) return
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

  for (const [key, pane] of Object.entries(panes)) {
    pane.button.addEventListener('click', () => setPane(key, !pane.open))
    pane.dock.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !pane.open) return
      event.preventDefault()
      setPane(key, false)
      pane.button.focus({ preventScroll: true })
    })
  }
  directory.addEventListener('click', event => {
    const button = event.target.closest('[data-developer-topic]')
    if (!button) return
    manualTopic = button.dataset.developerTopic
    tab = 'flow'
    paint()
    setPane('spec', true)
    if (!wide.matches) title.focus({ preventScroll: true })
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
