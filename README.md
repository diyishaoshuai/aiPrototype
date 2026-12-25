# 第一少帅的原型中心

由第一少帅维护的产品原型中心，供项目演示和需求核对使用。有配套需求文档的原型可直接切换到文档阅读。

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
| 云鲸直播间 | `yunjing-banner` | 默认打开普通首页，公会长可开播及管理公会。11 条多人互动、51 条单人流程；两位主播独立匹配与确认，观众同步观赛、上麦与送礼。支持自动演示及手动操作，Banner 可独立演示。[需求文档 v0.1](src/prototypes/yunjing-banner/yunjing-guide.md) |
| 云麓后台活动统计 | `activity-statistics` | 默认查询今日。用户活动统计支持逐日查询、最近 7 天汇总和赠送用户查询；主播活动统计支持核对实发金额、模拟申请结算。模拟用户 ID 1001003，主播 ID 2001001 |
| 后台运营数据概览 | `admin-overview` | 模拟开播主播、在线用户及充值数据，可切换今日、近 7 天、近 30 天及充值渠道 |
| 直播间重构 | `live-pk-link` | 两位主播和一位观众联动，演示主播连线、观众连麦、PK、随机匹配和赛后处理；可切换标准版、云麓版、燃 Live 版 |
| 投诉与建议 | `feedback-prototype` | 提交反馈、后台筛选和回复、查看系统消息 |
| 鲸鱼live充值 | `whale-recharge` | 充值页面交互 |
| 短视频应用 | `short-video-app` | 短视频、直播入口、社交页面和短剧播放 |
| 星趣官网（电脑端） | `xingqu-web` | 电脑端官网页面 |
| 星趣官网（手机端） | `xingqu-h5` | 手机端官网页面 |
| 星趣PC客户端 | `xingqu-client` | 直播工具界面、场景与浏览器媒体预览 |

首页按最近更新排序，可按项目、设备类型及业务模块筛选，按 Ctrl+K 或 / 搜索。搜索支持多个以空格分隔的关键词。

本机打开「整理原型」可按项目、终端、模块及关键词筛选。未归档、最近访问、我的收藏和已归档的数量跟随筛选条件变化。通过「•••」可设为首页主推、置顶或归档。置顶只影响本机默认排序。收藏和归档只影响整理页，访客看不到这些设置。

本地和正式构建均使用白底手绘首页。主推先在本机试选，点击「用于下次发布」才将所选 ID 写入 [featured.json](src/data/featured.json)。将该文件随下次部署提交即可同步正式首页；按钮不会自动推送。仅本机 Vite 开发或预览服务支持写入。正式站、访客链接不提供整理入口。

搜索多个关键词用空格分开，匹配文字会标出。在本机按回车或打开结果会记住最近 5 个关键词组合，聚焦空搜索框可选择、移除或清空。访客页不展示或保存这些搜索记录。

「批量整理」可勾选或全选当前结果，统一收藏、取消收藏、归档或移出归档。筛选后隐藏的原型会取消选中。可在操作提示中撤销，或从「已归档」恢复原型，恢复时保留原有收藏。原型内容通过项目源文件维护，不提供在线协作编辑。

点击卡片打开原型，点击「需求文档」可直接打开该原型的需求文档（如 `/preview/live-pk-link?view=document`）。当前标签页刷新或从预览返回时保留搜索、筛选、排序、视图和滚动位置；整理页、首页和各项目分享页各自独立。筛选云麓或燃Live时，打开直播间重构、需求文档及分享单件时均带上对应演示版本。

## 桌面预览

桌面预览默认适应窗口。云麓活动统计、运营数据概览和星趣 PC 客户端按画布可用尺寸完整展示。官网和手机页面保留原有滚动，短视频可通过顶栏下拉框切换页面。直播间三端共享工具区下方的空间。

