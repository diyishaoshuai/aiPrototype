const sources = {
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
