// Build a single, offline review file using the same pages and requirements as the site.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { build } from 'esbuild'
import { guideDocument } from '../src/utils/guideDocument.js'
import chapters from '../src/prototypes/yunjing-banner/chapters.js'

const output = process.argv[2]
if (!output?.endsWith('.html')) throw Error('Supply an output .html path')
const root = 'src/prototypes/yunjing-banner'
const read = path => readFile(join(root, path), 'utf8')
const doc = guideDocument(await read('yunjing-guide.md'), chapters, '')
let html = await read('index.html')
for (const path of ['../../styles/live-workspace.css','./banner.css','./app.css','./lanhu.css']) {
  const css = await read(path)
  html = html.replace('<link rel="stylesheet" href="'+path+'">',()=>'<style>'+css+'</style>')
}
// Multi-megabyte data URLs exceed some browsers' custom-property limits.
// Only inline the static design assets actually referenced in the review styles.
for(const src of new Set(html.match(/\.\/assets\/lanhu\/[\w-]+\.webp/g)||[])){
  const data=await readFile(join(root,src))
  html=html.replaceAll(src,'data:image/webp;base64,'+data.toString('base64'))
}
let images = ''
for(const name of ['host','presenters']){
  const src = './assets/'+name+'.png'
  const url = 'data:image/png;base64,'+(await readFile(join(root,src))).toString('base64')
  images += (name==='host'?'.face.xiaoman,.j-photo.star-photo':'.face:not(.xiaoman),.j-photo:not(.star-photo)')+'{background-image:url("'+url+'")}'
  html = html.replaceAll("url('"+src+"')",'none')
}
html = html.replace('</head>',()=>'<style id="yj-images">'+images+'</style></head>')
  .replace('src="./assets/host.png"','id="yj-portrait"')
const js = (await build({entryPoints:[join(root,'banner.js')],bundle:true,write:false,
  format:'iife',target:'es2021',charset:'utf8',legalComments:'none'})).outputFiles[0].text
const guide = [
  '<style>#yj-guide{width:min(880px,92vw);height:88vh;margin:auto;border:none;border-radius:16px;padding:0;color:#172139;font:15px/1.8 system-ui;background:#fff}',
  '#yj-guide::backdrop{background:#15263c70}#yj-guide header{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:15px 28px;background:#fff;border-bottom:1px solid #dde4f0}',
  '#yj-guide article{padding:10px 30px 48px}#yj-guide button{padding:7px 15px;background:#eef3ff;color:#2358bc;border-radius:8px}',
  '#yj-guide h2,#yj-guide h3{margin:22px 0 12px;scroll-margin-top:86px}#yj-guide p{margin:12px 0}#yj-guide table{border-collapse:collapse;width:100%}',
  '#yj-guide td,#yj-guide th{border:1px solid #dde4f0;padding:8px;text-align:left}#yj-guide th{background:#f6f9ff}</style>',
  '<dialog id="yj-guide"><header><strong>'+doc.title+'</strong><form method="dialog"><button>返回原型</button></form></header>',
  '<article><p>'+doc.intro+'</p>'+doc.html.replaceAll(' id="',' id="yj-doc-')+'</article></dialog>'
].join('')
const boot = [
  "document.getElementById('yj-portrait').src=document.getElementById('yj-images').sheet.cssRules[0].style.backgroundImage.slice(5,-2);",
  js.replaceAll('</script','<\\/script'),
  "document.addEventListener('click',e=>{const a=e.target.closest('a[data-chapter],a#read');if(!a)return;",
  "e.preventDefault();const d=document.getElementById('yj-guide');d.showModal();",
  "document.getElementById('yj-doc-'+(a.dataset.chapter||'gestures'))?.scrollIntoView()})"
].join('\n')
html = html.replace('<script type="module" src="./banner.js"></script>',()=>guide+'<script>'+boot+'</script>')
  .replaceAll('./yunjing-guide.md','#yj-guide')
if(/\.\/assets\/|<script [^>]*src=|<link [^>]*stylesheet/.test(html))throw Error('External dependency')
await writeFile(output,html)
console.log('Offline demo:',output)
