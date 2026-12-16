// 原型目录。更新时间以项目内容的实际改动为准，不跟随全站部署。
export const mockPrototypes = [
  {
    _id: 'short-video-app',
    projects: ['通用'],
    module: '内容社区',
    summary: '浏览推荐、直播、交友和短剧',
    coverImage: '/covers/short-video-app.jpg',
    title: '短视频应用',
    description: '仿抖音/快手的短视频应用原型，支持多页面切换',
    category: '移动端',
    tags: ['短视频', '社交', '移动端'],
    filePath: '/src/prototypes/short-video-app/index.html',
    status: 'PUBLISHED',
    pageStructure: [
      {
        label: '主页面',
        id: 'main',
        url: '/src/prototypes/short-video-app/index.html#/home',
        children: [
          {
            label: '首页',
            id: 'home',
            url: '/src/prototypes/short-video-app/index.html#/home',
            children: [
              { label: '推荐', id: 'recommend', url: '/src/prototypes/short-video-app/index.html#/recommend' },
              { label: '直播', id: 'live', url: '/src/prototypes/short-video-app/index.html#/live' },
              { label: '交友', id: 'social', url: '/src/prototypes/short-video-app/index.html#/social' },
              {
                label: '短剧',
                id: 'drama',
                url: '/src/prototypes/short-video-app/index.html#/drama',
                children: [
                  { label: '短剧列表', id: 'drama-list', url: '/src/prototypes/short-video-app/index.html#/drama' },
                  { label: '筛选', id: 'drama-filter', url: '/src/prototypes/short-video-app/index.html#/drama/filter' },
                  { label: '排行榜', id: 'drama-ranking', url: '/src/prototypes/short-video-app/index.html#/drama/ranking' },
                  { label: '播放（示例）', id: 'drama-player-sample', url: '/src/prototypes/short-video-app/index.html#/drama/1' }
                ]
              },
              { label: '搜索', id: 'search', url: '/src/prototypes/short-video-app/index.html#/search' }
            ]
          },
          { label: '广场', id: 'square', url: '/src/prototypes/short-video-app/index.html#/square' },
          { label: '发布', id: 'publish', url: '/src/prototypes/short-video-app/index.html#/publish' },
          { label: '消息', id: 'message', url: '/src/prototypes/short-video-app/index.html#/message' },
          { label: '我的', id: 'profile', url: '/src/prototypes/short-video-app/index.html#/profile' }
        ]
      }
    ],
    createdAt: '2024-01-01',
    updatedAt: '2026-01-22'
  },
  {
    _id: 'xingqu-web',
    projects: ['星趣'],
    module: '品牌官网',
    summary: '展示核心功能、界面预览及下载入口',
    coverImage: '/covers/xingqu-web.jpg',
    title: '星趣官网（电脑端）',
    description: '星趣官网电脑端版本',
    category: '网页端',
    tags: ['官网', '企业', '电脑端'],
    filePath: '/src/prototypes/xingqu_web/index.html',
    status: 'PUBLISHED',
    pageStructure: [],
    createdAt: '2024-01-01',
    updatedAt: '2026-01-19'
  },
  {
    _id: 'xingqu-h5',
    projects: ['星趣'],
    module: '品牌官网',
    summary: '查看产品特色与移动端下载流程',
    coverImage: '/covers/xingqu-h5.jpg',
    title: '星趣官网（手机端）',
    description: '星趣官网手机端版本',
    category: '移动端',
    tags: ['官网', '企业', '移动端'],
    filePath: '/src/prototypes/xingqu_h5/index.html',
    status: 'PUBLISHED',
    pageStructure: [],
    createdAt: '2024-01-01',
    updatedAt: '2026-01-19'
  },
  {
    _id: 'xingqu-client',
    projects: ['星趣'],
    module: '直播工具',
    summary: '配置直播场景、画面来源与推流参数',
    coverImage: '/covers/xingqu-client.jpg',
    title: '星趣PC客户端',
    description: '星趣直播推流工具客户端原型',
    category: '客户端',
    tags: ['直播', '工具', '桌面应用'],
    filePath: '/src/prototypes/xingqu-client/index.html',
    status: 'PUBLISHED',
    pageStructure: [],
    createdAt: '2024-01-01',
    updatedAt: '2026-03-05'
  },
  {
    _id: 'whale-recharge',
    projects: ['鲸鱼Live'],
    module: '充值支付',
    summary: '查询充值账号，选择钻石充值档位',
    coverImage: '/covers/whale-recharge.jpg',
    title: '鲸鱼live充值',
    description: '鲸鱼live平台充值页面',
    category: '移动端',
    tags: ['充值', '支付', '移动端'],
    filePath: '/src/prototypes/whale-recharge/index.html',
    status: 'PUBLISHED',
    pageStructure: [],
    createdAt: '2024-01-01',
    updatedAt: '2026-03-13'
  },
  {
    _id: 'feedback-prototype',
    projects: ['通用'],
    module: '客服反馈',
    summary: '提交反馈、后台处理与查看回复',
    coverImage: '/covers/feedback-prototype.jpg',
    title: '投诉与建议',
    description: '演示用户提交反馈、后台筛选与回复、系统消息查看',
    category: '移动端',
    tags: ['反馈', '运营后台'],
    filePath: '/src/prototypes/feedback-prototype/index.html',
    previewCanvas: 'dotted',
    status: 'PUBLISHED',
    pageStructure: [],
    createdAt: '2026-11-27',
    updatedAt: '2026-11-27'
  },
  {
    _id: 'activity-statistics',
    projects: ['云麓'],
    module: '运营后台',
    summary: '查看用户活动流水、主播各玩法流水和分成',
    coverImage: '/covers/activity-statistics.jpg',
    title: '云麓后台活动统计',
    description: '用户数据统计支持逐日、最近 7 天汇总和赠送用户查询；主播数据统计可按日期、主播、公会查询三个玩法的流水和分成。模拟用户 ID：1001003，主播 ID：2001001。',
    category: '网页端',
    tags: ['运营后台', '活动统计', '送礼统计'],
    filePath: '/src/prototypes/activity-statistics/index.html',
    status: 'PUBLISHED',
    pageStructure: [],
    createdAt: '2026-12-16',
    updatedAt: '2026-12-16'
  },
  {
    _id: 'admin-overview',
    projects: ['云麓'],
    module: '运营后台',
    summary: '查看开播、在线人数与充值趋势',
    coverImage: '/covers/admin-overview.jpg',
    title: '后台运营数据概览',
    description: '云麓后台运营数据概览原型，使用模拟数据演示开播、在线与充值指标及时间范围切换。',
    category: '网页端',
    tags: ['运营后台', '数据概览', '网页端'],
    filePath: '/src/prototypes/admin-overview/index.html',
    status: 'PUBLISHED',
    pageStructure: [],
    createdAt: '2026-12-03',
    updatedAt: '2026-12-09'
  },
  {
    _id: 'live-pk-link',
    projects: ['云麓', '燃Live'],
    module: '直播互动',
    summary: '演示主播连线、观众上麦与多人 PK',
    coverImage: '/covers/live-pk-link.jpg',
    title: '直播间重构',
    description: '两位主播和一位观众联动演示连麦、双人及多人 PK、随机匹配与赛后操作。',
    category: '移动端',
    tags: ['直播间', '连麦', 'PK'],
    filePath: '/src/prototypes/live-pk-link/index.html',
    requirementsDocument: { key: 'live-pk-link' },
    previewCanvas: 'dotted',
    status: 'PUBLISHED',
    pageStructure: [],
    createdAt: '2026-12-01',
    updatedAt: '2026-12-11'
  }
]
