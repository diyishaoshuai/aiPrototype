// 固定演示身份；所有状态仅存在于当前原型内。
export function createAccount(ctx){
 // 登录及账号操作全部在原型内模拟，不接受外部凭证。
 const {S,api,A,G,I,E,view,pic,person,empty,block,label,para,link,tabs,big,choosePic,hero}=ctx
 const feedbackTypes=['充值与消费','功能异常','投诉','产品建议','其他']
 const {go,home,back,refresh,replace,feedback:toast}=api
 const sampleCode='268301'
 const phones=['138 **** 0268','156 **** 0816']
 const phone=()=>phones[S.phoneIndex||0]
 const nextPhone=()=>phones[1-(S.phoneIndex||0)]
 const loginPages=new Set(['login','code','pwdLogin','register'])
 const accountPages=new Set([...loginPages,'mobile','password','feedback'])
 const button=(op,text,cls='')=>A('account',text,op,cls)
 const primary=(op,text)=>button(op,text,'j-btn')
 const secondary=(op,text)=>button(op,text,'j-secret')
 const agreement=()=>`<div class="auth-consent">
   <button type="button" role="checkbox" aria-checked="${!!S.agree}" data-action="agree"><i>${S.agree?I('check'):''}</i>我已阅读并同意</button>${G('terms','《用户协议》')}和${G('privacy','《隐私政策》')}</div>`
 const error=p=>p.error?`<p role="alert" class="auth-error">${E(p.error)}</p>`:''
 const state=(text,description,action)=>block(`<div class="wave-status">${I('check')}</div>`+label(text)+para(description)+action,'auth-result')
 const keypad=()=>`<div class="wave-pad">${['1','2','3','4','5','6','7','8','9','删除','0','完成'].map(x=>A('sample-key',x,x)).join('')}</div>`
 function verification(p,number){
   const left=seconds(p)
   const message=p.expired?'重新获取':left?left+'s 后重发':p.sent?'重新获取':'获取验证码'
   const code=p.digits||''
   const slots=Array.from(sampleCode,(d,i)=>`<span class="${i===code.length?'next':''}">${code[i]||''}</span>`).join('')
   return `<div class="auth-number"><b>${number}</b>${button('send',message,'auth-resend')}</div>`+
     A('sample-key',slots,'open','auth-slots')+
     (p.sent&&!p.expired?`<div class="auth-sample">示例验证码 ${sampleCode}${button('fill','一键填入')}</div>`:para('仅使用示例号码，不发送真实短信。'))
 }
 const secret=(op,filled,placeholder)=>button(op,filled?'●　●　●　●　●　●':placeholder,'auth-secret'+(filled?' filled':''))
 function credentials(p){
   const signup=p.key==='register',pwd=p.key==='pwdLogin'
   if(signup&&p.complete)return view('注册成功',state('注册成功','本次注册仅作演示，进入首页后使用原型示例数据。',primary('enter','进入首页')))
   const methods=signup?label('新用户注册'):tabs(['验证码登录','密码登录'],pwd?1:0,'authTab')
   const fields=pwd?label(phone())+secret('password',p.filled,p.mask?'●　'.repeat(p.mask):'点击填入示例密码')+para('仅用示例密码演示，不接受真实口令。')+button('forgot','忘记密码？','auth-link'):
     verification(p,signup?nextPhone():phone())
   return view('',block(methods+fields+error(p)+big('authDone',signup?'注册':'登录')+agreement(),'auth-form'),
     {cls:'lh-mobile'+(p.mode?' has-keys':''),bottom:p.mode?keypad():''})
 }
 function login(p){
   if(p.provider)return view('登录授权',block(label(p.provider+'登录')+
     para('仅预览登录流程，不会打开第三方应用或读取个人信息。')+error(p)+
     primary('provider','确认登录')+secondary('dismiss','取消授权')),
     {head:`<div class="j-head">${button('dismiss',I('back'))}<b>登录授权</b><span></span></div>`})
   return view('',`<div class="lh-welcome" role="img" aria-label="云鲸相遇，与你相连"></div>`+
     block('<b>本机号码登录</b>'+para('登录发现更多精彩')+'<h2>'+phone()+'</h2>'+big('quick','本机号码一键登录')+
     `<div class="wave-alt">${A('quick','微信登录','微信')}${A('quick','Apple 登录','Apple')}</div>`+
     error(p)+agreement()+`<div class="auth-links">${A('auth','登录其他账号','code')}${A('auth','新用户注册','register')}</div>`),{head:'',cls:'wave-login'+(p.mode?' login-compact':'')})
 }
 function recovery(p){
   const swap=p.key==='mobile',reset=p.arg==='reset'
   const name=swap?'手机号绑定':reset?'重置密码':'修改密码'
   if(p.complete)return view(name,state(swap?'手机号已换绑':reset?'密码已重置':'密码已修改',
     swap?'当前绑定 '+phone():'仅更新演示状态，不会保存真实密码。',primary('finish',reset?'返回登录':'返回账号与安全')))
   if(swap&&!p.step&&!S.unbound)return view(name,block(label('当前绑定手机号')+`<h2>${phone()}</h2>`+
     para('更换前需先验证当前手机号。')+primary('begin','更换手机号')))
   const newNumber=swap&&(p.step===2||S.unbound)
   if(swap||!p.step)return view(name,block(label(newNumber?'验证新手机号':'验证当前手机号')+
     verification(p,newNumber?nextPhone():phone())+error(p)+big('authDone',newNumber?'确认换绑':'下一步'),'auth-form'),{bottom:p.mode?keypad():''})
   return view(name,block(label('新密码')+secret('first',p.first,'点击填入示例密码')+
     label('确认密码')+secret('second',p.second,'再次填入示例密码')+para('仅支持点击填入示例，不输入或保存真实密码。')+
     error(p)+primary('savePass','确认保存'),'auth-form'))
 }
 function draw(p){
   const k=p.key
   if(k==='login')return login(p)
   if(loginPages.has(k))return credentials(p)
   if(k==='mobile'||k==='password')return recovery(p)
   if(k==='settings')return view('设置',
     block(link('security'))+
     block(link('teen','',S.teen?'已开启':'未开启'))+
     block(link('about')+link('feedback')+link('cancel','账号注销',S.cancelApplied?'已申请':'')+
       A('nav','<span>清理缓存</span><small>'+S.cache+'</small>','clear','j-row'))+
     A('nav','退出登录','logout','settings-logout'),{cls:'settings-ui'})
   if(k==='security')return view('账号与安全',block(link('mobile','手机号绑定',S.unbound?'未绑定':phone())+
     link('verify','实名认证',S.verified?'已实名':S.reviewMode===0?'审核中':S.reviewMode===1?'未通过':'未实名')+
     link('password','修改密码')),{cls:'settings-ui'})
   if(k==='teen'){
     const target=S.teen?'关闭':'开启'
     const option=(text,on)=>on?`<div class="j-row"><span>${text}</span>${I('check')}</div>`:button('teen',`<span>${text}</span>`,'j-row')
     const btn=(title,key,caption)=>label(title)+button(key,p[key]?'••••••':caption,'safe-input')
     const form=btn(S.teen?'输入密码':'设置密码','pin','点击填入示例密码')+
       (S.teen?'':btn('确认新密码','pinAgain','再次填入示例密码')+btn('验证码','teenCode','点击填入示例验证码'))+
       error(p)+primary('teenSave','确认'+target)+secondary('dismiss','取消')
     return view('青少年模式',p.confirm?block(form):block(option('打开',S.teen)+option('关闭',!S.teen))+
       para('该模式下无法进行充值、打赏以及直播等操作'),{cls:p.confirm?'safe-ui':'settings-ui'})
   }
   if(k==='cancel'){
     if(S.cancelApplied)return view('账号注销',state('申请已提交','仅模拟申请结果，不会注销账号或删除数据。',primary('finish','返回设置')))
     return view('账号注销',block(label('注销前请确认')+para('请先核对账号内余额、道具和未完成的业务。本页面仅演示申请流程，不会注销真实账号。')+
       (p.confirm?label('确认提交注销申请？')+error(p)+primary('apply','确认提交')+secondary('dismiss','暂不注销'):primary('cancel-preview','申请注销'))))
   }
   if(k==='feedback'){
     if(p.complete)return view('投诉与建议',state('提交成功','反馈已在本次演示中提交，文字与图片未上传。',primary('finish','完成')))
     if(p.history){
       const rows=p.tab===2?[]:(S.feedbackList||[])
       return view('我的反馈',rows.map(r=>block(label(r.type+' · 待回复')+para(E(r.text)))).join('')||empty('暂无反馈'),
         {top:tabs(['全部','待回复','已回复'],p.tab),cls:'feedback-ui'})
     }
     const draft=p.draft||'',images=p.images||[]
     const options=p.picker==='type'?feedbackTypes.map((name,i)=>button('type-'+i,name,'feedback-option')).join(''):
       label('选择示例图片')+choosePic('attach')
     const sheet=p.picker?`<div class="ui-shade bottom">${A('back','','','shop-dismiss','关闭选择')}<section role="dialog">${options}${secondary('feedback-back','取消')}</section></div>`:''
     const photos=images.map((id,i)=>A('detach',pic(id)+I('close'),i,'','移除图片'+(i+1))).join('')
     return view('投诉与建议',block(label('反馈类型 <em>*</em>')+
       button('feedback-type',(feedbackTypes[p.feedbackType]||'请选择反馈类型')+I('more'),'feedback-type')+
       label('问题描述 <em>*</em>')+
       `<div class="feedback-input"><textarea id="suggest" maxlength="500" rows="5" placeholder="请描述问题或建议，可补充发生时间和操作步骤。">${E(draft)}</textarea>
        <div class="post-limit"><span id="feedback-count">${draft.length}</span>/500</div></div>`+
       label('补充截图 <small>选填 · 最多3张</small>')+
       '<div class="feedback-photos">'+photos+(images.length<3?button('feedback-pics',I('plus')+'添加'):'')+'</div>')+
       error(p)+primary('submit-feedback','提交反馈')+para('平台回复后，你会收到系统消息'),
       {cls:'feedback-ui',right:button('feedback-history','我的反馈'),bottom:sheet})
   }
 }
 const seconds=p=>Math.max(0,Math.ceil(((p.until||0)-api.now())/1000))
 function tick(p){
   if(!p.until||p.expired)return
   const el=document.querySelector('#screen .auth-resend')
   if(!el)return
   const remaining=seconds(p)
   el.disabled=remaining>0
   el.textContent=remaining?remaining+'s 后重发':'重新获取'
   if(!remaining)delete p.until
 }
 function controls(p){
   if(!accountPages.has(p.key)||p.complete)return ''
   const ops=[]
   if(['code','register','mobile','password'].includes(p.key)&&p.sent&&!p.expired){
     ops.push(button('wrong','验证码错误'),button('expire','验证码过期'))
   }
   if(p.key==='pwdLogin')ops.push(button('badPass','密码错误'))
   if(p.key==='password'&&p.step===1)ops.push(button('mismatch','两次密码不一致'))
   if(['feedback','login','code','register','mobile','password','pwdLogin'].includes(p.key)&&!p.offline)ops.push(button('network','模拟下次请求失败'))
   return ops.length||p.offline?`<h3>异常演示</h3><div class="wave-states">${ops.join('')}${p.offline?button('online','取消模拟失败','selected'):''}</div>`:''
 }
 function resetCode(p){
   Object.assign(p,{sent:false,expired:false,digits:'',mode:0,error:'',until:0})
 }
 function handle(action,arg){
   const p=api.page
   const [op,value]=action==='account'?[arg,'']:[action,arg]
   const fail=text=>{p.error=text;refresh()}
   const unavailable=()=>{
     if(!p.offline)return false
     p.offline=false
     fail('网络连接异常，请重试')
     return true
   }
   const isPwd=p.key==='pwdLogin'
   const isLogin=loginPages.has(p.key)
   if(p.key==='feedback'&&op.startsWith('type-')){
     p.feedbackType=Number(op.slice(5));p.picker='';p.error=''
     return refresh()
   }
   p.error=''
   toast('')
   switch(op){
     case 'agree':S.agree=!S.agree;break
     case 'auth':case 'quick':
       if(!S.agree)return fail('请先阅读并同意相关协议')
       if(op==='auth')return go(value)
       if(value){p.provider=value;break}
       if(!unavailable())home()
       return
     case 'provider':
       if(!unavailable())home()
       return
     case 'authTab':{
       const dest=value==='1'?'pwdLogin':'code'
       if(dest!==p.key)return replace(dest)
       break
     }
     case 'forgot':return go('password','reset')
     case 'begin':p.step=1;break
     case 'network':p.offline=true;break
     case 'online':p.offline=false;break
     case 'send':
       if(seconds(p)&&!p.expired)return toast('请稍后重新获取')
       if(unavailable())return
       resetCode(p)
       p.sent=true
       p.until=api.now()+60000
       p.mode=1
       break
     case 'expire':
       p.expired=true;p.digits='';p.mode=0;p.until=0
       return fail('验证码已过期，请重新获取')
     case 'wrong':
       p.digits='';p.mode=1
       return fail('验证码错误，请重新输入')
     case 'fill':if(p.sent&&!p.expired){p.digits=sampleCode;p.mode=0}break
     case 'password':p.filled=true;p.mask=6;p.mode=1;break
     case 'badPass':
       p.filled=false;p.mask=0;p.mode=0
       return fail('密码错误，请重试或使用验证码登录')

     case 'sample-key':
       if(value==='完成'){p.mode=0;break}
       if(isPwd){
         // 密码键盘只演示长度，不存储输入的字符。
         p.mask=Math.max(0,Math.min(6,(p.mask||0)+(value==='删除'?-1:1)))
         p.filled=p.mask===6
         break
       }
       if(!p.sent||p.expired)return fail('请先获取验证码')
       p.mode=1
       if(value==='open')break
       if(value==='删除')p.digits=p.digits.slice(0,-1)
       else if(p.digits.length<sampleCode.length)p.digits+=value
       break
     case 'authDone':
       if(isLogin&&!S.agree)return fail('请先阅读并同意相关协议')
       if(isPwd){
         if(!p.filled)return fail('请先填入示例密码')
       }else{
         if(p.expired)return fail('验证码已过期，请重新获取')
         if(!p.sent)return fail('请先获取验证码')
         if(p.digits.length!==sampleCode.length)return fail('请输入完整的 6 位验证码')
         if(p.digits!==sampleCode){p.digits='';return fail('验证码错误，请重新输入')}
       }
       if(unavailable())return
       resetCode(p)
       if(p.key==='register'){p.complete=true;break}
       if(isLogin)return home()
       if(p.key==='mobile'&&(p.step===2||S.unbound)){S.unbound=false;S.phoneIndex=1-(S.phoneIndex||0);p.complete=true;break}
       p.step=p.key==='mobile'?2:1
       break
     case 'first':p.first=true;p.second=false;break
     case 'second':
       if(!p.first)return fail('请先填入新密码')
       p.second=true;break
     case 'mismatch':p.first=true;p.second=false;return fail('两次密码不一致，请重新确认')
     case 'savePass':
       if(!p.first||!p.second)return fail('请填写并确认示例密码')
       if(unavailable())return
       S.hasPassword=true;p.complete=true;break

     case 'enter':return home()
     case 'finish':
       if(api.prev)return back({completed:true})
       return home(['mobile','password'].includes(p.key)?'security':'settings')
     case 'pin':case 'pinAgain':case 'teenCode':p[op]=true;break
     case 'teen':case 'cancel-preview':p.pin=p.pinAgain=p.teenCode=false;p.confirm=true;break
     case 'teenSave':
       if(!p.confirm)return
       if(!p.pin||(!S.teen&&(!p.pinAgain||!p.teenCode)))return fail('请完成示例验证')
       S.teen=!S.teen;p.confirm=false
       break
     case 'dismiss':p.confirm=false;p.provider='';break
     case 'feedback-history':p.history=true;p.tab=0;break
     case 'feedback-back':p.picker='';p.history=false;break
     case 'feedback-type':p.picker='type';break
     case 'feedback-pics':p.images??=[];p.picker='pics';break
     case 'submit-feedback':{
       p.draft=document.querySelector('#suggest').value
       if(!feedbackTypes[p.feedbackType])return fail('请选择反馈类型')
       if(!p.draft.trim())return fail('请先填写问题描述')
       if(unavailable())return
       const records=S.feedbackList??=[]
       records.unshift({type:feedbackTypes[p.feedbackType],text:p.draft})
       p.complete=true;p.draft='';p.images=[];break
     }
     case 'apply':
       if(!p.confirm||S.cancelApplied)return
       S.cancelApplied=true;p.confirm=false;break
     case 'clear':S.cache='0 MB';back({completed:true});return toast('已清理示例缓存')
     case 'logout':S.agree=false;return home('login')
     default:throw Error('Unknown account action '+op)
   }
   refresh()
 }
 return {draw,controls,handle,tick}
}
