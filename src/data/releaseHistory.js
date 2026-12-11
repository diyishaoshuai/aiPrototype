export const releaseCommit = import.meta.env.VITE_RELEASE_COMMIT || ''
export const releaseHistoryUrl = import.meta.env.BASE_URL + 'release-history.json'
let request

export function loadReleaseHistory() {
  if (!releaseCommit) return Promise.resolve([])
  if (!request) {
    request = (async () => {
      const response = await fetch(releaseHistoryUrl, { cache: 'no-store' })
      if (!response.ok) throw new Error('Unable to read release history')
      const history = await response.json()
      const list = history.releases
      const latest = list?.[list.length - 1]
      // Never attach a previous release's version or downloads to a newer build.
      if (history.schema !== 1 || !Array.isArray(list) || latest?.commit !== releaseCommit || latest.documents !== true ||
          list.some(row => !/^v\d+\.\d$/.test(row?.version) || !/^\d{4}-\d{2}-\d{2}$/.test(row?.deployedOn) ||
            !Array.isArray(row?.changes) || row.changes.some(change => typeof change !== 'string'))) {
        throw new Error('The release is not ready for this build')
      }
      return list
    })().catch(error => { request = null; throw error })
  }
  return request
}
