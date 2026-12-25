// 入口的顺序与可用状态由直播间重构决定。普通浏览与联动演示只负责绑定各自的操作。
export function roomDock({ viewer, canLink, waiting, onMic, pending, draw }) {
  const mark = (text, cls='') => '<span class="dock-mark '+cls+'" aria-hidden="true">'+text+'</span>'
  const item = (op, label, content, cls) => draw(op, content, label, 'dock-key '+cls)
  const main = (op, label, prefix='', suffix='') => item(op, label, prefix+label+suffix, 'dock-main')
  const chat = item('chat','发言','聊一聊…','dock-chat')
  const gift = item(viewer?'gift':'received',viewer?'礼物':'本场收礼','','dock-gift')
  const more = main('viewer-more','更多',mark('···','dock-dots'))
  if (viewer) {
    const link = onMic ? main('guest-tools','连线中') : !canLink ? '' :
      waiting ? main('queue','等待连线') : main('apply','连线') + more
    return link + chat + item('game','互动玩法','','dock-game') + gift
  }
  const pk = main('open-pk','PK',mark('PK','dock-pk'))
  const badge = pending ? '<span class="dock-count" aria-label="1 条新申请">1</span>' : ''
  const link = canLink ? main('open-link','连线',mark('↔'),badge) : ''
  return pk + link + chat + gift + item('host-more','更多',mark('···','dock-dots'),'dock-extra')
}
