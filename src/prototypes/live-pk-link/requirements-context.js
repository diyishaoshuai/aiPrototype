import { editions } from './editions.js'
import { createWorkbenchDemo, demoSections } from './workbench-scenes.js'
import { releaseHistoryUrl } from '../../data/releaseHistory.js'
import { publishedRevisions, revisionDetails } from './revisionDetails.js'

export default {
  defaultEdition: 'standard',
  releaseHistoryUrl,
  publishedRevisions, revisionDetails,
  downloads: {
    word: new URL('./downloads/requirements.docx', import.meta.url).href,
    markdown: new URL('./downloads/requirements.md', import.meta.url).href
  },
  editionLabels: Object.fromEntries(Object.entries(editions).map(([id, edition]) => [id, edition.label])),
  intro: '按模块查阅直播间连线、观众连麦和 PK 的实现规则、异常处理与验收标准。',
  navigation: [
    { label: '开始阅读', chapters: ['goals', 'roles'] },
    { label: '功能实现', chapters: ['anchor-link', 'fr-04', 'pk', 'fr-09'] },
    { label: '开发与验收', chapters: ['fr-10', 'feedback', 'acceptance'] },
    { label: '版本管理', chapters: ['revisions'] }
  ],
  shortcuts: [
    { id: 'version-scope', label: '版本范围', type: '开发范围', detail: '对照标准版、云麓版与燃 Live 版，确认当前版本要实现哪些功能。', icon: 'layers' },
    { id: 'fr-05', label: 'PK 怎么开局', type: 'FR-05', detail: '查定向邀请、连线转 PK、多人与组队的确认条件。', icon: 'flow' },
    { id: 'fr-04', label: '观众怎么上麦', type: 'FR-04', detail: '查申请、邀请、审批、麦位上限和 PK 中的画面布局。', icon: 'people' },
    { id: 'acceptance', label: '验收清单', type: '交付验收', detail: '对照从邀请到结算的通过条件，检查异常与版本差异。', icon: 'check' }
  ],
  versionScopeChapter: 'version-scope',
  workbench: { createDemo: createWorkbenchDemo, demos: demoSections },
  versionColumns: { standard: 1, yunlu: 2, ranlive: 3 },
  chapterScope: {
    'fr-02': { standard: '支持多人连线', yunlu: '支持多人连线', ranlive: '多人加人和管理不适用' },
    'fr-03': { standard: '支持多人布局与放大', yunlu: '支持多人布局与放大', ranlive: '仅双人分屏；多人布局和放大不适用' },
    'fr-04': { standard: '单播及双人 PK 可上麦', yunlu: '仅单播语音、浮动小窗', ranlive: '本版不开放观众连麦' },
    'fr-05': { standard: '双人、各自为战、组队', yunlu: '双人、各自为战全员确认；无组队', ranlive: '仅双人 PK 开局' },
    'fr-07': { standard: '赛后、上场结果、历史记录', yunlu: '赛后、上场结果；无历史列表', ranlive: '双人再来一局、赛后与上场结果；无历史列表' },
    'fr-08': { standard: '按对局模式处理退出', yunlu: '双人及各自为战退出', ranlive: '仅双人退出' }
  }
}
