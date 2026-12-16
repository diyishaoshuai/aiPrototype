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
| 云麓后台活动统计 | `activity-statistics` | 默认查询今日，演示按用户逐日查询、最近 7 天汇总和按赠送用户查询；模拟 ID 为 1001003 |
| 后台运营数据概览 | `admin-overview` | 模拟开播主播、在线用户及充值数据，可切换今日、近 7 天、近 30 天及充值渠道 |
| 直播间重构 | `live-pk-link` | 两位主播和一位观众联动，演示主播连线、观众连麦、PK、随机匹配和赛后处理；可切换标准版、云麓版、燃 Live 版 |
| 投诉与建议 | `feedback-prototype` | 提交反馈、后台筛选和回复、查看系统消息 |
| 鲸鱼live充值 | `whale-recharge` | 充值页面交互 |
| 短视频应用 | `short-video-app` | 短视频、直播入口、社交页面和短剧播放 |
| 星趣官网（电脑端） | `xingqu-web` | 电脑端官网页面 |
| 星趣官网（手机端） | `xingqu-h5` | 手机端官网页面 |
| 星趣PC客户端 | `xingqu-client` | 直播工具界面、场景与浏览器媒体预览 |

首页列表从代码读取，不是持久化后台。网页上的创建、编辑和删除属于本地演示，不会写回仓库；要长期保留原型，按下面的方式登记。

## 开发与维护

| 要改什么 | 从哪里下手 |
| --- | --- |
| 首页与预览页 | [src/views/](src/views/) |
| 项目名称、分类、标签和页面导航 | [src/data/mockPrototypes.js](src/data/mockPrototypes.js) |
| 原型页面与交互 | [src/prototypes/](src/prototypes/) |
| 文档登记与通用阅读页 | [requirementsDocuments.js](src/data/requirementsDocuments.js)、[RequirementsPane.vue](src/components/RequirementsPane.vue) |
| 主站路由、原型入口打包 | [src/router/index.js](src/router/index.js)、[vite.config.js](vite.config.js) |

新增原型时，在 `src/prototypes/<项目 ID>/` 下建立页面入口，将项目加入原型登记表，并把同一个 HTML 入口加入 Vite 的 `rollupOptions.input`。有多页面导航时再配置 `pageStructure`。

### 文档

只有配置了 `requirementsDocument` 且登记了文档的项目，才在顶部显示「原型」和「文档」。文档按章查阅，切回原型不重新加载。直播间重构支持从原型侧栏直达文档小节，并在相关章节提供独立的可操作示例。

直播间重构的正文在 PA 文档库维护；此仓库使用从 Markdown 生成的网页阅读包，不手改生成文件。更新方式见[直播间重构说明](src/prototypes/live-pk-link/README.md#内置文档)。

### 测试

```bash
node --test src/prototypes/live-pk-link/session.test.js src/prototypes/live-pk-link/walkthrough.test.js
node --test src/prototypes/live-pk-link/workbench-scenes.test.js
```

新增或修改页面后，用本地预览核对入口、跳转和交互；改入口或路由时，再运行 `npm run build`。

## 部署

仓库的 [GitHub Actions 工作流](.github/workflows/deploy.yml) 配置为：推送到 `main` 后构建站点，并通过 SSH 将 `dist/` 上传到服务器。只做本地验收时，不推送 `main`。部署时需让主站的 `/dashboard` 和 `/preview/<项目 ID>` 等路由回退到 `index.html`，以支持直接打开和刷新。

### 版本管理

在直播间重构的「文档 → 版本管理」查阅唯一的修订记录。每次正式部署成功后新增一个版本（v1.1、v1.2……v1.9、v2.0），原型中心、网页文档和 Word、Markdown 下载沿用同一个编号。修订日期按北京时间记录到天。重复执行同一部署不重复编号，失败和本地构建不升版。

发布前把对外改动说明追加到 [releases/notes.json](releases/notes.json)，每条使用新的 ID；未发布条目会随下次成功部署登记，无说明时显示变更模块。服务器使用 Python 3.6 或更新版本，在文件传输后先生成带版本号和修订记录的两种下载，再更新 `release-history.json`。迁移或恢复站点时一起备份该文件和 `release-documents/`。不要手改版本号、修订日期或下载文件。
