export const layoutCounts = [3, 4, 5, 6, 7, 8, 9]
export const maxSoloGuests = 5

export function seatRows(count, columns) {
  return Array.from({ length: Math.ceil(count / columns) }, (_, i) => Math.min(columns, count - i * columns))
}

// Illustrative sessions, not settlements or part of the current session history.
export const demoHistory = [
  { id: 'demo-3', date: '11-30 20:42', mode: 'pair', members: [0, 1], scores: { 0: 12680, 1: 9600 } },
  { id: 'demo-2', date: '11-29 21:18', mode: 'team', members: [1, 0, 2], teams: { 1: 0, 0: 1, 2: 0 },
    scores: { 0: 21550, 1: 11300, 2: 7000 }, teamScores: { 0: 18300, 1: 21550 } },
  { id: 'demo-multi', date: '11-29 20:54', mode: 'multi', members: [0, 1, 2, 3],
    scores: { 0: 15800, 1: 18560, 2: 11420, 3: 11420 }, outcomes: { 0: '失败', 1: '胜利', 2: '失败', 3: '失败' } },
  { id: 'demo-1', date: '11-28 19:35', mode: 'pair', members: [0, 3], scores: { 0: 8120, 3: 8120 } },
  { id: 'demo-0', date: '11-27 20:06', mode: 'pair', members: [1, 4], scores: { 1: 14800, 4: 10600 } }
].map(entry => ({ ...entry, sample: true }))

export function historySummary(entry, host) {
  const others = entry.members.filter(h => h !== host)
  const team = entry.mode === 'team'
  const side = team ? entry.teams?.[host] : host
  const outcome = (own, opponent) => entry.outcomes?.[host] ??
    (entry.loser != null ? (entry.loser === side ? '失败' : entry.mode === 'multi' ? '提前结束' : '胜利') :
      entry.result ?? (entry.sample && Number.isFinite(own) && Number.isFinite(opponent)
        ? (own === opponent ? '平局' : own > opponent ? '胜利' : '失败') : '未记录'))
  const personal = id => ({ id, score: entry.scores?.[id] })
  if (team) {
    const sides = [side, 1 - side].map(id => ({
      id, score: entry.teamScores?.[id], members: entry.members.filter(h => entry.teams?.[h] === id).map(personal)
    }))
    return { sides, outcome: outcome(sides[0].score, sides[1].score) }
  }
  if (entry.mode === 'multi') {
    const rows = entry.members.map(personal)
    const ranked = (!entry.reason || entry.reason === '自然结算') && rows.every(row => Number.isFinite(row.score))
    if (ranked) rows.sort((a, b) => b.score - a.score)
    const standings = rows.map((row, index) => ({ ...row,
      rank: !ranked ? null : index > 0 && row.score === rows[index - 1].score
        ? rows.findIndex(peer => peer.score === row.score) + 1 : index + 1
    }))
    return { standings, self: standings.find(row => row.id === host), outcome: outcome() }
  }
  const own = entry.scores?.[host] ?? entry.own
  const opponent = entry.scores?.[others[0]] ?? entry.opponent
  return { others, own, opponent, outcome: outcome(own, opponent) }
}
