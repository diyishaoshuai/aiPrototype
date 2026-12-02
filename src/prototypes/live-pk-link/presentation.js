export const layoutCounts = [3, 4, 5, 6, 7, 8, 9]
export const maxSoloGuests = 5

export function seatRows(count, columns) {
  return Array.from({ length: Math.ceil(count / columns) }, (_, i) => Math.min(columns, count - i * columns))
}

// Illustrative sessions, not settlements or part of the current session history.
export const demoHistory = [
  { id: 'demo-3', date: '11-30 20:42', mode: 'pair', members: [0, 1], scores: { 0: 12680, 1: 9600 } },
  { id: 'demo-2', date: '11-29 21:18', mode: 'team', members: [1, 0, 2], teams: { 1: 0, 0: 1, 2: 0 }, scores: { 0: 18300, 1: 21550 } },
  { id: 'demo-1', date: '11-28 19:35', mode: 'pair', members: [0, 3], scores: { 0: 8120, 3: 8120 } },
  { id: 'demo-0', date: '11-27 20:06', mode: 'pair', members: [1, 4], scores: { 1: 14800, 4: 10600 } }
]

export function historySummary(entry, host) {
  const others = entry.members.filter(h => h !== host)
  if (!entry.scores) {
    const loser = entry.mode === 'team' ? entry.teams?.[host] : host
    const outcome = entry.loser == null ? entry.result :
      entry.loser === loser ? '失败' : entry.mode === 'multi' ? '提前结束' : '胜利'
    return { others, own: entry.own, opponent: entry.opponent, outcome }
  }
  const mine = entry.mode === 'team' ? entry.teams[host] : host
  const other = entry.mode === 'team' ? 1 - mine : others[0]
  const own = entry.scores[mine]
  const opponent = entry.scores[other]
  return { others: entry.mode === 'team' ? others.filter(h => entry.teams[h] !== mine) : others,
    own, opponent, outcome: own === opponent ? '平局' : own > opponent ? '胜利' : '失败' }
}
