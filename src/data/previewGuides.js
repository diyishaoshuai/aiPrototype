import { relatedChapter } from './adminGuides.js'

// 与直播间演示场景和已发布的需求锚点对应。仅用于旧链接的章节定位。
const liveChapters = new Map([
  ['layouts', 'fr-03'], ['guest', 'fr-04'], ['guest-controls', 'fr-04'],
  ['fixed', 'fr-04'], ['yunlu-guest', 'fr-04'], ['group', 'fr-05'],
  ['yunlu-multi', 'fr-05'], ['random', 'fr-06'], ['review', 'fr-07'],
  ['history', 'fr-07'], ['replay', 'fr-07'], ['recovery', 'fr-09']
])

export function reviewChapter(key, state) {
  if (key !== 'live-pk-link') return relatedChapter(key, state)
  if (state.scene === 'anchor') return Number(state.step) >= 3 ? 'fr-05' : 'fr-01'
  return liveChapters.get(state.scene) || 'version-scope'
}

export function shareSummary(item, state, sceneName) {
  switch (item._id) {
    case 'activity-statistics':
      return [state.table === 'user' ? '用户活动统计' : '主播活动统计',
        state.game, state.mode].filter(Boolean).join(' · ')
    case 'admin-overview':
      return [({ '1': '今日', '7': '近 7 天', '30': '近 30 天' })[state.range] || state.date || '今日',
        ['微信', '支付宝', '抖音'][state.channel] || '全部渠道'].join(' · ')
    case 'live-pk-link':
      return [({ yunlu: '云麓版', ranlive: '燃 Live 版' })[state.edition] || '标准版',
        sceneName, state.scene && state.step && '第 ' + state.step + ' 步'].filter(Boolean).join(' · ')
    case 'feedback-prototype':
      return ({ admin: '运营后台', form: '提交反馈', records: '我的反馈', messages: '消息', system: '系统消息' })[state.screen] || '用户端 · 设置'
    default:
      return ''
  }
}
