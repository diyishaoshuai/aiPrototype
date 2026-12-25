// 每条路由的说明和入口与手机画面共用同一个标识。
const sections = [
['首页','home','browse',[
'home|直播首页|热门、PK、颜值、舞蹈、新人五个频道。|默认热门。三块活动横幅可滑动；有推荐时首位为大卡，无推荐时直接显示双列。点击主播进房，返回保留频道和位置。再点当前底栏入口回到列表顶部。|search hourRank following room ready',
'history|浏览记录|查看本次演示中进入过的房间。|按最近观看顺序排列，重复进入同一房间只显示一次。点击封面回访对应的直播间。|home room',
'hourRank|小时榜|本小时和上一小时的主播排行。|点击主播进入直播间；返回后保留时段。|home ranking room',
'safety|直播安全提醒|首页左侧横幅示例。|横幅点击打开对应内容，返回保留原位置。文案仅为原型示意。|home support',
'penalty|主播违规处罚规定|首页右下横幅示例。|进入规则页，返回恢复原频道。内容为示意，正式条款以平台公示为准。|home covenant',
'covenant|文明公约|首页右下横幅示例。|点击后展示公约示意，可查看安全提醒或联系客服。|home safety support',
'following|关注直播|查看关注的主播。|优先展示正在开播的人。取消关注后同步更新列表与个人主页。|home room follows',
'search|搜索主播|按昵称、ID 或靓号找人。|回车或点击搜索结果记入历史，点击「删除」可逐个删除或全部清空。浏览记录按最近进房顺序展示。|history profile room',
'ranking|榜单|按榜单类型和统计周期查看排行。|切换榜单或周期同步更新前排及列表，点头像查看资料。|profile room',
'event|活动详情|首页「万粉达人挑战赛」活动页。|查看活动榜单，返回时保留首页位置。|ranking home',
]],
['直播间','tv','live',[
'room|观众直播间|左下角发言。单播时，点电话图标「连线」或四格图标「更多 → 连线」申请语音上麦。|在空白处上滑看下一位、下滑看上一位。拖动活动入口不会切房，在公屏松手靠右展开。点礼物进度直接选中目标礼物。|gift tools mic viewerPK liveEnded demo',
'viewerPK|观看 PK|观众视角的PK 对战。|本房主播在左；切到对方房间时，分数随主播换位，倒计时不重置；观众可送礼，不显示主播操作。|room gift playing',
'miniApps|互动玩法|从观众直播间「更多 → 互动玩法」选择玩法。|选玩法查看游戏服务须知。未勾选协议不能进入；暂不参与回列表。仅演示房内入口，不启动真实游戏。|room tools gift',
'liveEnded|直播已结束|从观众视角查看下播页。|可以关注原主播、切换直播或回到首页。|room home',
'card|主播资料卡|在房间内快速了解主播。|关注状态与个人主页同步，私信和资料页返回后仍在房间。|profile chat',
'viewers|在线观众|查看本场在线用户。|点击用户查看资料，关闭面板不影响当前观看。|card profile',
'heat|直播间榜单|从热力榜查看房间贡献。|可切换趣味榜和奢侈榜，以及日、周、月榜。仅展示本人的贡献流水。|ranking card',
'guildHosts|公会主播列表|从房间公会入口打开主播列表。|沿右侧封面列表上下浏览，未开播点头像看主页，直播中点封面进房。关闭后保留当前直播间。|room guild profile',
'guild|公会主页|从直播间进入公会查看旗下主播。|选择开播成员进入对应房间，未加入公会的主播不显示入口。|profile room',
'speak|公屏发言|点「聊一聊…」，在键盘上方输入内容。|点发送或按回车，收起键盘并把消息追加到本房公屏。空白内容不能发送。点直播画面或按 Esc 只收起键盘。|room tools',
'tools|直播工具|私信、特效、声音、震动、清屏、字体大小、分享和互动玩法。|开关仅影响本次演示，清屏后点屏幕恢复，活动位置保持不变。|effects font share miniApps',
'effects|特效设置|调整本地特效显示。|开关与直播间内送礼连击展示联动，不影响礼物扣款。|gift tools',
'font|字体大小|调整公屏文字大小。|切换后预览大小并同步房间，公屏范围随内容重算。|speak tools',
'share|分享直播间|展示房间分享渠道和分享卡片。|点渠道仅预览，不唤起外部应用或发送消息。|room profile',
'gift|礼物面板|给当前主播选择趣味、推荐、互动或背包礼物。|弹窗高度固定，可在列表内上下滑动查看更多礼物。互动宝箱可赠送 1 或 5 个；点「礼物说明」查看概率，换箱重置数量。赠送成功才扣款并展示本组流水，背包仅扣库存。|wallet bag hall',
'mic|申请连麦|模拟观众从申请到上麦及下麦。|观众发出申请后可取消，主播在自己的手机上同意或拒绝。同意后出现麦位，可静音、下麦。|onmic room',
'onmic|连麦中|房间内保留主播画面与观众麦位。|麦克风按钮仅控制演示标识。结束连麦后回到观看，不退出房间。|room mic',
'roomMail|房内私信|在直播间内查看消息和私信。|打开会话后返回原房，不改变活动位置。|chat messages',
'demo|Banner 手势演示|分步演示活动入口。|云鲸盛典仅展示，不跳转。可拖动、贴边收起，点击竖排标签可展开。|room',
]],
['开播与管理','video','broadcast',[
'ready|开播准备|编辑封面、标题、定位、资料卡和礼物菜单。|切换美颜、礼物菜单或开播类型保留标题。标题不可为空，不调用摄像头。|verify hostCard giftMenu beauty host',
'hostCard|完善主播资料|编辑开播资料卡。|填写身高、体重和才艺。开启展示并保存后在主播公屏查看，关闭面板放弃未保存的修改。|ready host',
'giftMenu|礼物菜单|关联礼物和菜单名称。|添加至少一项后开启；开播前和直播中使用同一份菜单。移除最后一项后自动关闭。|giftEntry ready host',
'giftEntry|添加礼物|选择关联礼物并填写菜单名称。|限 1 至 6 个中文或英文字母，保存后返回菜单。|giftMenu',
'hostGifts|礼物|主播查看礼物分类。|切换分类查看礼物和金币价格，进入礼物菜单管理关联项。此处不执行送礼。|giftMenu host',
'coHost|主播连线邀请|从「PK → 主播连线」选择互关主播。|可按昵称或 ID 搜索。普通邀请不可撤回，对方有 10 秒接受或拒绝。接受后进入普通连线，不自动开始 PK。|host linked pk',
'audioFx|音效|预览人声效果选项。|仅演示选中状态，不处理实际声音。|panel host',
'beauty|美颜与滤镜|美颜模板、美颜、画质调整和滤镜。|预览效果同步到自己的直播画面，重置后恢复原图。|ready host',
'host|主播直播间|点「PK」邀请主播连线或发起 PK，点「连线」管理观众上麦。|主播连线或 PK 中隐藏观众连线入口。右上角可取消或确认关闭直播间。|coHost requests panel pk finish',
'panel|更多功能|主播直播中可用的 13 项工具。|开关仅作用于本次演示，翻转与镜像不翻转文字、按钮或对方画面。|manage audioFx beauty giftMenu roomMail effects font share',
'manage|房管与黑名单|主播可查看管理名单和限制名单。|添加、取消房管或解除限制均更新本地名单，不修改真实账号。|moderate blockWords requests host',
'moderate|禁言与黑名单|管理直播间内受限的用户。|按处罚类型切换列表，可在原列表解除限制。|manage blockWords',
'blockWords|屏蔽词管理|设置本直播间屏蔽词。|添加屏蔽词，空白或重复不保存。点击词条可移除；下方可管理房管。|manage moderate',
'requests|观众连线管理|点主播底栏「连线」查看申请消息、邀请观众或设置权限。|有申请时显示红色角标。主播可同意、拒绝或主动邀请，连线后点麦位管理。|host manage',
'pk|发起 PK|选择随机匹配或指定在线主播。|匹配成功后双方确认；自己接受而对方拒绝时按原时限继续匹配。两边可分别发起匹配。|match playing',
'match|匹配与确认|在 30 秒匹配期内模拟遇到对手。|完整演示请从「发起 PK」点「发起随机PK」，再到另一部手机点「PK → 发起随机PK」。双方接受才开局；随机匹配被对方拒绝时保留已等待时长。|pk playing',
'playing|PK 对战|按本局参赛人数分屏，显示各自得分和剩余时间。|可快进到结算；对战中打开直播工具，倒计时不中断。|result host',
'result|PK 结算|保留对手和本次结果，进入赛后倒计时。|再邀被拒时剩余时间不重置；双方同意后重新开局。关闭结算或倒计时结束，回到普通连线。|linked playing',
'linked|主播连线|保留连线主播的分屏，不再计算比分。|点「PK」邀请对方开战或寻找更多主播。退出连线需再次确认。已有结算时可查看「上场结果」。|pk host',
'finish|下播确认|确认是否结束模拟直播。|取消不影响当前房间，确认后查看本场汇总。|report host',
'report|本场直播数据|查看开播时段、收获积分、新增粉丝、观众人数、观看粉丝和送礼人数。|确认下播后可进入主播中心，或点击「返回首页」。本场时长、收礼笔数跟随演示；其他指标仅作示例。|home anchor',
]],
['动态','explore','community',[
'feed|云鲸广场|切换推荐和关注，浏览图文动态。|关注、点赞和评论与个人页同步。点击图片看大图，点击正文或评论进详情。发布入口在「我的 → 我的动态」。|publish detail profile myfeed',
'complaint|举报|举报动态或个人主页。|第一步单选原因，第二步可补充描述，演示提交不发送到平台。|feed profile',
'publish|动态编辑|输入正文，选择示例图片，再发布。|正文和图片至少提供一项，可更换或移除配图，发布后回到列表顶部。|feed myfeed',
'detail|动态详情与评论|查看正文、图片、点赞和评论。|空评论不提交；发送后展示本人头像和昵称，同步评论数。|picture profile',
'picture|查看大图|黑底预览动态配图或个人主页照片。|单击照片或黑色区域关闭。双击照片放大，再双击还原；放大后可拖动查看。长按照片可模拟保存，不写入相册。|feed detail profile',
'myfeed|我的动态|只展示自己发布的内容。|尚未发布时可直接写第一条，有内容时可查看详情。|publish detail',
]],
['消息','msg','community',[
'messages|消息列表|分类通知和最近会话。|右上角进入客服。未读数显示在会话右侧，点开后只清除对应未读数。通讯录和全部已读仅供目录演示。|inboxSearch contacts system guildNotice accountNotice discipline chat support',
'inboxSearch|搜索消息|按昵称、ID 或靓号查找用户。|点击搜索或回车查询，也可按已有私信筛选，进入会话时定位并高亮匹配的消息。|messages chat',
'noticeDetail|通知详情|展示来源、时间和完整内容。|从分类列表点入，返回后保留列表位置。工资到账的签收仅在本次演示生效。|system guildNotice accountNotice discipline',
'guildNotice|公会消息|查看公会通知。|从通知详情可前往公会中心。|messages noticeDetail union',
'accountNotice|账户通知|查看账户变动。|工资到账通知可模拟签收，签收后可查看结算明细。|messages noticeDetail wage',
'wage|结算明细|展示结算时间、项目及到账状态。|本页只演示查看，不发放积分。|accountNotice points',
'discipline|处罚通知|展示处罚信息和反馈渠道。|可查看规则与前往问题反馈。|messages noticeDetail penalty feedback',
'contacts|通讯录|从关注和粉丝中选择私信对象。|选中用户直接打开对应会话。|messages follows',
'system|系统消息|按时间展示系统通知。|仅展示示例公告，不读取真实聊天记录。|messages noticeDetail support',
'chat|私信会话|查看双方气泡、输入消息和打开对方主页。|发送仅追加到本地会话；最近会话移到顶部并显示最新消息。|profile messages',
'support|联系客服|展示客服会话与人工服务时间。|可输入问题并看到本地发送状态，不实际联系客服。|feedback',
]],
['我的与资料','me','personal',[
'me|我的|头像可看大图，点击「个人主页」进入本人主页。|昵称、ID 和等级不跳转。关注与粉丝可打开列表，获赞与评论仅展示数字。公会长同时拥有开播和管理公会权限。|mine wallet store settings',
'mine|个人主页|展示相册、头像、ID、双等级、资料与动态。|点击头像或封面查看大图。缩略图切换封面，右上角更多可分享。「关于我」下方展示财富等级、主播等级、所属公会及礼物展馆。|edit hall myfeed',
'edit|编辑资料|编辑头像、昵称、简介和个性标签。|形象展示最多 3 张照片。不能保存空昵称，返回丢弃本次编辑，包括标签。|mine tagEdit',
'tagEdit|个性标签|管理个人主页展示的标签。|常用标签可多选。自定义标签可添加、删除。从主页进入可直接保存；从编辑资料进入时需再保存整份资料。|edit mine',
'profile|他人主页|从搜索、动态或房间查看主播资料。|点击封面看大图。关注与取消关注同步更新粉丝数。可私信、查看展馆、分享主页，开播时支持进房。|hall chat room share',
'follows|我的关注|查看并管理关注的主播。|取消关注同步更新首页与我的关注数。|following profile',
'fans|我的粉丝|查看关注自己的用户。|回关后同步显示在我的关注。|follows profile',
'hall|礼物展馆|展示甄选、巅峰展馆和点亮进度。|每周一零点重置，点已点亮的礼物查看冠名记录。|hallRule naming',
'naming|冠名用户|查看指定礼物冠名人和本周贡献。|只有已点亮的礼物显示冠名入口。|hall profile',
'hallRule|展馆规则|说明礼物点亮周期和展馆晋级。|次数仅用于本地展示，切换周期不累加。|hall',
]],
['钱包与收益','wallet','assets',[
'wallet|我的钱包|选择金币充值面额和支付方式。|面额与金额联动。确认后只增加示例余额，不创建订单或拉起支付。|points rechargeLog pay',
'pay|充值确认|核对账号、支付方式和到账金币。|取消不入账。模拟成功只记一笔，不能用前进重复提交，返回后可继续送礼或购买。|wallet rechargeLog',
'rechargeLog|充值记录|按时间倒序展示充值。|按日期筛选，点开核对完成时间、到账金币、实付金额和渠道。|wallet agentLog',
'points|积分与兑换|查看积分余额，输入兑换积分并预览可得金币。|参照当前钱包展示 6% 手续费。只接受正整数，超出余额或可得金币不足 1 枚时不记账。|exchangeLog withdraw wallet',
'exchangeLog|兑换记录|查看兑换的积分和实际到账金币。|兑换成功增加一条记录，取消或输入错误不记录。|points',
'withdraw|积分提现|展示积分提现表单和可用积分。|分个人和对公，确认页核对收款类型、账户尾号和提现积分。返回修改不记账。|withdrawLog points',
'payee|收款信息|核对个人银行卡或对公收款账户。|只有示例信息，确认后回到提现页；两类收款方式独立。|withdraw',
'cashDetail|提现详情|查看申请进度或退回原因。|切换演示结果仅同步对应记录的状态，不改余额。退回后可按原账户类型重新申请。|withdrawLog withdraw',
'agentLog|代充记录|查看代充订单。|按日期筛选演示订单，点击查看明细。|rechargeLog wallet',
'withdrawLog|提现记录|按提交时间查看提现情况。|按账户类型筛选，点击记录查看该笔申请的进度。|withdraw',
'invite|邀请收益|查看收益与邀请记录，预览分享。|绑定演示码为 YJ1024。分享及海报保存仅模拟反馈，不向外发送。|inviteList invitePoster bindCode reward',
'invitePoster|邀请海报|展示邀请码和分享方式。|复制示例邀请码或模拟分享，不访问联系人。|invite inviteList',
'bindCode|绑定邀请人|输入邀请码并核对邀请人。|有效示例码为 YJ1024，二次确认后本次演示不可重复绑定。|invite',
'reward|领取邀请收益|选择金币或积分后核对领取内容。|同一笔只能演示领取一次，失败可重试。|invite inviteList',
'inviteList|邀请明细|查看受邀用户及收益情况。|可切换邀请用户与收益记录。|invite',
]],
['装扮与成长','store','assets',[
'store|商城|浏览座驾、进场、靓号、头像框、特权及气泡。|查看价格、期限和获取方式。活动获取道具不能直接购买。|product bag numberShop purchaseLog',
'purchaseLog|购买记录|查看本次演示购买的装扮。|核对商品名称、有效期与金币数，点记录直接查看并佩戴对应装扮。|store bag',
'numberShop|商城靓号|按位数选靓号，可筛选豹子、顺子。|输入 3 至 7 位数字搜索，点击号码从底部预览效果。未达标不可领取，达标后需二次确认。升级后可重新申请，更换成功再替换原靓号。充值条件为云麓参考示例。|store bag wallet',
'product|商品详情|查看装扮预览和有效期。|显示购买后余额或还差的金币。充值返回需再次确认购买。已拥有时直接管理装扮。|store bag wallet',
'bag|装扮背包|查看已经获得的装扮和使用状态。|与商城互切保留分类。同类只佩戴一个，切换后旧装扮自动卸下。|wear store',
'wear|佩戴预览|选择道具查看佩戴效果。|佩戴与取消同步背包，头像框同步个人主页，气泡同步本人私信。|bag mine',
'level|我的等级|展示用户和主播的等级及进度。|切换身份显示相应的经验进度，示例数字不作为平台计算配置。|noble profile',
'noble|贵族系统|浏览各级贵族及专属权益。|点击权益查看预览，返回保留选择。右上角查看规则。|privilege',
'privilege|贵族权益|选择权益查看适用范围和示意。|保留入口等级，当前示例展示未解锁状态。|noble',
]],
['主播与公会','people','broadcast',[
'verify|实名认证方式|未认证账号访问主播功能时展示。|选择人工审核或机器审核。演示中不上传照片、不填写真实身份信息。|manual machine',
'manual|人工审核|展示人工审核所需资料的步骤示意。|使用演示资料查看待审核状态，实际流程以平台认证为准。|verify anchor',
'review|认证结果|资料提交后的审核状态。|审核中不可重复申请；未通过可重新提交，通过后继续进入原目标页。|manual machine ready',
'machine|机器审核|点击示例资料预览自动核验流程。|不调用真实识别服务，可预览认证后页面。|verify ready',
'anchor|主播中心|查看今日、本周、本月数据和贡献榜。|手机内未认证时先认证。礼物流水与到账积分分开查看，左侧目录可直达示例。|ready stats earnings wage union',
'stats|直播数据|默认查看今天，可选择开始和结束日期。|按天展示开播时长及流水。点当天数据详情查看当日汇总及礼物详情。|summary earnings anchor',
'summary|数据详情|区分主播中心所选周期汇总和直播数据单日详情。|流水、收获积分分别展示。可继续查看推荐礼物明细。|stats earnings anchor',
'earnings|直播礼物明细|查看赠送人、数量和每笔流水。|个人明细按日期切换，从公会进入则只展示所选主播今日的收礼明细。|anchor stats guildDesk',
'union|公会中心|查看公会归属或申请加入。|审核中不可重复提交，加入后按所属公会显示编号和公告。|applyGuild newGuild guildDesk guild',
'newGuild|创建公会|展示公会申请所需资料。|只使用示例资料，模拟提交后回到公会中心等待审核。|union applyGuild',
'guildDesk|公会管理|查看公会周期数据及今日主播明细。|公会长可搜索、解绑主播，处理入会审核和调整推荐礼物分成。新成员不直接计为开播。解绑仅展示反馈，不改动名册与流水。|union earnings memberFind guildBoard',
'memberFind|查找主播|按昵称或编号查询并发出邀请。|已经邀请的用户不重复发送。仅演示，不发真实邀请。|guildDesk',
'guildBoard|公会公告|查看公会通知。|公会长可以编辑发布，普通成员仅可查看。|guildDesk',
'quitGuild|退出公会|核对退会状态。|存在限制时说明原因，允许退出时二次确认，确认后展示反馈，保留原公会和身份。|union guildDesk',
'applyGuild|申请加入公会|按名称或编号查询公会并确认。|查无结果提示检查编号，模拟提交后显示待处理，避免重复。|union',
]],
['账号与设置','settings','account',[
'settings|设置|账号与安全、青少年模式、关于我们、投诉与建议、账号注销、清理缓存、退出登录。|账号与安全、青少年模式和退出登录各自独立分组。清缓存与退出仅影响本地演示。|security teen about feedback cancel clear logout',
'security|账号与安全|手机号绑定、实名认证和修改密码。|仅使用脱敏示例信息，不展示真实账号资料。|mobile verify password',
'mobile|手机号绑定|先验证原手机号，再验证新手机号。|两次验证均通过才换绑，第二步退出不更新号码。|security',
'password|修改密码|验证手机号，填写并确认示例密码。|两次不一致不能保存。重置完成后回到密码登录，修改完成后回到账号与安全。|security pwdLogin',
'teen|青少年模式|开启或关闭均需确认。|点打开或关闭，依次点按示例验证项再确认。取消不变更状态。开启后限制充值、赠礼和开播。|settings wallet',
'about|关于我们|展示云鲸标识和协议入口。|协议展示为原型说明，不代表正式上线条款。|terms privacy',
'feedback|投诉与建议|选择反馈类型并填写问题描述。|描述限 500 字，不能只填空格。最多添加 3 张示例图片。失败保留内容，成功后可在我的反馈查看本次演示记录。|support',
'logout|退出登录|退出当前演示身份。|取消留在设置，确认后进入模拟登录，不会退出手机上的账号。|login',
'cancel|账号注销|查看注销须知和确认状态。|演示仅到申请结果，不实际注销、不清空账号。|settings',
'clear|清理缓存|确认是否清理本地缓存。|只改变示例缓存值，不触碰电脑或手机文件。|settings',
]],
['启动与登录','lock','account',[
'splash|启动页|展示云鲸品牌启动画面。|点屏幕进入首次使用提示，已登录默认进入首页。|consent home',
'consent|首次使用提示|阅读用户协议和隐私政策。|同意后进入登录，也可返回启动页。|terms privacy login',
'login|登录与注册|使用演示身份预览登录流程。|勾选协议后可登录或注册。微信和 Apple 仅模拟授权，可取消返回。|code pwdLogin register',
'register|新用户注册|使用示例号码完成注册演示。|验证码通过后查看注册结果，进入示例首页。不创建真实账号。|login code home',
'code|验证码登录|通过模拟验证码完成登录。|获取后可手输 6 位或一键填入。60 秒内不可重复发送，过期后重新获取。|login pwdLogin home',
'pwdLogin|密码登录|预览已有账号登录。|点击填入示例密码。可切换验证码登录，或通过忘记密码重置。|login code password',
'terms|用户协议|展示协议阅读页的排版和入口。|返回原操作页，不自动勾选同意。|privacy',
'privacy|隐私政策|展示隐私政策阅读入口。|仅为示意，不要求任何设备权限。|terms',
]]
]
export const normalizeQuery=value=>value.toLowerCase().replace(/[\s·→＋+、，/]+/gu,'')
const shortcuts={
  mic:'连麦 观众上麦 申请上麦 下麦',requests:'连麦管理 邀请上麦 观众连线',coHost:'主播连麦 邀请连线',
  picture:'照片 图片 看图 双击放大 长按保存 相册',
  miniApps:'游戏服务须知 西游 星核远征 急速弯道 云虚宝箓',pk:'随机匹配 指定PK 邀请PK',match:'随机PK 拒绝续配 匹配超时',gift:'送礼 赠送 背包礼物 余额不足 互动宝箱 翠玉 赤焰 星耀 礼物说明',
  guildDesk:'公会长 主播管理 解绑主播 比例调整 分成比例 入会审核',quitGuild:'退会 退出公会',
  verify:'主播认证 开播认证',wallet:'金币充值',room:'直播间Banner 拖拽吸附',chat:'聊天 对话'
}
export function matchPage(key,q){
 const {group,name}=entries[key]
 return [key,group,name,...(shortcuts[key]||'').split(' ')].some(v=>normalizeQuery(v).includes(q))
}
export function matchStory(s,q){
 const terms={random:'发起PK PK匹配 随机PK',retry:'拒绝匹配 继续匹配',voice:'连麦 主播邀请',mic:'连麦 申请连线',refill:'余额不足 充值送礼',direct:'指定PK 邀请PK'}
 return [s.title,s.group,s.goal,terms[s.live],...s.steps.map(v=>v.title)].some(v=>v&&normalizeQuery(v).includes(q))
}
export const guildTab=q=>/比例|分成/.test(q)?5:/解绑|主播管理/.test(q)?2:/入会审核/.test(q)?4:0
export const entries={}
// 分享沿用同一个面板路由；有目标时，标题、开发说明和读屏标签均跟随目标。
export function entryFor(key,arg=''){
 if(key!=='share'||arg==='')return entries[key]
 const post=String(arg).startsWith('post:')
 const source=entries[post?'feed':arg==='mine'?'mine':'profile']
 return {...entries.share,group:source.group,chapter:source.chapter,name:post?'分享动态':'分享主页',
   description:post?'展示所选动态的作者和内容摘要。':'展示当前主页的头像、昵称和 ID。',
   links:post?['feed','detail']:[arg==='mine'?'mine':'profile']}
}
export const groups=sections.map(([group,symbol,chapter,rows])=>[group,symbol,rows.map(row=>{
  const [key,name,description,rule,related]=row.split('|')
  entries[key]={group,chapter,name,description,rule,links:related.split(' ')}
  return [key,name]
})])
