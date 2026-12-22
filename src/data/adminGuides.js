const byUser = { table:'user', mode:'按用户统计', game:'星核远征' }
const byHost = { table:'anchor', game:'全部玩法' }
export const activityChapters = {
  '用户 ID 与日期': { id:'users', group:'用户活动统计', icon:'people', detail:'对照手选日期逐日展示与最近7天合并。', example:byUser },
  '赠送用户 ID': { id:'senders', group:'用户活动统计', icon:'flow', detail:'按赠送用户查询每位收礼对象的流水。', example:byUser },
  '按礼物统计': { id:'gifts', group:'用户活动统计', example:{ ...byUser, mode:'按礼物统计' } },
  '主播与批次': { id:'anchors', group:'主播活动统计', icon:'layers', detail:'按主播、公会和批次核对流水与实发积分。', example:byHost },
  '修正与申请结算': { id:'settlement', group:'主播活动统计', icon:'check', detail:'确认提交范围、修正条件和结算状态。', example:byHost }
}
export const overviewChapters = {
  '统计时间': { id:'dates', group:'统计范围', icon:'layers', detail:'单日看小时，多日看自然日。', example:{ range:'7' } },
  '开播与在线': { id:'online', group:'核心指标', icon:'people', detail:'区分开播人数、当前人数和同时在线峰值。', example:{ range:'1' } },
  '充值人数与金额': { id:'recharge', group:'核心指标', icon:'check', detail:'区分全区间去重与各时段分别去重。', example:{ range:'30' } },
  '充值渠道': { id:'channels', group:'核心指标', icon:'flow', detail:'切换微信、支付宝、抖音，核对金额和占比。', example:{ range:'7', channel:'0' } }
}

export function relatedChapter(key, state) {
  if (key === 'activity-statistics') {
    if (state.table !== 'user') return 'anchors'
    return state.mode === '按礼物统计' ? 'gifts' : 'users'
  }
  if (key === 'admin-overview') {
    if (state.channel && state.channel !== 'all') return 'channels'
    return state.range === '1' ? 'online' : 'dates'
  }
}
