import { build } from 'vite'
import { copyFile, mkdir, readFile, writeFile, readdir, rename } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { prototypeImages } from './prototype-images.mjs'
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
// Bundle only the demo's dependency graph. Do not load the hub's config,
// public directory, environment or router into the visitor site.
await build({
  configFile: false, root: resolve(source), base: './', publicDir: false, envFile: false,
  plugins: [prototypeImages({visitor:true}), {
    name: 'visitor-guide',
    transformIndexHtml: html => html.replace('./yunjing-guide.md','./requirements.md')
  }],
  build: {
    outDir: resolve(output), emptyOutDir: false, assetsInlineLimit: 0,
    reportCompressedSize: false, rollupOptions: { output: { assetFileNames: 'assets/[name]-[hash][extname]' } }
  },
  logLevel: 'warn'
})
await rename(join(output,'index.html'),join(output,'demo.html'))
await write('index.html',html)
await write('requirements.md',md)
for (const file of ['view.js','view.css']) await copy(join(viewer,file),file)
await copy('src/styles/live-workspace.css','live-workspace.css')
for (const file of await readdir(output,{recursive:true})) {
  if(file==='assets') continue
  if(file.startsWith('assets')) {
    if (!/^assets[\\/][\w-]+-[\w-]{8,16}\.(webp|png|jpe?g|js|css)$/.test(file))
      throw Error('Unexpected visitor asset: '+file)
    if(/\.(webp|png|jpe?g)$/.test(file)) continue
  }
  if(/prototype\.filingservice\.cn|\/dashboard|\/preview\/|mockPrototypes|live-pk-link|admin-overview|sourceMappingURL|\/\.\.\//i.test(await read(join(output,file))))
    throw Error('Unexpected external dependency in '+file)
}
console.log('YJ: standalone visitor site built')