顶栏可调整比例或按数字 0 恢复适应窗口。按 D 切换原型与需求文档；Shift + ← / → 按列表顺序切换上一个 / 下一个原型，单件分享及输入时不触发切换。原型加载超过 15 秒可点击「重新加载」。缩放与切换文档不重载原型；旧双栏链接直接打开对应章节。「重置演示」需二次确认，直播间保留所选版本。

首页点「分享首页」可分享全部原型；选中项目后，右上角变为「分享项目」。弹窗中可切换范围、核对清单并预览访客页。项目链接展示该项目全部原型，不带入个人搜索词或筛选条件。从原型或文档返回时仍在该项目内。

卡片上的链接按钮可分享单个原型或对应的需求文档。预览页点「分享」还可以定位到可还原的演示步骤，或在阅读文档时选择「当前章节」。单件分享不显示首页导航，访客页不显示整理和分享工具。分享范围仅控制页面展示，静态站不提供访问权限控制。

分享默认使用正式站链接，未发布的内容不会自动上线。点击「改用本地链接」仅供本机调试。分享的是能重建的页面和演示参数，不是整个操作过程。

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
| 预览画布、可分享参数、章节定位 | [PreviewCanvas.vue](src/components/PreviewCanvas.vue)、[previewLocation.js](src/utils/previewLocation.js)、[previewGuides.js](src/data/previewGuides.js) |
| 静态封面及裁切 | [public/covers/](public/covers/)、[PrototypeCover.vue](src/components/PrototypeCover.vue) |
| 项目名称、分类、标签和页面导航 | [src/data/mockPrototypes.js](src/data/mockPrototypes.js) |
| 原型页面与交互 | [src/prototypes/](src/prototypes/) |
| 文档登记与通用阅读页 | [requirementsDocuments.js](src/data/requirementsDocuments.js)、[RequirementsPane.vue](src/components/RequirementsPane.vue) |
| 主站路由、原型入口打包 | [src/router/index.js](src/router/index.js)、[vite.config.js](vite.config.js) |

新增原型时，在 `src/prototypes/<项目 ID>/` 下建立页面入口，将项目加入原型登记表，并把同一个 HTML 入口加入 Vite 的 `rollupOptions.input`。有多页面导航时再配置 `pageStructure`。

登记时填写所属项目（`projects`，可多选）、业务模块（`module`）、卡片简介（`summary`）、封面地址（`coverImage`）及实际更新日期（`updatedAt`）。封面使用演示数据截图，不要包含真实账号或敏感信息。

### 文档

只有配置了 `requirementsDocument` 且登记了文档的项目，才在顶部显示「原型演示」和「需求文档」。文档按章查阅，切回原型不重新加载。直播间重构桌面预览的左右两栏常驻显示「开发目录」和「开发说明」，两侧可独立滚动，可从「查看对应需求」直达关联小节。文档的相关章节提供独立的可操作示例。

文档左侧可用 Ctrl+K 搜索标题、正文和表格，按方向键选择结果，回车定位，Esc 清除。分享链接保留章节位置，不包含搜索词。直播间文档的修订记录支持展开历史变更要点，本地对照只读，不产生发布记录。

云麓后台的[活动统计](src/prototypes/activity-statistics/activity-guide.md)和[运营概览](src/prototypes/admin-overview/overview-guide.md)共用轻量阅读页。文档内的「查看对应原型」另开标签页展示示例，不影响原页面的演示状态。两份文档以各自的 Markdown 为唯一正文，直接提供原稿下载，不设版本记录。

新增轻量文档时，在 [文档登记表](src/data/requirementsDocuments.js) 绑定原稿及章节配置，在 [原型列表](src/data/mockPrototypes.js) 填写同名文档键。原稿依次写一级标题、简介、二级章节及可选的三级标题，支持单行段落和简单表格。章节 ID、分组及示例参数见 [后台文档配置](src/data/adminGuides.js)。

