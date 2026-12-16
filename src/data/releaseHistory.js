export const releaseCommit = import.meta.env.VITE_RELEASE_COMMIT || ''
export const releaseHistoryUrl = import.meta.env.BASE_URL + 'release-history.json'
let request

export function loadReleaseHistory() {
  if (!releaseCommit) return Promise.resolve({ releases: [], version: '' })
  if (!request) {
    request = (async () => {
      const response = await fetch(releaseHistoryUrl, { cache: 'no-store' })
      if (!response.ok) throw new Error('Unable to read release history')
      const history = await response.json()
      const list = history.releases
      const current = history.current
      // Never attach a previous release's version or downloads to a newer build.
      if (history.schema !== 1 || history.scope !== 'live-pk-link' || !Array.isArray(list) || current?.commit !== releaseCommit || current.documents !== true ||
          current.version !== (list[list.length - 1]?.version ?? history.baseline) || !/^v\d+\.\d$/.test(current.version) ||
          list.some(row => !/^v\d+\.\d$/.test(row?.version) || !/^\d{4}-\d{2}-\d{2}$/.test(row?.deployedOn) ||
            !Array.isArray(row?.changes) || row.changes.some(change => typeof change !== 'string'))) {
        throw new Error('The release is not ready for this build')
      }
      return { releases: list, version: current.version }
    })().catch(error => { request = null; throw error })
  }
  return request
}
