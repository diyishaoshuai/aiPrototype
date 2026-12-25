import { icon } from './icons.js'

// 单屏与联动共用布局；连线入口仍按云麓的房间状态显示。
export function roomDock({ viewer, canLink, waiting, onMic, pending, draw }) {
  const item = (op, label, content, cls) => draw(op, content, label, 'dock-key '+cls)
  const chat = item('chat','发言','聊一聊…','dock-chat')
  const gift = item(viewer?'gift':'received',viewer?'礼物':'本场收礼','','dock-gift')
  const more = item(viewer?'viewer-more':'host-more','更多',icon('grid'),'dock-extra')
  const badge = pending && !viewer ? '<span class="dock-count" aria-label="1 条新申请">1</span>' : ''
  const link = canLink ? item(viewer?'apply':'open-link','连线',icon('call')+badge,'dock-link') : ''
  if (viewer) {
    const controls = onMic ? item('guest-tools','连线中','连线中','dock-status') : !canLink ? '' :
      waiting ? item('queue','等待连线','等待连线','dock-status') : link
    return chat + controls + more + gift
  }
  const pk = item('open-pk','PK','<strong>PK</strong>','dock-pk')
  return chat + pk + link + more + gift
}
