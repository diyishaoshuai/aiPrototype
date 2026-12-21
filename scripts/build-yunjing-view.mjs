import { copyFile, mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { guideDocument } from '../src/utils/guideDocument.js'
import chapters from '../src/prototypes/yunjing-banner/chapters.js'

// This is an independent static root, not a copy of dist or public.
const output = process.argv[2]
if (!output) throw Error('Pass an empty publication directory')
await mkdir(output, {recursive:true})
if ((await readdir(output)).length) throw Error('The publication directory must be empty')
const source = 'src/prototypes/yunjing-banner'
const viewer = 'src/yunjing-view'
const read = path => readFile(path, 'utf8')
const write = (file, data) => writeFile(join(output, file), data, {flag:'wx'})
const copy = (path, file) => copyFile(path, join(output, file))
const md = await read(join(source,'yunjing-guide.md'))
const doc = guideDocument(md,chapters,'./requirements.md')
const nav = doc.headings.filter(h=>h.level===2)
  .map(h=>'<button data-id="'+h.id+'">'+h.label+'</button>').join('\n')
const html = (await read(join(viewer,'index.html')))
  .replace('<!--directory-->',()=>nav)
  .replace('<!--document-->',()=>'<h1>'+doc.title+'</h1><p>'+doc.intro+'</p>'+doc.html)
const demo = (await read(join(source,'index.html')))
  .replace('../../styles/live-workspace.css','./live-workspace.css')
  .replace('./yunjing-guide.md','./requirements.md')
await mkdir(join(output,'assets'))
await write('index.html',html)
await write('demo.html',demo)
await write('requirements.md',md)
for (const file of ['banner.js','banner.css','assets/host.png','assets/presenters.png'])
  await copy(join(source,file),file)
for (const file of ['view.js','view.css']) await copy(join(viewer,file),file)
await copy('src/styles/live-workspace.css','live-workspace.css')
for (const file of await readdir(output)) {
  if(file==='assets') continue
  if(/prototype\.filingservice\.cn|\/dashboard|\/preview\/|mockPrototypes|live-pk-link|admin-overview|sourceMappingURL|\/\.\.\//i.test(await read(join(output,file))))
    throw Error('Unexpected external dependency in '+file)
}
console.log('YJ: standalone visitor site built')
