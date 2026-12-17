import notes from '../../../releases/notes.json'

// Published document snapshots only. Do not infer a revision from a site build.
// Source comparisons: fde7d34 → cbf156c → 4c70774, downloads/requirements.md.
export const revisionDetails = {
  'live-pk-replay-and-exit': {
    version:'v1.1', deployedOn:'2026-12-11', previous:'v1.0',
    items:[
      { label:'燃 Live · 再来一局', before:'双人 PK 中不开放，回到普通连线后可以再邀 PK。',
        after:'双人 PK 中可以发起，对方接受后直接开新局。', chapter:'fr-07' },
      { label:'主动退出', before:'支持选人重新连线，组队时可以邀请队友一起退出。',
        after:'移除这两个入口，主播仍可单独退出。', chapter:'fr-08' },
      { label:'断网恢复', before:'与选人重新连线分开处理。',
        after:'保留自动同步房间状态，不需要重新接受邀请。', chapter:'fr-09' }
    ]
  },
  'live-pk-unified-release-version': {
    version:'v1.2', deployedOn:'2026-12-11', previous:'v1.1',
    items:[
      { label:'文档与下载', before:'下载底稿标题固定标注 v1.0，不能反映当时的修订进度。',
        after:'网页文档、Word 和 Markdown 同步显示文档版本和修订记录。直播间玩法规则未变。' }
    ]
  }
}

// Local previews have no server-side release file. Only map verified public notes.
export const publishedRevisions = notes.flatMap(note => {
  const detail = revisionDetails[note.id]
  if (!detail) return []
  return [{ version:detail.version, deployedOn:detail.deployedOn, changes:note.changes, noteIds:[note.id] }]
})
