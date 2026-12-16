export const guides = {
  'activity-statistics': [
    '在「主播数据统计」输入模拟主播 ID 2001001，核对实发金额后，可点击「申请结算」模拟结算流程。',
    '切到「用户数据统计」，输入模拟用户 ID 1001003。选择起止日期可逐日查看，点击「最近7天」可看汇总。',
    '清空用户 ID，改用「赠送用户ID」查询，查看各收礼对象的流水。'
  ],
  'admin-overview': [
    '切换「今日」「近 7 天」「近 30 天」，对照顶部指标和下方趋势图。',
    '点击「指定日期」选择单日，悬停图表查看每个时段的具体数值。',
    '在充值金额趋势右上角切换渠道，对照微信、支付宝和抖音的数据。'
  ],
  'live-pk-link': [
    '先选标准版、云麓版或燃 Live 版。切换版本会重新开始演示。',
    '选择「主播连线 → PK」，点击「下一步」依次观察主播 A、主播 B 和观众端。',
    '切至「自由操作」可接着当前画面操作。点「文档」查阅规则，再切回「原型」继续。'
  ],
  'feedback-prototype': [
    '从「用户端」的设置进入「投诉与建议」，选择类型并提交一条模拟反馈。',
    '切到「运营后台」，找到刚才的反馈并回复。',
    '回到「用户端」，从系统消息查看回复。重置后本轮反馈和回复会清空。'
  ],
  'short-video-app': [
    '从左侧页面目录打开推荐、直播或交友，也可以在预览中切换页面。',
    '展开「短剧」查看列表、筛选和排行榜。收起目录可腾出更多演示空间。'
  ],
  'whale-recharge': [
    '输入模拟 ID，点击「查询」核对昵称和账号。',
    '选择固定档位，或选择「自定义」输入金额，对照钻石数量。请勿使用真实账号。'
  ],
  'xingqu-client': [
    '从场景列表选择直播场景，检查主预览画面。',
    '查看画面来源和推流参数。演示时无需配置真实推流地址。'
  ],
  'xingqu-web': [
    '浏览首屏的产品介绍和双端下载入口。',
    '向下滚动查看功能介绍与产品界面。下载入口仅作展示。'
  ],
  'xingqu-h5': [
    '检查手机画面中的品牌首屏和两种下载入口。',
    '在画面内滚动查看后续内容。下载入口仅作展示。'
  ]
}

export function shareSummary(item, state, sceneName) {
  switch (item._id) {
    case 'activity-statistics':
      return [state.table === 'user' ? '用户数据统计' : '主播数据统计',
        state.game, state.mode].filter(Boolean).join(' · ')
    case 'admin-overview':
      return [({ '1': '今日', '7': '近 7 天', '30': '近 30 天' })[state.range] || state.date || '今日',
        ['微信', '支付宝', '抖音'][state.channel] || '全部渠道'].join(' · ')
    case 'live-pk-link':
      return [({ yunlu: '云麓版', ranlive: '燃 Live 版' })[state.edition] || '标准版',
        sceneName, state.scene && '第 ' + state.step + ' 步'].filter(Boolean).join(' · ')
    case 'feedback-prototype':
      return ({ admin: '运营后台', form: '提交反馈', records: '我的反馈', messages: '消息', system: '系统消息' })[state.screen] || '用户端 · 设置'
    default:
      return ''
  }
}
