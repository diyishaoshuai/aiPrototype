// 单屏与三端复用输入栏。模拟按键只编辑当前手机的输入框，桌面键盘仍使用系统输入法。
const erase = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h11q2 0 2 2v12q0 2-2 2H9l-7-8zM11 9l6 6m-6 0 6-6"/></svg>'
const shift = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2 1 13h6v8h10v-8h6Z"/></svg>'
const key = (value, label=value, aria='') =>
  `<button type="button" tabindex="-1" data-chat-key="${value}"${aria?' aria-label="'+aria+'"':''}>${label}</button>`
const row = content => '<div class="yj-keyrow">'+content+'</div>'
const keys = text => Array.from(text, ch=>key(ch)).join('')
function keypad(mode='abc'){
  const symbols=mode==='123', upper=mode==='ABC'
  const letters=text=>keys(upper?text.toUpperCase():text)
  return row(symbols?keys('1234567890'):letters('qwertyuiop'))+
    row(symbols?keys('、：；（）￥@~…'):letters('asdfghjkl'))+
    row((symbols?key('！'):key('shift',shift,upper?'切换小写':'切换大写'))+
      (symbols?keys('，。？「」+-'):letters('zxcvbnm'))+key('erase',erase,'退格'))+
    row(key('mode',symbols?'ABC':'123')+key('，')+key('space','空格')+key('。')+key('hide','收起'))
}

// 普通发言携带等级与昵称；送礼等系统消息沿用原有文本。
export function chatLine(message,esc){
  if(typeof message==='string')return esc(message)
  return '<i>'+esc(message.level)+'</i><em>'+esc(message.name)+'：</em>'+esc(message.text)
}

export function roomComposer(seat='',draft=''){
  const send=seat?'data-live="'+seat+':message"':'data-action="send"'
  const dismiss=seat?'data-live="'+seat+':dismiss"':'data-action="back"'
  return `<div class="yj-writing">
    <button type="button" class="yj-chat-outside" aria-label="收起键盘" ${dismiss}></button>
    <div class="yj-chat-bar">
      <input ${seat?'':'id="typed"'} type="text" aria-label="公屏内容" placeholder="说点什么…" autocomplete="off" maxlength="${seat?60:160}" value="${draft}" enterkeyhint="send">
      <button type="button" ${send} ${draft.trim()?'':'disabled'}>发送</button>
    </div>
    <div class="yj-keys" role="group" aria-label="模拟键盘">
      <div class="yj-phrases">${['你好','主播好','好听','加油','👏','❤️'].map(s=>key(s)).join('')}</div>
      <div class="yj-pad" data-mode="abc">${keypad()}</div>
    </div>
  </div>`
}

export function bindRoomComposer(root){
  const update=field=>{
    field.nextElementSibling.disabled=!field.value.trim()||field.matches('[data-composing]')
  }
  for(const type of ['input','compositionstart','compositionend']){
    root.addEventListener(type,e=>{
      const field=e.target
      if(!field.matches('.yj-chat-bar input'))return
      if(type!=='input')field.toggleAttribute('data-composing',type==='compositionstart')
      update(field)
    },true)
  }
  root.addEventListener('keydown',e=>{
    const field=e.target
    if(!field.matches('.yj-chat-bar input')||!['Enter','Escape'].includes(e.key))return
    // 不让输入法选词的回车触发原有私信发送、场景快捷键或页面回退。
    e.stopPropagation()
    if(e.isComposing||e.keyCode===229||field.hasAttribute('data-composing'))return
    e.preventDefault()
    if(e.repeat)return
    if(e.key==='Enter')field.nextElementSibling.click()
    else field.closest('.yj-writing').querySelector('.yj-chat-outside').click()
  },true)
  root.addEventListener('pointerdown',e=>{
    if(e.target.closest('.yj-keys'))e.preventDefault()
  })
  root.addEventListener('click',e=>{
    const button=e.target.closest('[data-chat-key]')
    if(!button)return
    const box=button.closest('.yj-writing'),field=box.querySelector('input')
    const value=button.dataset.chatKey
    if(value==='hide')return box.querySelector('.yj-chat-outside').click()
    field.focus({preventScroll:true})
    if(field.hasAttribute('data-composing'))return
    if(value==='mode'||value==='shift'){
      const pad=box.querySelector('.yj-pad'),mode=pad.dataset.mode
      pad.dataset.mode=value==='mode'?(mode==='123'?'abc':'123'):(mode==='abc'?'ABC':'abc')
      pad.innerHTML=keypad(pad.dataset.mode)
      return
    }
    let start=field.selectionStart
    const end=field.selectionEnd
    const text=value==='erase'?'':value==='space'?' ':value
    if(value==='erase'&&start===end&&start){
      const segments=new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(field.value)
      start=segments.containing(start-1).index
    }
    if(field.value.length-(end-start)+text.length>field.maxLength)return
    field.setRangeText(text,start,end,'end')
    field.dispatchEvent(new Event('input',{bubbles:true}))
  })
}
