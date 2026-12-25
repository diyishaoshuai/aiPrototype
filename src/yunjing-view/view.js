const $ = selector => document.querySelector(selector)
const frame = $('iframe'), stage = $('#stage'), sheet = $('#sheet'), article = $('article')
const chapters = new Set([...article.querySelectorAll('h2,h3')].map(heading=>heading.id))
let zoom = 0, scale = 1, current = '', reading = false

function size() {
  if (stage.hidden) return
  // 占位滚动条会改变 clientWidth/Height。只量稳定的外框，向下取整以免溢出半个像素。
  const rect = stage.getBoundingClientRect()
  const width = Math.floor(rect.width), height = Math.floor(rect.height)
  if (!width || !height) return
  const w = Math.max(1100,width), h = Math.max(640,height)
  const fit = Math.min(width/w, height/h, 1)
  scale = zoom || fit
  stage.classList.toggle('zoomed', scale > fit)
  Object.assign(frame.style,{width:w+'px',height:h+'px',transform:'scale('+scale+')'})
  sheet.style.width = Math.floor(w*scale)+'px'
  sheet.style.height = Math.floor(h*scale)+'px'
  $('output').textContent = Math.round(scale*100)+'%'
  $('#minus').disabled = scale <= .25
  $('#plus').disabled = scale >= 2
}
new ResizeObserver(size).observe(stage, {box:'border-box'})
function adjust(value) { zoom=value; size() }
$('#minus').onclick = ()=>adjust(Math.max(.25,scale-.1))
$('#plus').onclick = ()=>adjust(Math.min(2,scale+.1))
$('#fit').onclick = ()=>adjust(0)
$('#reset').onclick = ()=>{ $('dialog').returnValue=''; $('dialog').showModal() }
$('dialog').onclose = ()=>{
  if ($('dialog').returnValue!=='reset') return
  current=''
  article.scrollTop=0
  adjust(0)
  frame.contentWindow.location.replace(frame.src)
}

function notify() {
  frame.contentWindow.postMessage({type:'prototype-hub:preview-visibility',visible:!reading},location.origin)
}
function view(documentMode,chapter) {
  reading=documentMode
  $('#show-demo').setAttribute('aria-pressed',!reading)
  $('#show-doc').setAttribute('aria-pressed',reading)
  stage.hidden=$('#tools').hidden=reading
  $('#reader').hidden=$('#download').hidden=!reading
  const query=new URLSearchParams()
  if (reading) {
    query.set('view','document')
    if (chapter!==undefined) {
      current=chapters.has(chapter)?chapter:''
      if (current) document.getElementById(current).scrollIntoView()
      else article.scrollTop=0
    }
    if (current) query.set('chapter',current)
    for (const button of document.querySelectorAll('aside button'))
      button.setAttribute('aria-current',button.dataset.id===current)
  } else {
    // Visiting a document link should not download the demo until requested.
    if (!frame.hasAttribute('src')) frame.src=frame.dataset.src
    size()
  }
  history.replaceState(null,'',location.pathname+(reading?'?'+query:''))
  notify()
}
$('#show-demo').onclick=()=>view(false)
$('#show-doc').onclick=()=>view(true)
for (const button of document.querySelectorAll('aside button'))
  button.onclick=()=>view(true,button.dataset.id)
window.addEventListener('message',event=>{
  if (event.origin===location.origin && event.source===frame.contentWindow &&
      event.data?.type==='prototype-hub:open-requirements') view(true,event.data.chapter)
})
function shortcut(event) {
  if (event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.repeat||event.isComposing||$('dialog').open) return
  if (event.key.toLowerCase()==='d') view(!reading)
  if (event.key==='0' && !reading) adjust(0)
}
function onReady(){
  const child=frame.contentDocument
  if (!child) return
  child.removeEventListener('keydown',shortcut)
  child.addEventListener('keydown',shortcut)
  notify()
}
frame.addEventListener('load',onReady)
window.addEventListener('keydown',shortcut)
onReady()
const query = new URLSearchParams(location.search)
view(query.get('view')==='document',query.get('chapter')||'')
