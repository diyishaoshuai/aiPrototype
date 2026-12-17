import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { guideDocument } from './guideDocument.js'
import { searchSections } from './documentSearch.js'
import { previewState, sharePath } from './previewLocation.js'
import { activityChapters, overviewChapters, relatedChapter } from '../data/adminGuides.js'

for (const [id, file, chapters] of [
  ['activity-statistics','activity-guide.md',activityChapters],
  ['admin-overview','overview-guide.md',overviewChapters]
]) {
  const source = readFileSync(new URL('../prototypes/' + id + '/' + file, import.meta.url),'utf8')
  const doc = guideDocument(source,chapters,file)
  const item = { _id:id, requirementsDocument:{key:id} }
  test(id + '：章节无重复，示例使用原型允许的参数，不关联版本记录', () => {
    assert.equal(doc.releaseHistoryUrl,undefined)
    assert.equal(doc.downloads.markdown,file)
    assert.equal(doc.shortcuts.length,4)
    const ids = doc.headings.map(row => row.id)
    assert.equal(ids.length,new Set(ids).size)
    assert.deepEqual(doc.navigation.flatMap(group => group.chapters),Object.values(chapters).map(c=>c.id))
    for (const [key,state] of Object.entries(doc.examples)) {
      assert.ok(ids.includes(key))
      assert.deepEqual(previewState(item,state),state)
      assert.ok(ids.includes(relatedChapter(id,state)))
    }
  })
  test(id + '：分享小节地址可还原，不附带用户或查询词', () => {
    for (const row of doc.headings) {
      const link = sharePath(item,{uid:'1001003',search:'私有'},true,row.id)
      const params = new URL(link,'http://localhost').searchParams
      assert.equal(params.get('chapter'),row.id)
      assert.equal(params.get('view'),'document')
      assert.ok(!params.has('uid') && !params.has('search'))
    }
  })
}
test('正文仅支持纯文字和受控表格，未知章节拒绝加载', () => {
  const text = '# 标题\n导读\n## 章节\n<script>bad()</script>\n| 值 |\n| --- |\n| <img> |'
  const doc = guideDocument(text,{'章节':{id:'unit',group:'功能'}})
  assert.match(doc.html,/&lt;script&gt;/)
  assert.doesNotMatch(doc.html,/<script|<img/)
  assert.throws(()=>guideDocument(text,{}))
})
test('查找优先标题；忽略大小写和首尾空白，特殊字符按原文匹配', () => {
  const sections = [{id:'body',label:'功能范围',text:'PK * [ ] PK'}, {id:'title',label:'双人 PK',text:'演示'}]
  assert.deepEqual(searchSections(sections,' pk ').map(v=>v.id),['title','body'])
  assert.deepEqual(searchSections(sections,'* [')[0].snippet,['PK ','* [',' ] PK'])
  assert.deepEqual(searchSections(sections,'  '),[])
  assert.deepEqual(searchSections(sections,'未出现'),[])
})
