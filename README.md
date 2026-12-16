# 第一少帅的原型中心

用来演示和评审产品原型的静态网站。首页负责浏览项目，预览页加载相应原型；带文档的项目可在同一页查看交互和规则。

正式入口：[prototype.filingservice.cn](https://prototype.filingservice.cn/dashboard)

## 本地运行

在项目根目录运行，已用 Node.js 24 验证。运行原型中心不需要启动业务后端。

```bash
npm install
npm run dev -- --host 127.0.0.1
```

默认地址：[http://127.0.0.1:3000/dashboard](http://127.0.0.1:3000/dashboard)。端口以终端输出为准。

预览构建产物：

```bash
npm run build
npm run preview -- --host 127.0.0.1
```

构建产物在 `dist/`，预览默认端口为 `4173`。`pnpm-lock.yaml` 与当前 `package.json` 尚未同步，冻结锁文件安装会失败，本地按上面的 npm 命令运行。

## 当前原型

所有原型都从首页进入，也可访问对应的 `/preview/<项目 ID>`。

| 原型 | 项目 ID | 演示内容 |
| --- | --- | --- |
| 云麓后台活动统计 | `activity-statistics` | 默认查询今日。用户数据统计支持逐日查询、最近 7 天汇总和赠送用户查询；主播数据统计支持核对实发金额、模拟申请结算。模拟用户 ID 1001003，主播 ID 2001001 |
| 后台运营数据概览 | `admin-overview` | 模拟开播主播、在线用户及充值数据，可切换今日、近 7 天、近 30 天及充值渠道 |
| 直播间重构 | `live-pk-link` | 两位主播和一位观众联动，演示主播连线、观众连麦、PK、随机匹配和赛后处理；可切换标准版、云麓版、燃 Live 版 |
| 投诉与建议 | `feedback-prototype` | 提交反馈、后台筛选和回复、查看系统消息 |
| 鲸鱼live充值 | `whale-recharge` | 充值页面交互 |
| 短视频应用 | `short-video-app` | 短视频、直播入口、社交页面和短剧播放 |
| 星趣官网（电脑端） | `xingqu-web` | 电脑端官网页面 |
| 星趣官网（手机端） | `xingqu-h5` | 手机端官网页面 |
| 星趣PC客户端 | `xingqu-client` | 直播工具界面、场景与浏览器媒体预览 |

首页按最近更新排序，可按项目、设备类型及业务模块筛选，按 Ctrl+K 或 / 搜索。搜索支持多个以空格分隔的关键词。收藏、最近访问、归档和视图偏好仅保存在当前浏览器，归档不影响原型链接或其他人的列表。

点击卡片打开原型，点击「文档」可直接打开该原型的需求文档（如 `/preview/live-pk-link?view=document`）。从预览返回时保留筛选和滚动位置。

## 桌面预览

顶栏可调整比例、恢复适应窗口、进入全屏或打开演示说明。按 Esc 或点击「退出全屏」返回。缩放与切换文档不重载主原型；「重置演示」需二次确认，回到初始画面并恢复自动缩放，直播间保留所选功能版本。

点「分享」查看定位信息后再复制链接。本地预览链接仅本机可用，分享的是能重建的页面和演示参数，不是整个操作过程。

| 原型 | 可分享的位置 |
| --- | --- |
| 直播间重构 | 功能版本、演示场景与步骤、布局人数、文档章节；不包含自由操作记录 |
| 运营概览 | 统计时间范围或指定日期、充值渠道 |
| 活动统计 | 用户或主播统计页、玩法、统计方式；日期从今日开始，不带查询 ID |
| 投诉与建议 | 用户端页面或运营后台；不含反馈内容和附件 |
| 短视频应用 | 已登记的目录页面 |
| 其他原型 | 初始页面 |

## 开发与维护

| 要改什么 | 从哪里下手 |
| --- | --- |
| 首页与预览页 | [src/views/](src/views/) |
| 首页筛选、排序和本地偏好 | [library.js](src/stores/library.js) |
| 预览画布、可分享参数、演示说明 | [PreviewCanvas.vue](src/components/PreviewCanvas.vue)、[previewLocation.js](src/utils/previewLocation.js)、[previewGuides.js](src/data/previewGuides.js) |
| 静态封面及裁切 | [public/covers/](public/covers/)、[PrototypeCover.vue](src/components/PrototypeCover.vue) |
| 项目名称、分类、标签和页面导航 | [src/data/mockPrototypes.js](src/data/mockPrototypes.js) |
| 原型页面与交互 | [src/prototypes/](src/prototypes/) |
| 文档登记与通用阅读页 | [requirementsDocuments.js](src/data/requirementsDocuments.js)、[RequirementsPane.vue](src/components/RequirementsPane.vue) |
| 主站路由、原型入口打包 | [src/router/index.js](src/router/index.js)、[vite.config.js](vite.config.js) |

新增原型时，在 `src/prototypes/<项目 ID>/` 下建立页面入口，将项目加入原型登记表，并把同一个 HTML 入口加入 Vite 的 `rollupOptions.input`。有多页面导航时再配置 `pageStructure`。

登记时填写所属项目（`projects`，可多选）、业务模块（`module`）、卡片简介（`summary`）、封面地址（`coverImage`）及实际更新日期（`updatedAt`）。封面使用演示数据截图，不要包含真实账号或敏感信息。

### 文档

只有配置了 `requirementsDocument` 且登记了文档的项目，才在顶部显示「原型」和「文档」。文档按章查阅，切回原型不重新加载。直播间重构支持从原型侧栏直达文档小节，并在相关章节提供独立的可操作示例。

直播间重构的正文在 PA 文档库维护；此仓库使用从 Markdown 生成的网页阅读包，不手改生成文件。更新方式见[直播间重构说明](src/prototypes/live-pk-link/README.md#内置文档)。

### 测试

```bash
node --test src/stores/library.test.js src/utils/previewLocation.test.js
node --test src/prototypes/live-pk-link/session.test.js src/prototypes/live-pk-link/walkthrough.test.js
node --test src/prototypes/live-pk-link/workbench-scenes.test.js
```

新增或修改页面后，用本地预览核对入口、跳转和交互；改入口或路由时，再运行 `npm run build`。

## 部署

仓库的 [GitHub Actions 工作流](.github/workflows/deploy.yml) 配置为：推送到 `main` 后构建站点，并通过 SSH 将 `dist/` 上传到服务器。只做本地验收时，不推送 `main`。部署时需让主站的 `/dashboard` 和 `/preview/<项目 ID>` 等路由回退到 `index.html`，以支持直接打开和刷新。

### 直播间重构文档修订

网站和原型不编号，不记录网站版本。仅在直播间重构的「文档 → 版本管理」展示需求修订记录。该文档的网页、Word 和 Markdown 共用同一个需求版本号。只改网站、其他原型或部署工具时，不改动文档版本和修订日期。

仅当直播间重构需求有变更时，在 [releases/notes.json](releases/notes.json) 追加新的 ID、`scope: "requirements"` 和修订说明。成功发布后需求版本加 0.1，按北京时间记日期。重跑、发布失败和本地预览不升版。服务器保留当前构建标识用于核对文档下载，不生成网站修订条目。迁移时一并备份 `release-history.json` 与 `release-documents/`，其中 `live-pk-link/` 为文档下载目录，旧版文件保留原路径。
