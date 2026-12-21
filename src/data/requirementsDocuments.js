import { activityChapters, overviewChapters } from './adminGuides.js'
import { guideDocument } from '../utils/guideDocument.js'

const sources = {
  'yunjing-banner': async () => guideDocument(
    (await import('../prototypes/yunjing-banner/yunjing-guide.md?raw')).default,
    (await import('../prototypes/yunjing-banner/chapters.js')).default,
    new URL('../prototypes/yunjing-banner/yunjing-guide.md', import.meta.url).href
  ),
  'activity-statistics': async () => guideDocument(
    (await import('../prototypes/activity-statistics/activity-guide.md?raw')).default,
    activityChapters, new URL('../prototypes/activity-statistics/activity-guide.md', import.meta.url).href
  ),
  'admin-overview': async () => guideDocument(
    (await import('../prototypes/admin-overview/overview-guide.md?raw')).default,
    overviewChapters, new URL('../prototypes/admin-overview/overview-guide.md', import.meta.url).href
  ),
  'live-pk-link': async () => {
    const [document, context] = await Promise.all([
      import('../prototypes/live-pk-link/requirements.generated.json'),
      import('../prototypes/live-pk-link/requirements-context.js')
    ])
    return { ...document.default, ...context.default }
  }
}

export function hasRequirementsDocument(key) {
  return Object.hasOwn(sources, key)
}

export function loadRequirementsDocument(key) {
  if (!hasRequirementsDocument(key)) throw new Error('Unregistered requirements document')
  return sources[key]()
}
