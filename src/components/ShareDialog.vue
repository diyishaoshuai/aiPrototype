<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { mockPrototypes } from '@/data/mockPrototypes'
import { hasRequirementsDocument } from '@/data/requirementsDocuments'
import { collectionPath, officialOrigin, projectItems, projectPath, projects } from '@/utils/portfolio'
import { selectPrototypes } from '@/stores/library'
import { sharePath } from '@/utils/previewLocation'
import { yunjingLink } from '@/utils/yunjingLink'
import Icon from './LibraryIcon.vue'

const props = defineProps({ target: { type: Object, required: true } })
defineEmits(['close'])
// 打开时确定分享对象，避免演示继续播放时改变正在复制的链接。
const { item, project, state = {}, summary, hint, reading, chapter, chapterLabel } = props.target
const hasDoc = entry => hasRequirementsDocument(entry.requirementsDocument?.key)
const hasChapter = reading && chapter && chapter !== 'document-home'
const modes = item ? [
  ['prototype', '当前原型'],
  ...(hasDoc(item) ? [['document', '文档首页']] : []),
  ...(hasChapter ? [['chapter', '当前章节']] : [])
] : [['home', '全部原型'], ['project', '指定项目']]
const mode = ref(item ? (reading ? (hasChapter ? 'chapter' : 'document') : 'prototype') : (project ? 'project' : 'home'))
const selected = ref(project || projects[0])
const limited = computed(() => mode.value === 'project')
const entries = computed(() => {
  const items = limited.value ? projectItems(mockPrototypes, selected.value) : mockPrototypes
  return selectPrototypes(items, { scope: 'all', search: '', sort: 'updated', archived: [] })
})
const preview = location.origin !== officialOrigin
const usePreview = ref(false)
const origin = computed(() => usePreview.value ? location.origin : officialOrigin)
const singleYunjing = computed(() => item?._id === 'yunjing-banner' || (limited.value && selected.value.id === 'yunjing'))
const url = computed(() => {
  if (singleYunjing.value && !usePreview.value) {
    return yunjingLink(!!item && mode.value !== 'prototype', mode.value === 'chapter' ? chapter : '')
  }
  if (!item) return origin.value + (limited.value ? projectPath(selected.value) : collectionPath)
  return origin.value + sharePath(item, state, mode.value !== 'prototype', mode.value === 'chapter' ? chapter : '')
})
const description = computed(() => {
  if (!url.value) return '尚未配置云鲸正式分享链接，请使用本地预览。'
  if (!item && singleYunjing.value) return '仅打开云鲸 App 原型，可切换至配套需求文档。'
  if (!item) return limited.value ? '访客只看到该项目下的全部原型，不带入搜索和筛选条件。' : '访客可浏览全部项目，不带入搜索和筛选条件。'
  if (mode.value === 'chapter') return '打开时定位到所选章节，可继续阅读整份需求文档。'
  if (mode.value === 'document') return '从文档首页开始阅读，可切换到对应原型。'
  return hint || '打开原型初始页面，不显示原型中心入口。'
})
const dialog = ref(null)
const field = ref(null)
const status = ref('')
watch(url, () => { status.value = '' })
async function copy() {
  const text = url.value
  try {
    await navigator.clipboard.writeText(text)
    if (text === url.value) status.value = 'copied'
  } catch {
    if (text !== url.value || !field.value) return
    field.value.focus()
    field.value.select()
    status.value = 'manual'
  }
}
onMounted(() => dialog.value.showModal())
onBeforeUnmount(() => dialog.value.close())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" aria-labelledby="share-heading" class="share-sheet"
      @click.self="dialog.close()" @close="$emit('close')">
      <div class="sheet-body">
        <header>
          <Icon name="share" width="21" height="21"/>
          <h2 id="share-heading">{{ item ? '分享当前内容' : '分享原型中心' }}</h2>
          <button class="dismiss" aria-label="关闭分享" @click="dialog.close()"><Icon name="close"/></button>
        </header>
        <div v-if="modes.length > 1" role="group" aria-label="分享范围" class="ranges">
          <button v-for="[key, label] in modes" :key="key" :aria-pressed="mode===key" @click="mode=key">{{ label }}</button>
        </div>
        <div v-if="limited" class="choices" role="group" aria-label="选择分享项目">
          <button v-for="option in projects" :key="option.id" :aria-pressed="selected.id===option.id"
            @click="selected=option">{{ option.name }}</button>
        </div>
        <section class="targets" aria-label="分享内容">
          <template v-if="!item">
            <h3 aria-live="polite">{{ limited ? selected.name : '全部项目' }} · {{ entries.length }} 个原型
              <small>{{ entries.filter(hasDoc).length }} 份需求文档</small>
            </h3>
            <ul :key="selected.id">
              <li v-for="entry in entries" :key="entry._id">
                <Icon :name="entry.category==='移动端' ? 'mobile' : entry.category==='客户端' ? 'pc' : 'web'" width="15" height="15"/>
                <span>{{ entry.title }}</span>
                <Icon v-if="hasDoc(entry)" name="doc" width="13" height="13"/>
                <small>{{ limited ? entry.category : entry.projects.join(' / ') }}</small>
              </li>
            </ul>
          </template>
          <template v-else>
            <h3>{{ item.title }}<small>{{ mode==='prototype' ? '单个原型' : '需求文档' }}</small></h3>
            <p class="destination" aria-live="polite">{{ mode==='chapter' ? chapterLabel : mode==='document' ? '文档首页' : summary || '初始页面' }}</p>
          </template>
          <p>{{ description }}</p>
        </section>
        <div class="link-label">
          <label for="share-url">{{ usePreview ? '本地预览链接' : '正式站链接' }}</label>
          <a v-if="url" :href="url" target="_blank" rel="noopener noreferrer">预览访客页 <Icon name="external" width="14" height="14"/></a>
        </div>
        <div class="link-box">
          <input ref="field" :key="url" id="share-url" readonly :value="url" @click="$event.target.select()">
          <button class="copy" :disabled="!url" @click="copy" aria-live="polite">
            <Icon :name="status==='copied' ? 'check' : 'link'" width="16" height="16"/>
            {{ status==='copied' ? '已复制' : usePreview ? '复制本地链接' : '复制正式链接' }}
          </button>
        </div>
        <p v-if="status==='manual'" role="alert">已选中链接，请按 Ctrl+C 手动复制。</p>
        <div v-if="preview" class="origin">
          <p :class="{local:usePreview}">{{ usePreview ? '仅供本地调试，不能对外分享。' : '链接指向正式站，不含未发布的改动。' }}</p>
          <button @click="usePreview=!usePreview">{{ usePreview ? '改用正式链接' : '改用本地链接' }}</button>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.share-sheet {
  position:fixed;inset:0;margin:auto;padding:0;
  width:min(472px,calc(100vw - 40px));max-height:calc(100dvh - 36px);
  color:#2c2c2c;background:white;border:2px solid currentColor;
  border-radius:7px 4px 9px 5px / 5px 9px 6px 8px;
  box-shadow:5px 6px 0 #29292935,0 15px 50px #1414141c;
  font:14px/1.55 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
}
.share-sheet::backdrop {background:rgba(26,27,30,.26)}
.sheet-body {padding:22px 25px 23px}
header,button,.ranges,.choices,h3,li,.link-label,.link-box,a {display:flex;align-items:center;gap:8px}
h2,h3,p,ul {margin:0;padding:0}
h2 {font-size:19px;letter-spacing:.03em}
h3 {font-size:15px;gap:5px}
button,input,a {font:inherit;color:inherit}
button {border:0;background:none;cursor:pointer;justify-content:center;transition:background .16s,color .16s}
button:focus-visible,a:focus-visible,input:focus-visible {outline:2px solid #b4352c;outline-offset:2px}
.dismiss {width:30px;height:30px;margin-left:auto;border-radius:50%}
.dismiss:hover,.ranges button:hover {background:#eee}
.ranges {background:#f5f5f4;padding:4px;gap:3px;border-radius:6px;margin-top:18px}
.ranges button {flex:1;height:35px;border-radius:4px 6px 3px 5px}
.ranges button[aria-pressed=true],.copy {background:#292929;color:white;font-weight:600}
.choices {margin:13px 0 0;justify-content:space-between;flex-wrap:wrap}
.choices button {position:relative;padding:3px 6px}
.choices button:hover {color:#ac3329}
.choices button[aria-pressed=true] {font-weight:bold}
.choices button[aria-pressed=true]::after {
  content:'';position:absolute;inset:0 -4px -2px;border:1.8px solid #c34235;
  transform:rotate(-5deg);border-radius:55% 46% 52% 48% / 51% 47% 55% 47%;
}
.targets {margin:20px 0 16px;padding-bottom:16px;border-bottom:1px dashed #a0a0a0}
small {font-size:12px;color:#696969;font-weight:400;margin-left:auto}
ul {list-style:none;max-height:min(168px,26vh);overflow:auto;scrollbar-width:thin;margin-top:10px}
li {font-size:13px;min-height:32px}
li svg {flex:none;color:#656565}
li small {margin-right:4px}
p {font-size:12px;color:#636363;line-height:1.6;margin-top:9px}
.destination {font-size:14px;color:#424242;margin-top:5px}
.link-label {justify-content:space-between;font-size:13px;font-weight:600}
a {gap:4px;font-weight:400;text-decoration:none}
a:hover {text-decoration:underline;text-underline-offset:4px}
.link-box {gap:12px;margin-top:9px}
input {min-width:0;flex:1;height:40px;font-size:13px;padding:0 9px;border:1px solid #868686;border-radius:5px 3px 6px 4px}
.copy {flex:none;border:1.5px solid #292929;min-width:104px;height:40px;border-radius:4px 7px 4px 5px;box-shadow:3px 3px 0 #29292928}
.copy:hover {background:white;color:#292929}
.copy:active {transform:translate(1px,1px)}
.origin {display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.origin button {font-size:12px;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}
.local,p[role=alert] {color:#9e3b30;margin-top:12px}
@media(prefers-reduced-motion:no-preference) {
  .share-sheet[open] {animation:lift .18s ease-out}
}
@keyframes lift {from {opacity:0;transform:translateY(6px)}}
</style>
