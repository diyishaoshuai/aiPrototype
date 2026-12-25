// 步骤定义指向原型本身的按钮：> 页面、! 演示操作、@ 演示时钟、# 示例输入。
const s=(cmd,title,result,expect,...branches)=>({cmd,title,result,expect,branches})
const f=(arg,...rest)=>s('flow:'+arg,...rest)
const t=(n,...rest)=>s('tab:'+n,...rest)
const g=(key,...rest)=>s('>'+key,...rest)
const state=(n,...rest)=>s('!flow:state:'+n,...rest)
const story=(title,goal,start,steps)=>({title,group,goal,start:typeof start==='string'?{key:start}:start,steps})
const back=(title,expect)=>s('back',title,'已返回上一层，原有操作状态保留。',expect)
const proofs=[0,1,2].map(i=>f('file:'+i,'上传第 '+(i+1)+' 份示例资料',i===2?'三份示例齐全，可以提交。':'未传齐前不能提交。'))
let group='直播间 · 多端联动'
function section(name){group=name;return []}
const live=(live,title,goal,demo)=>({live,group,title,goal,demo:demo.split(' '),steps:[]})
const launch=s('live','立即开播','进入主播端，预览页保存的设置继续生效。','host')
const drag=(title,result,path,options={})=>({...s('$#banner',title,result),drag:path,...options})
export const stories=[
 live('random','随机匹配 PK','两人分别加入匹配，匹配成功后还需双方确认。','A:open-pk A:random-join B:open-pk B:random-join A:random-accept B:random-accept V:gift V:present V:rooms V:visit:1 V:gift V:select:1 V:present skip'),
 live('link','主播连线 → PK','普通连线只是分屏聊天，发起 PK 后还需要对方接受。','A:open-pk A:pk-tab:anchor A:send:anchor B:accept B:start-pk A:kickoff-reject A:start-pk B:kickoff-accept V:gift V:present skip skip B:open-pk B:open-exit B:unlink'),
 live('rematch','赛后再来一局','从一局正在进行的 PK 开始。赛后 60 秒内可再战，拒绝不延长时间。','skip B:open-pk B:replay-send A:replay-cancel A:open-pk A:replay-send B:replay-accept skip skip B:open-pk B:open-exit B:unlink'),
 live('mic','观众申请上麦','观众可撤回申请，主播可同意或拒绝。上麦后可静音和下麦。','V:apply A:open-link A:reject-viewer V:apply A:accept-viewer V:guest-tools V:guest-mute V:guest-down V:guest-disconnect'),
 live('gift','送礼与进度联动','向正在观看的主播送出亲吻。送礼成功后同步扣减余额、显示公屏和更新目标。','V:gift V:present V:gift V:present V:gift V:present'),
 live('direct','指定邀请 PK','指定主播接受即可开局。超时或拒绝后，发起方可重新邀请。','A:open-pk A:send:pk skip A:send:pk B:accept'),
 live('refill','余额不足与补送','选择充值金额与方式，到账后重新打开礼物并手动赠送。','V:gift V:present V:charge:amount:1 V:charge:channel:1 V:charge:buy V:gift V:present'),
 live('retry','拒绝 PK 与续配','拒绝方退出，另一方在原截止时间内继续匹配。再次配对时两人都要重新接受。','A:open-pk A:random-join B:open-pk B:random-join A:random-accept B:random-cancel B:open-pk B:random-join B:random-accept A:random-accept'),
 live('multi','多人连线与全员确认','两人连线后邀请第三位主播，全部同意才进入多人 PK。','A:open-pk A:pk-tab:anchor A:send:anchor B:accept A:find-more A:add-host:2 V:remote-reply:2:yes A:prepare-multi:multi B:kickoff-accept V:remote-reply:2:yes skip'),
 live('voice','主播邀请观众上麦','主播从邀请连线列表发出邀请，观众响应后进入语音麦位。','A:open-link A:guest-tab:invite A:invite-viewer V:guest-accept V:guest-tools V:guest-down V:guest-disconnect'),
 live('approval','连线审批与麦位管理','主播切到无需审批，观众申请后直接上麦。主播点语音小窗查看资料、静音或断开，观众不退房。','A:open-link A:guest-settings A:permissions A:permission:direct A:close V:apply A:guest-seat:9 A:guest-profile A:guest-seat A:guest-host-mute A:guest-host-mute A:guest-down A:guest-disconnect'),
 live('spotlight','三人连线与画面放大','发起人邀请第三位主播，切换全员放大对象，取消后各房恢复原布局。','A:open-pk A:pk-tab:anchor A:send:anchor B:accept A:find-more A:add-host:2 V:remote-reply:2:yes A:close A:peer-card:2 A:toggle-focus:2 A:peer-card:1 A:toggle-focus:1 A:peer-card:1 A:toggle-focus:1'),
 ...section('直播间 · 活动入口'),
 story('Banner 拖拽与吸附','观察活动入口如何贴边、避开公屏和收起。可随时直接拖动。','room',[
   drag('沿右侧向上拖','松手后保留新高度，仍靠右显示。',[[.89,.36]]),
   drag('拖过中线，到左侧松手','入口吸附到左边。',[[.26,.36]]),
   drag('在右半区松手','入口回到右边，保持松手高度。',[[.73,.56]]),
   drag('在公屏内松手','即使已过中线，仍靠右展开。',[[.16,.91]],{chat:true}),
   drag('在公屏向左拖出边缘','公屏避让优先，不能收成左侧标签。',[[0,.94,-26]],{chat:true}),
   drag('经过公屏，向上拖离后松手','松手时已离开公屏，可以正常靠左。',[[.18,.93],[.15,.36]],{chat:true}),
   drag('沿左边继续向外拖','只留下竖排「活动」。',[[0,.36,-26]]),
   drag('向内拖动左侧标签','在原高度恢复展开，不打开活动。',[[0,.36,32]]),
   drag('向右拖出另一侧','超过右侧停靠线 20 个逻辑像素后收起。',[[1,.36,26]]),
   drag('轻触右侧标签','只展开，不进入活动。',[]),
   drag('轻触云鲸盛典','仅展示，不跳转、不弹提示，位置不变。',[]),
   drag('拖动后回到起点','已经发生拖动，不再触发点击。',[[.42,.42],[1,.36]]),
   drag('从右侧向内拖 8 个逻辑像素','达到拖拽阈值，松手只吸附。',[[1,.36,-8]]),
   drag('向上拖到顶','入口停在顶部信息区下方。',[[1,0,0,-24]]),
   drag('向下拖到底','不遮挡操作栏。',[[1,1,0,24]]),
   drag('模拟拖动中断','取消手势后恢复到上一次停靠位置。',[[.24,.35]],{interrupted:true})
 ]),
 ...section('主播开播'),
 story('开播前认证','模拟人工审核被退回、补齐资料和审核通过。','home',[
   s('broadcast:ready','点击开播','未实名时拦截开播。','verify'),s('certify','去认证','可选人工或机器审核。','verify'),
   g('manual','选择人工审核','使用示例资料，不调用相册。','manual',[g('machine','切到机器审核','无需真实证件。','machine'),f('fill','填入示例','检查资料。'),f('verifySubmit','提交机器审核','演示审核通过。','review'),f('reviewNext','继续开播','进入开播准备。','ready')]),
   f('fill','填入示例资料','资料齐备后提交。'),...proofs,f('verifySubmit','提交审核','等待审核结果。','review'),
   state(1,'模拟审核驳回','显示未通过原因，并可以重新提交。','review',[state(2,'直接审核通过','可继续原开播流程。','review'),f('reviewNext','继续','回到开播准备。','ready')]),
   f('reviewNext','返回原审核方式','仍是人工审核。','manual'),f('fill','重新补齐资料','使用新的示例提交。'),...proofs,
   f('verifySubmit','再次提交审核','重新进入审核中。','review'),state(2,'模拟审核通过','认证成功。','review'),f('reviewNext','继续开播','回到最初的开播目标页。','ready')
 ]),
 story('主播数据与礼物','从本周汇总切到单日，分清周期、贡献榜和礼物流水。','anchor',[
  t(1,'切换本周','按本周口径查看流水和时长。'),f('period','查看周期详情','这里汇总整个周期，展示推荐礼物。'),back('回主播中心','anchor'),
  f('leader','打开贡献榜','默认趣味榜，时间范围沿用本周。'),s('rankType:1','切换推荐榜','榜单按礼物分类重新汇总。'),s('back','点左上角返回','返回主播中心，仍显示本周数据。','anchor'),
  g('stats','进入直播数据','即使之前查看本周，这里也默认只看今天。'),f('day:0','查看今日记录','只看这一天的流水、时长和收获积分。','summary'),g('earnings','查看单日礼物明细','逐笔展示赠送人和流水。'),s('earnDay:1','切换到昨天','日期、逐笔记录与合计同步变化。')
 ]),
 story('资料卡与礼物菜单','配置公屏资料卡和节目，开播后检查入口及撤下效果。','ready',[
   g('hostCard','打开主播资料','当前是预览阶段。'),s('studio:cardSwitch','开启资料展示','保存前只是草稿。'),s('#studio-talent=小提琴','填写才艺','示例才艺为小提琴。'),s('studio:saveCard','保存资料','进入直播后展示。','ready'),
   g('giftMenu','打开礼物菜单','空菜单不能直接开启。'),s('studio:newItem','添加礼物','需选择礼物和菜单名称。'),s('#studioGift=2','关联一件礼物','选择礼物不会扣费。'),s('#studioTitle=听首歌','填写菜单名称','名称限六个汉字或英文字母。'),s('studio:saveItem','保存并检查菜单','刚才的条目已出现。','giftMenu'),s('studio:toggleMenu','启用菜单','开播后显示菜单入口。'),launch,
   s('$.studio-chip','从直播间管理菜单','与开播前是同一条记录。'),s('studio:delete:0','移除唯一的条目','菜单已自动关闭。'),back('回到直播间看效果','host')
 ]),
 story('更多工具与美颜','在主播端设置音效、镜像和美颜，返回后检查画面。','host',[
   s('nav:panel','打开更多','共 13 项工具，和观众端区分。'),s('toggle:mute','关闭麦克风','静音状态仅用于演示。'),s('toggle:mirror','切换镜像','画面翻转，文字方向不变。'),
   s('nav:audioFx','打开音效','不调用电脑麦克风。'),s('studio-voice:2','选择录音棚','只演示选中状态。'),back('完成音效设置','panel'),s('nav:beauty','进入美颜','可独立设置四组效果。'),t(2,'切到画质调整','查看画面预览。'),s('studio-look:1','调亮画面','画质调整已选中明亮。'),back('完成调整','panel'),back('查看主播画面','host')
 ]),
 story('房管与屏蔽词','通过靓号添加房管，验证重复屏蔽词不能保存。','anchor',[
   g('blockWords','打开直播管理','查看屏蔽词及管理员。'),f('adminPanel','添加管理员','从粉丝中搜索。'),s('#adminQuery=666888','输入靓号','使用示例靓号 666888。'),f('query:adminQuery','搜索房管','筛出对应账号。'),f('addAdmin:0','设置管理员','该账号进入管理员名单。'),f('wordInput','添加屏蔽词','输入区域展开。'),
   s('#word=测试词','填写示例','最多 20 字。'),f('addWord','提交词条','列表新增一条。'),f('wordInput','再次添加','检查重复保护。'),s('#word=测试词','输入同一个词','本次输入与上次相同。'),f('addWord','验证重复拦截','未增加重复词条。')
 ]),
 story('禁言与黑名单','分别解除禁言和拉黑，不混淆两类名单。','panel',[
   s('nav:manage','进入直播管理','查看本房间名单。'),s('nav:moderate','打开受限名单','默认展示禁言。'),f('free:3','解除一位用户的禁言','对应的禁言记录移除。'),t(1,'切换到黑名单','不会因为解除禁言而清空黑名单。'),f('free:7','移出黑名单','本次演示的黑名单已清空。')
 ]),
 story('开播准备与麦位管理','调好画面后开播，分别处理两位观众的上麦申请。','ready',[
   s('#streamTitle=今晚听你点歌','编辑直播标题','稍后打开美颜面板，检查标题是否保留。'),g('beauty','打开美颜','切换不同的效果。'),t(3,'切换到滤镜','查看预览画面。'),s('studio-look:2','选择暖阳','画面呈现暖色效果。'),back('返回开播准备','ready'),launch,
   s('nav:requests','点「连线」查看申请','按用户分别处理申请。'),s('deny:3','拒绝第一位','其他申请不受影响。'),s('allow:4','同意第二位','该观众上麦，回到直播间。','host'),
 ]),
 story('主播查看礼物','从开播端查看礼物，不给自己送礼。','host',[
  s('nav:hostGifts','查看主播端礼物','本面板没有赠送按钮。'),t(1,'切换推荐礼物','查看礼物和价格。'),g('giftMenu','打开礼物菜单','可管理关联项。'),back('返回礼物列表','hostGifts')
 ]),
 ...section('发现与互动'),
 story('找主播与回访','从空结果改搜靓号，进房再回访。','home',[
   g('search','搜索主播','可搜索昵称、ID 或靓号。'),s('#query=未匹配用户','输入无匹配关键词','列表展示空结果。'),s('#query=666888','改搜靓号 666888','命中小满同学。'),
   s('room:0','进入直播间','访问会留下浏览记录。','room'),s('$#leave','退出房间','返回搜索页。','search'),s('#query=','清空搜索框','显示历史入口。'),g('history','查看浏览记录','刚看过的主播出现在列表中。'),s('room:0','回访刚才的主播','从记录重新进房。','room')
 ]),
 story('榜单与活动入口','查看不同小时的主播排序，再从榜单进入房间。','home',[
   g('hourRank','打开小时榜','默认本小时。'),t(1,'查看上一小时','排名和榜首同步切换。'),s('room','点击看直播','打开该主播的房间。','room'),s('$#leave','退出房间','返回上一小时榜单。'),back('返回首页','home'),g('event','打开万粉达人挑战赛','查看挑战赛榜单。'),t(1,'切换榜单','统计对象随标签切换。')
 ]),
 story('进房、关注与送礼','查看资料、关注主播，再选择背包礼物观察库存变化。','home',[
   s('room:0','进入热门直播间','当前主播为小满同学。','room'),s('$.bio','点击主播头像','打开主播资料卡。','card'),s('follow:0','关注主播','关注按钮即时切换。'),back('回房核对关注','room'),
   s('nav:gift','打开礼物','默认展示可选礼物。'),t(3,'切换背包','背包展示剩余库存。'),s('#quantity=10','选中 10 个','使用库存而非金币。'),s('give','赠送背包礼物','公屏显示本次赠礼。','room'),s('nav:gift','再次查看礼物','核对金币数。'),t(3,'查看剩余库存','原有 12 个，送出 10 个后剩 2 个。'),s('#quantity=10','再选 10 个','数量超过库存。'),s('give','验证库存不足','留在原面板，库存不再扣减。','gift')
 ]),
 story('房内查看与互动','先发公屏消息，调整字号，验证离开面板后消息仍在。','room',[
  s('nav:speak','打开公屏输入','当前仍在直播间内。'),s('#typed=今晚一起听歌吧','输入问候','文字不会发给真实用户。'),s('send','发送到公屏','消息出现在本房公屏。','room'),s('nav:tools','打开更多','这里是观众端工具。'),s('nav:font','打开字体大小','查看示例文字。'),s('size:2','选择大号','样例字号改变。'),back('回到工具','tools'),back('回看公屏','room'),s('$.live-ranks>span:first-child','打开热力榜','切换礼物范围。','heat'),t(1,'查看另一个榜单','仅自己的贡献流水可见。')
 ]),
 story('发布动态与互动','发布图文后，检查点赞、评论和返回列表的同步。','myfeed',[
   g('publish','编辑新动态','当前使用示例账号。'),s('#draft=今晚八点，一起听歌','填写正文','选择配图时文字保留。'),s('open-images','打开示例相册','不访问电脑相册。'),s('post-image:0','选择一张图片','已选中示例图片。'),s('open-images','完成选图','图片和正文都保留。'),s('publish','发布到我的动态','新内容显示在第一条。','myfeed'),s('like:4','给新动态点赞','点赞数增加。'),g('detail:4','查看新动态','详情与列表使用同一内容。'),s('#typed=不见不散','填写评论','评论尚未提交。'),s('comment','发送评论','评论数更新。'),back('回到列表核对','myfeed')
 ]),
 story('举报动态','只对他人动态演示举报，返回可修改原因。','feed',[
   g('detail:1','进入他人动态','显示动态详情。'),s('post-options','打开更多','显示举报入口。'),s('flag-post','选择举报','先选择原因。'),f('reason:1','选择第二项原因','已勾选原因。'),f('describe','进入补充说明','可再返回修改。'),back('返回查看已选原因','complaint'),f('describe','再次进入说明','继续补充。'),s('#reason=示例反馈内容','填写说明','仅作演示。'),f('report','提交本地示例','回到动态详情，不实际提交举报。','detail')
 ]),
 story('消息、搜索与私信','搜索消息内容进入私信，发送后回到列表核对最新一条。','messages',[
   s('nav:inboxSearch','打开消息搜索','支持昵称、ID 和聊天内容。'),s('#inbox=直播','查找关键词','准备按内容查找。'),f('query:inbox','执行搜索','展示匹配的会话。'),g('chat','查看匹配会话','命中文字高亮。','chat'),s('#typed=晚上八点见','输入一条私信','只在本地演示。'),s('send','发送私信','消息追加到会话底部。'),back('返回搜索结果','inboxSearch'),back('回列表核对置顶会话','messages'),s('!read','模拟全部已读','未读角标同步清除。')
 ]),
 story('系统与公会通知','单独读公会消息，其他类别的状态保持独立。','messages',[
   g('guildNotice','打开公会消息','只清除公会未读标记。'),g('noticeDetail','查看消息详情','展开通知正文。'),back('回消息分类','guildNotice'),back('返回消息首页','messages'),g('system','查看系统消息','系统通知单独展示。'),g('noticeDetail','查看系统通知正文','可返回原列表。')
 ]),
 story('关注与动态回访','从关注列表取消关注，再从我的动态回访原文。','me',[
   g('follows','查看我的关注','进入关注关系页。'),s('follow:2','取消关注橘子汽水','关注状态更新。'),back('回到我的','me'),s('nav:myfeed','查看我的动态','查看本人发布的动态。','myfeed'),g('detail','回访原动态','查看该条动态正文。'),g('picture','查看动态大图','大图可以关闭。'),back('回到原动态','detail')
 ]),
 story('照片查看与保存','单击关闭大图，双击切换缩放，长按调出保存菜单。','feed',[
  g('picture:mic','点开动态照片','照片以原比例显示在黑底上。','picture'),
  {...s('$.j-photo-full','双击照片放大','放大后可拖动查看细节。'),photo:'zoom'},
  {...s('$.j-photo-full','再次双击还原','恢复完整照片。'),photo:'zoom'},
  {...s('$.j-photo-full','长按照片','出现保存照片与取消选项。'),photo:'hold'},
  s('photo-save','保存照片','仅演示保存反馈，不写入相册。','picture'),
  s('back','单击照片或黑色区域','关闭大图，返回原浏览位置。','feed')
 ]),
 story('个人主页与资料','演示两级保存：标签保存回编辑页，资料保存后主页才更新。','me',[
   s('nav:mine','进入本人主页','只有自己可编辑资料。'),g('edit','编辑资料','先改昵称。'),s('#nick=鲸落听风','修改昵称','修改尚未保存。'),s('nav:tagEdit','编辑个性标签','当前仍处于资料草稿中。'),f('newTag','添加自定义标签','可输入新的个性标签。'),s('#tag-input=唱歌达人','填写示例标签','名称有效后才可保存。'),f('addTag','添加标签','新标签回到选择区。'),f('saveTags','保存标签选择','回到编辑资料，还需保存整份资料。','edit'),s('save','保存个人资料','主页显示新昵称。','mine',[back('放弃本次修改','mine')])
 ]),
 story('安全入口与客服','从首页进入安全说明，查看违规处置和客服入口。','home',[
  g('safety','查看安全提醒','直播安全提示。'),back('回到首页','home'),g('penalty','查看处罚规定','可继续查看文明公约。'),s('nav:covenant','阅读文明公约','文明互动说明。'),s('nav:support','进入客服','仅演示本地咨询。'),s('#typed=请问在哪里查看直播规范','示例咨询','不联系真实客服。'),s('send','发送示例','消息显示在客服会话。')
 ]),
 story('观众列表与公会换房','从在线列表回到房间，再浏览同公会主播。','room',[
  s('$#watching','查看在线观众','展示本房间当前观众。','viewers'),g('card','打开一张资料卡','展示所选用户资料。'),back('回到在线列表','viewers'),back('返回直播','room'),s('$.guild','打开公会侧栏','展示同公会主播。','guildHosts'),s('room:5','进入同公会直播间','直接切房，未叠加多层返回。','room')
 ]),
 story('房间工具与私信','从直播间发私信，再回到原房间查看特效开关。','room',[
  s('nav:tools','打开工具','查看观众可用工具。'),s('nav:effects','打开特效','分别控制送礼、进场、飘条。'),s('toggle:effects','关闭礼物特效','不影响其他开关。'),back('返回更多','tools'),s('nav:roomMail','打开房内消息','与消息列表共用会话。'),g('chat','进入一条私信','仍保留房间状态。'),s('#typed=我在直播间等你','输入私信','只存入本次演示。'),s('send','发送消息','会话摘要已更新。'),back('回到房内消息','roomMail'),back('返回工具','tools'),s('nav:share','打开分享面板','可预览分享渠道。'),s('channel-share:0','选择微信好友','不实际向外分享。')
 ]),
 story('互动玩法与返回','在直播间点更多查看玩法，阅读协议，分别演示暂不参与和同意进入。','room',[
  s('nav:tools','打开更多','互动玩法在直播工具下方。'),s('play-choice:1','选择星核远征','显示该玩法的游戏服务须知。'),s('play-terms','查看协议','在房内打开协议。'),s('play-back','返回须知','未替你勾选。'),s('play-back','暂不参与','仍在更多面板。'),back('收起更多','room'),
  s('nav:tools','再次打开更多','在互动玩法区选择另一款玩法。'),s('play-choice:3','选择云虚宝箓','须知显示当前玩法名称。'),s('play-enter','未勾选时尝试进入','先提示阅读并勾选。'),s('play-check','勾选协议','仅代表本次模拟。'),s('play-enter','同意并进入','展示玩法入口，不启动真实游戏。'),s('play-back','关闭玩法','回到更多面板。'),back('返回直播间','room')
 ]),
 story('互动礼物与宝箱','切换宝箱、查看概率、修改数量并送出，核对本房公屏。','room',[
  s('nav:gift','打开礼物面板','当前房间保持不变。'),t(2,'切换互动','三档宝箱，尚未选中。'),s('pickGift:1','选择赤焰宝箱','显示单价和礼物说明。'),s('box-amount','打开赠送数量','仅可选 1 个或 5 个。'),s('box-count:5','选择 5 个','数量和角标均为 5。'),
  s('box-rules','查看礼物说明','规则下方的概率表可以左右滚动。'),s('box-back','返回礼物面板','仍选中 5 个赤焰宝箱。'),s('pickGift:0','改选翠玉宝箱','数量重置为 1 个。'),s('give','赠送 1 个','扣除 5 万演示金币，公屏展示本次示例流水。','room')
 ]),
 story('等级与榜单','查看成长规则和不同周期的榜单。','me',[
  g('level','打开等级说明','默认展示用户等级。'),t(1,'切换主播星级','展示主播成长说明。'),back('回到我的','me'),s('nav:ranking','进入榜单','切换榜单周期。'),s('range:1','选择另一个周期','当前周期高亮。')
 ]),
 story('关注、粉丝与评论','从关注直播切换开播状态，再从评论回访动态。','me',[
  s('nav:following','查看关注直播','按开播状态区分。'),t(1,'查看未开播','未开播时可查看资料。'),back('返回我的','me'),g('fans','查看粉丝','关注和粉丝分别展示。'),back('返回个人入口','me'),s('nav:myfeed','打开我的动态','从动态列表查看评论。','myfeed'),g('detail','查看原文','查看该条动态的所有评论。')
 ]),
 story('账户通知签收','从到账通知核对积分和结算明细。','messages',[
  g('accountNotice','打开账户通知','展示账户相关消息。'),g('noticeDetail:accountNotice:1','查看工资到账通知','详情内可签收。'),s('receipt','模拟签收','同一条记录不再显示签收按钮。'),g('wage','打开结算明细','检查签收后的入口。'),s('nav:points','查看积分','跳转到积分钱包。')
 ]),
 story('处罚通知与通讯录','查看处罚通知，返回后从演示区进入通讯录。','messages',[
  g('discipline','打开处罚通知','查看通知列表。'),g('noticeDetail','查看通知详情','确认处罚原因。'),back('回到通知','discipline'),back('返回消息页','messages'),s('!>contacts','从开发说明进入通讯录','通讯录入口不在手机页头。','contacts'),t(1,'切换到粉丝','可选择联系人。'),g('chat','打开私信','进入选择的会话。','chat')
 ]),
 ...section('钱包与装扮'),
 story('充值与订单','取消的订单不会入账，确认后仅增加一条记录。','wallet',[
   s('amount:1','选择 58 元','到账 58 万示例金币。'),s('channel:1','选择微信','只模拟支付。'),s('nav:pay','核对订单','确认前未入账。'),back('取消支付','wallet'),s('nav:pay','再次打开订单','之前的选择保留。'),s('pay','确认充值','金币增加一次。','wallet'),g('rechargeLog','查看充值记录','只新增一笔。'),s('bill','核对订单详情','订单金额和渠道与支付页一致。')
 ]),
 story('积分兑换与明细','先验证无效金额，再核对预览与入账。','points',[
   s('#points=0','输入 0 积分','该金额不可兑换。'),s('exchange','尝试兑换','不扣积分，不生成订单。'),s('#points=1000','改为 1,000 积分','按示例手续费预览 940 金币。'),s('exchange','确认兑换','积分减少 1,000，金币增加 940。'),g('exchangeLog','查看兑换记录','只有成功的兑换产生记录。'),s('bill','检查详情','记录与预览金额一致。')
 ]),
 story('个人提现与退回','模拟审核退回，检查重新申请时的账户和金额。','withdraw',[
   f('nextCash','选择个人账户','先确认示例银行卡。'),f('savePayee','保存收款资料','回到个人提现。'),s('#withdraw-value=1000','填入积分','本次申请 1,000 积分。'),f('requestCash','核对账户和金额','提交前可以返回修改。'),f('sendCash','提交申请','只新增一条申请。','cashDetail'),
   state(2,'模拟审核退回','查看退回原因。','cashDetail',[state(1,'模拟审核通过','本笔展示处理结果。','cashDetail')]),f('retryCash','重新申请','收款类型保留，金额需重新填写。','withdraw')
 ]),
 story('对公提现与协议','演示对公账户未同意协议时无法提交。',{key:'withdraw',seed:{company:true}},[
   f('cashTab:1','切换对公','选择已签约示例账户。'),s('#withdraw-value=2000','填入 2,000 积分','当前未同意协议。'),f('requestCash','直接申请','协议未同意时不能继续。','withdraw'),f('agreement','阅读对公协议','展示本次对公约定。'),f('sign','模拟同意','对公协议已选中。'),f('requestCash','核对本次申请','确认收款类型、尾号和金额。'),f('sendCash','提交本地申请','进入对公申请详情。','cashDetail')
 ]),
 story('商城购买与佩戴','购买一件座驾，从背包取消佩戴后再查看购买记录。','store',[
   g('product:00','打开第一款座驾','核对价格和余额。'),s('buy:00','购买座驾','已放入背包。','wear'),s('wear:00','佩戴座驾','显示已佩戴状态。'),s('wear:00','取消佩戴','座驾仍然保留在背包。'),back('回到商城','store'),g('purchaseLog','查看购买记录','记录只新增一次。'),f('owned:00','从记录查看装扮','已拥有的装扮不重复购买。','wear')
 ]),
 story('靓号资格与领取','先看资格不足，再切换符合条件的样例领取。','numberShop',[
   state(1,'模拟未达条件','资格不足。'),f('closeNo','关闭不可领取的预览','未发放号码。'),state(2,'模拟满足条件','可以选择可领取的号码。'),f('closeNo','返回搜索列表','重新选取要领取的号码。'),s('#numberSearch=666','输入 666','按号码过滤。'),f('query:numberSearch','搜索靓号','仅保留匹配号码。'),f('number:0','选择靓号','预览申请。'),f('claimNo','申请领取','确认前不发放。'),f('confirmNo','确认领取','该号码不能重复领取。')
 ]),
 story('展馆与冠名','从个人主页进入展馆，查看礼物冠名人。','mine',[
   g('hall','打开礼物展馆','区分已点亮和未点亮。'),g('hallRule','查看展馆规则','了解当前规则。'),back('返回展馆','hall'),g('naming','查看冠名','查看该礼物的冠名用户。'),g('profile','点击冠名用户','查看该用户的个人主页。')
 ]),
 story('贵族权益与规则','查看等级权益，返回后查看贵族规则。','noble',[
   t(1,'切换贵族等级','权益随等级变化。'),g('privilege','查看一项权益','仅预览权益说明。'),back('返回核对等级','noble'),s('noble-rules','查看规则','查看贵族等级与特权说明。'),back('返回贵族页','noble')
 ]),
 story('代充与提现记录','从钱包分开查看两类订单。','wallet',[
  g('rechargeLog','查看充值记录','自充和代充分开。'),g('agentLog','查看代充记录','切换日期或展开查看。'),f('order','查看代充订单','展示代充详情。'),back('回到充值记录','rechargeLog'),back('回钱包','wallet'),s('wallet-tab:1','切到积分','可查看提现。'),s('nav:withdraw','打开提现','查看申请入口。'),g('withdrawLog','查看提现记录','未提交申请时显示空状态。')
 ]),
 story('商城与背包切换','同一类别在商城与背包间切换。','store',[
   s('shop-tab:0','选择座驾','查看可用座驾。'),s('catalog:bag','切到背包','背包保留当前分类。'),s('catalog:store','返回商城','同一分类下继续选购。')
 ]),
 ...section('邀请与公会'),
 story('分享与绑定邀请人','从邀请海报返回，先用错误邀请码，再确认有效关系。','invite',[
  f('ivShare','打开分享面板','仅展示可选渠道。'),f('poster','生成邀请海报','海报展示示例邀请码。'),f('savePoster','模拟保存','不会写入本机相册。'),back('回邀请页','invite'),s('$[role=dialog] [data-arg=ivShare]','关闭分享面板','可以填写别人的邀请码。'),g('bindCode','打开绑定入口','需要先验证邀请码。'),s('#inviteCode=AAAA','填入错误码','使用无效示例。'),f('checkCode','检查邀请码','无效码不能绑定。'),f('retryBind','重新填写','错误提示已关闭。'),s('#inviteCode=YJ1024','填入有效示例码','本地校验示例。'),f('checkCode','核对邀请人','确认前未绑定。'),f('bind','确认绑定','绑定完成，不能再次绑定。')
 ]),
 story('收益领取与重试','演示领取失败后重试，以及成功后禁止重复领取。','reward',[
   state(1,'模拟领取失败','本次将展示失败状态。'),f('askClaim','发起领取','核对本次领取。'),f('claim','提交领取','本次领取失败，未入账。'),f('retry','点击重新兑换','失败不增加余额。'),t(1,'改选积分','准备领取示例积分。'),f('askClaim','核对领取内容','确认本次领取的单位。'),f('claim','确认到账','领取完成，不再重复记账。')
 ]),
 story('入会申请与退出','模拟公会审核，演示退出受限和正常退出。','union',[
   s('nav:applyGuild','申请加入公会','可输入编号或名称。'),s('#guildQuery=1024','输入公会编号','本次查询星海公会。'),f('query:guildQuery','执行查询','匹配目标公会。'),f('selectGuild:星海公会','选择星海公会','显示二次确认。'),f('submitGuild','提交申请','进入审核中，不可重复申请。','union'),
   state(3,'模拟入会通过','进入已加入状态。','union',[state(2,'模拟申请驳回','可以重新申请。','union')]),
   g('quitGuild','申请退出','退出前需确认。'),state(1,'模拟有未结业务','不能继续退出。'),state(0,'解除退出限制','恢复确认按钮。'),f('quit','确认退出','展示退出反馈并回到公会中心，保留原公会。','union')
 ]),
 story('创建公会与公告','模拟创建通过，切到成员视角查看公告是否只读。','union',[
   g('newGuild','开始创建','需要公会名称与申请资料。'),s('#guildName=海风音乐社','填写公会名称','本次只创建模拟公会。'),f('materials','填入示例资料','准备提交审核。'),f('submitGuild','提交创建申请','当前审核中。'),state(4,'模拟审核通过','切换为公会长视角。'),f('desk','打开公会中心','新公会独立展示。'),f('board','管理公会公告','会长可以编辑。'),s('#board=周五晚八点，欢迎来听歌','修改公告','文本还未发布。'),f('boardSave','发布示例公告','已保存到本公会。'),state(1,'切换到成员','审批及邀请入口隐藏。'),f('board','查看已发公告','成员能看到刚才的内容，不能编辑。')
 ]),
 story('公会长管理','审批前后对照成员数、开播人数和礼物流水。',{key:'guildDesk',seed:{guildMode:4}},[
  t(4,'查看待审批申请','两位申请人分别处理。'),f('accept:4','同意第一位申请','新成员进入名单。'),f('reject:3','拒绝另一位','对应申请从待办消失。'),t(0,'回看公会统计','成员数增加，开播数和今日流水不变。'),t(2,'核对主播名单','可以看到新加入的成员。'),t(0,'回公会中心','查看管理入口。'),t(5,'比例调整','与趣味礼物分开设置。'),f('ratio:4','修改新主播的比例','只调整推荐礼物分成。'),s('#gc-ratio=75','填写示例比例','确认前不生效。'),f('gcConfirm','确认修改','列表更新为 75%。'),t(0,'返回公会中心','核对后再邀请其他主播。'),t(3,'进入邀请加入','查看已发邀请。'),s('nav:memberFind','搜索主播','不展示已入会成员。'),s('#personSearch=1082602','输入主播 ID','精确查找橘子汽水。'),f('query:personSearch','查询目标','确认对象。'),f('sendInvite:2','发出模拟邀请','该行切换为已邀请，不能重复发送。')
 ]),
 story('邀请明细与公会主页','先核对邀请收益，再进入本人的公会。',{key:'me',seed:{guildMode:3,verified:true}},[
   g('invite','打开邀请收益','展示当前邀请数据。'),s('nav:inviteList','打开全部明细','邀请用户和收益分开查看。'),t(1,'切换到收益明细','展示奖励信息。'),back('回邀请页','invite'),back('回到我的','me'),s('broadcast:union','进入公会中心','已认证成员可以查看所属公会。'),g('guild','浏览公会主页','显示所属公会和旗下主播。')
 ]),
 ...section('登录与设置'),
 story('首次启动与验证码登录','打开协议不等于同意，验证码过期后必须重新获取。','splash',[
   s('nav:consent','打开首次使用提示','用户可以选择暂不使用。'),g('privacy','查看隐私说明','仅打开协议。'),back('返回首次使用提示','consent'),s('nav:login','同意并继续','进入登录。','login',[back('暂不使用','splash')]),
   s('auth:code','先尝试其他账户登录','登录协议尚未勾选，操作被拦截。','login'),s('agree','勾选登录协议','允许继续选择登录方式。'),s('auth:code','打开验证码登录','只展示示例号码。','code'),
   s('account:send','获取模拟验证码','60 秒内不能重复获取。'),s('@60','验证码过期','之前的验证码不再有效。','code',[s('account:fill','直接填入有效码','填入本地示例验证码。'),s('authDone','登录','进入首页。','home')]),
   s('account:send','重新获取','开始新的有效期。'),s('account:fill','一键填入','示例验证码已填入。'),s('authDone','确认登录','返回首页，显示主导航。','home')
 ]),
 story('换绑手机号','验证旧号码后再验证新号码，第二步完成前不更换。','security',[
   s('nav:mobile','进入手机号设置','显示原绑定状态。'),s('account:begin','开始换绑','先验证原手机号。'),s('account:send','获取原号码验证码','原型不发送短信。'),s('account:fill','填入原号码示例码','第一步待验证。'),s('authDone','验证原号码','进入新号码验证。'),
   s('account:send','获取新号码验证码','仍未换绑。','mobile',[back('中途取消换绑','security')]),s('account:fill','填入新号码示例码','待最后确认。'),s('authDone','验证新号码','本地换绑完成。'),s('account:finish','检查绑定状态','返回安全设置页。','security')
 ]),
 story('密码设置与异常','模拟两次输入不一致，确认错误时不能保存。','security',[
   s('nav:password','进入密码设置','先验证手机号。'),s('account:send','获取示例码','不发送短信。'),s('account:fill','填入验证码','使用本地示例。'),s('authDone','通过验证','现在设置新密码。'),s('account:first','填写示例密码','等待二次确认。'),s('!account:mismatch','模拟两次不一致','不保存，提示重新确认。'),s('account:second','重新确认','两次密码一致。'),s('account:savePass','保存示例','设置成功。'),s('account:finish','返回账号安全','密码状态更新。','security')
 ]),
 story('开启青少年模式','保护状态开启后，回到钱包验证拦截。','me',[
   s('nav:settings','打开设置','查看青少年模式。'),s('nav:teen','进入保护设置','当前未开启。'),s('account:teen','申请开启','需要示例密码和验证码。'),s('account:pin','设置密码','还需要二次确认。'),s('account:pinAgain','再次确认','密码一致。'),s('account:teenCode','填写验证码','验证完成。'),s('account:teenSave','开启模式','已开启保护。'),back('返回设置','settings'),back('回到我的','me'),g('wallet','进入钱包','核对保护状态下的支付行为。'),s('nav:pay','打开充值确认','尚未入账。'),s('pay','尝试充值','青少年模式下不可充值，余额不增加。','pay')
 ]),
 story('反馈失败与重试','模拟一次请求失败，保留文字和附件后重新提交。','settings',[
   s('nav:feedback','进入投诉与建议','使用示例内容。'),s('account:feedback-type','选择反馈类型','查看可选类型。'),s('account:type-1','选择功能异常','反馈类型已选。'),s('#suggest=直播间活动入口显示异常','填写问题','已输入反馈文本。'),s('account:feedback-pics','添加截图','打开示例图片。'),s('attach:0','追加示例图片','不访问相册。'),s('!account:network','模拟下一次请求失败','仅下一次请求受影响。'),s('account:submit-feedback','首次提交','模拟失败，原内容仍在。'),s('account:submit-feedback','保留原内容重试','显示提交成功。'),s('account:finish','完成','回到设置。','settings')
 ]),
 story('注销与退出登录','区分注销申请和普通退出，演示中均不操作真实账号。','settings',[
   s('nav:cancel','阅读注销须知','阅读后尚未提交。'),s('account:cancel-preview','打开二次确认','可以在此取消。'),
   s('account:dismiss','取消申请','当前账号仍可使用。','cancel',[s('account:apply','模拟提交申请','只显示示例结果，不注销真实账号。')]),back('返回设置','settings'),s('nav:logout','选择退出登录','再次询问是否退出。'),s('logout','确认退出','返回登录页，不再保留上一层入口。','login')
 ]),
 story('关于我们与清理缓存','查看协议后返回设置，确认清理仅作用于演示数据。','settings',[
  s('nav:about','关于我们','可查协议。'),s('nav:terms','查看用户协议','当前为示意。'),back('返回关于我们','about'),back('返回设置','settings'),s('nav:clear','打开清理提示','确认前不会清理。'),s('clear','清理示例缓存','缓存显示为零。')
 ]),
 story('新用户注册','走完模拟注册后，先停在注册成功页。','login',[
  s('agree','勾选示例协议','仅本次演示有效。'),s('auth:register','进入新用户注册','无需真实号码。'),s('account:send','获取示例码','不发送短信。'),s('account:fill','填入示例码','准备注册。'),s('authDone','模拟注册','注册成功后先停在结果页。','register'),s('account:enter','进入首页','展示示例首页。','home')
 ]),
 story('密码登录','先看密码错误，再用示例密码登录。','login',[
  s('agree','同意示例协议','未授权第三方。'),s('auth:code','进入其他账号登录','默认验证码。'),s('authTab:1','切到密码登录','使用示例密码。','pwdLogin'),s('!account:badPass','模拟密码错误','不进入首页。'),s('account:password','重新填入示例密码','无需真实密码。'),s('authDone','继续登录','验证成功才进入首页。','home')
 ]),
]