直播间重构的正文在 PA 文档库维护；此仓库使用从 Markdown 生成的网页阅读包，不手改生成文件。更新方式见[直播间重构说明](src/prototypes/live-pk-link/README.md#内置文档)。

### 测试

```bash
node --test src/utils/browseMemory.test.js scripts/local-feature.test.js
node --test src/stores/library.test.js src/utils/portfolio.test.js src/utils/previewLocation.test.js src/utils/guideDocument.test.js
node --test src/prototypes/live-pk-link/session.test.js src/prototypes/live-pk-link/walkthrough.test.js
node --test src/prototypes/live-pk-link/workbench-scenes.test.js
```

新增或修改页面后，用本地预览核对入口、跳转和交互；改入口或路由时，再运行 `npm run build`。

## 云鲸单件分享

仅云鲸直播间使用 prototypeview.filingservice.cn 下的 /p/固定码/。正式站从卡片或预览页复制链接。个人站内打开为 /workspace/yunjing-banner；旧单件入口只转交文档和章节定位参数。其他原型路由不变。

独立访客页只打包云鲸演示、图片、需求文档及通用样式。执行 `node scripts/build-yunjing-view.mjs <空目录>` 可本地生成。发布先校验访客站 HTTPS 和 404，再将固定分享码注入个人站构建。分享码及备份保存在服务器 /var/lib/prototypeview.filingservice.cn 的 private 和 backup 子目录；迁移时一起保留，勿重新生成，勿提交到源码仓库。本机开发如需正式链接，用忽略提交的 .env.local 配置 VITE_YUNJING_CODE。

## 构建时的资源优化

Node.js 24 下先执行 `npm install`。主站构建和云鲸单件构建共用 [图片处理插件](scripts/prototype-images.mjs)，不覆盖源图，不改变离线 HTML 的内嵌方式。新原型的 PNG/JPEG 请放在对应源码目录，用 HTML、CSS 或 JS 静态引用。构建时对不小于 16 KiB 的静态图片尝试 WebP，变小才采用。已有 WebP、动图不重复转码。目录封面在原型登记表用 `coverImage: '/covers/文件名'` 指向原图，发布时只输出已登记的封面。

云鲸首页卡片和头像使用缩略图，直播间与照片查看使用原尺寸图片。直接打开需求文档链接时，首次切到演示才加载原型。访客页的 HTML 和固定文件每次校验，带内容指纹的资源缓存一年；访客站 Nginx 对文本启用 Gzip，主站的响应头仍由原有站点配置管理。

发布前运行 [资源测试](scripts/prototype-images.test.mjs)。本地复核时，将环境变量 `YJ_VIEW_DIR` 指向已生成的访客目录，再执行 `node --test scripts/prototype-images.test.mjs`。测试检查图片尺寸、资源引用和分享路径的允许范围。访客站首次迁移只接受仓库原版 HTTPS 配置，自动备份并校验；若服务器配置另有改动则停止，不覆盖。

## 部署

仓库的 [GitHub Actions 工作流](.github/workflows/deploy.yml) 配置为：推送到 `main` 后构建站点，并通过 SSH 将 `dist/` 上传到服务器。只做本地验收时，不推送 `main`。部署时需让主站的 `/dashboard` 和 `/preview/<项目 ID>` 等路由回退到 `index.html`，以支持直接打开和刷新。

### 直播间重构文档修订

网站和原型不编号，不记录网站版本。仅在直播间重构的「文档 → 版本管理」展示需求修订记录。该文档的网页、Word 和 Markdown 共用同一个需求版本号。只改网站、其他原型或部署工具时，不改动文档版本和修订日期。

仅当直播间重构需求有变更时，在 [releases/notes.json](releases/notes.json) 追加新的 ID、`scope: "requirements"` 和修订说明。成功发布后需求版本加 0.1，按北京时间记日期。重跑、发布失败和本地预览不升版。服务器保留当前构建标识用于核对文档下载，不生成网站修订条目。迁移时一并备份 `release-history.json` 与 `release-documents/`，其中 `live-pk-link/` 为文档下载目录，旧版文件保留原路径。
