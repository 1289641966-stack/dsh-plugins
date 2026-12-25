// DSH_LINKS_BEGIN
const linkId='__PLUGIN__'
const linkNames={'data-space':'资料空间','translate-excel':'翻译与词汇','code-atlas':'代码全貌解读','side-chat':'侧边聊天','video-to-text':'视频转文字','school-mail':'同济邮箱','github-workbench':'GitHub 工作台','project-memory':'记忆与隐私'}
const linkActions={'data-space':'选择空间保存资料','translate-excel':'翻译正文、字幕与复习生词','code-atlas':'本地阅读代码与调用关系','side-chat':'在当前对话打开讨论草稿','video-to-text':'转写、字幕与课程笔记','school-mail':'收件箱、待办与日程','github-workbench':'仓库、分支与文件','project-memory':'检查共享范围与恢复状态'}
let linkHub
function makeLinkHub(){
  const plugins=new Map(),listeners=new Set()
  let packet,timer,dialog
  function broadcast(){for(const fn of listeners)fn()}
  function clear(){clearTimeout(timer);packet=null;broadcast()}
  function navigate(id){
    const go=plugins.get(id)
    if(!go)throw Error('请先安装并启用'+linkNames[id])
    go()
  }
  function send(source,target,item){
    if(packet?.busy)throw Error('正在接收上一份资料，请稍后再试')
    if(!plugins.has(target))throw Error('请先安装并启用'+linkNames[target])
    if(!item||!item.name||(!item.file&&!item.text?.trim()&&!item.files?.length))throw Error('没有可转交的内容')
    const bytes=item.file?.size??new Blob([item.text||JSON.stringify(item.files)]).size
    if(bytes>12*1024*1024)throw Error('一次最多转交 12 MB，请缩小范围')
    if(!window.confirm([linkNames[source]+' → '+linkNames[target],item.name+' · '+Math.ceil(bytes/1024)+' KB',item.text?.slice(0,180)||'',packet?'将替换尚未接收的内容。':'','仅在当前窗口暂存 2 分钟，目标页确认后才会使用。继续？'].filter(Boolean).join('\n')))return false
    clear()
    packet={source,target,item,until:Date.now()+120000}
    timer=setTimeout(clear,120000)
    broadcast()
    try{navigate(target)}catch(e){clear();throw e}
    return true
  }
  function palette(){
    if(dialog?.open){dialog.close();return}
    const node=(tag,text,css)=>{const el=document.createElement(tag);if(text)el.textContent=text;el.style.cssText=css||'';return el}
    dialog=node('dialog','','margin:auto;width:min(500px,92vw);box-sizing:border-box;overflow:auto;max-height:80vh;border:1px solid var(--dsw-alias-border-l1,#8885);border-radius:17px;padding:18px;background:var(--dsw-alias-bg-base,Canvas);color:var(--dsw-alias-label-primary,CanvasText);box-shadow:0 18px 64px #0003;font:14px/1.5 system-ui')
    dialog.setAttribute('aria-label','插件工作台')
    const box=dialog
    const pending=node('div')
    function renderPending(){
      pending.replaceChildren()
      const p=packet
      if(!p)return
      const line=node('div','待接收 · '+linkNames[p.target]+' · '+p.item.name.slice(0,72),'margin:8px 0;font-size:13px;overflow-wrap:anywhere')
      const resume=node('button','打开目标页','background:transparent;border:0;cursor:pointer;color:inherit')
      resume.onclick=()=>{box.close();if(packet===p)navigate(p.target)}
      const discard=node('button','丢弃','background:transparent;border:0;cursor:pointer;color:inherit')
      discard.onclick=()=>{if(packet===p&&!p.busy)clear()}
      line.append(resume,discard);pending.append(line)
    }
    listeners.add(renderPending)
    renderPending()
    box.onclose=()=>{listeners.delete(renderPending);box.remove()}
    const header=node('div','','display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px')
    const close=node('button','×','cursor:pointer;color:inherit;background:transparent;border:0;font-size:20px;line-height:1;border-radius:7px;width:28px;height:28px')
    close.setAttribute('aria-label','关闭')
    close.onclick=()=>box.close()
    header.append(node('strong','插件工作台','font-size:17px;font-weight:600'),close)
    const input=node('input','','box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1,#8886);border-radius:9px;background:var(--dsw-alias-bg-layer-1,transparent);color:inherit;font:inherit')
    input.placeholder='搜索插件或操作'
    input.setAttribute('aria-label',input.placeholder)
    const list=node('div','','margin:12px -4px 0;max-height:52vh;overflow:auto;padding:2px 4px')
    const icons={
      'data-space':'M3 6h7l2 2h9v12H3z M3 11h18',
      'video-to-text':'M4 4h16v16H4z M10 8l6 4-6 4z',
      'code-atlas':'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16',
      'project-memory':'M4 7l8-4 8 4-8 4z M4 12l8 4 8-4 M4 17l8 4 8-4',
      'side-chat':'M4 4h16v13h-9l-6 4v-4H4z M8 9h8 M8 13h5',
      'school-mail':'M3 5h18v14H3z M3 6l9 7 9-7',
      'github-workbench':'M6 8v8 M6 16c0-6 12-2 12-8 M3.5 5.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M15.5 5.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M3.5 18.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
      'translate-excel':'M3 6h12 M9 3v3 M6 9l6 7 M13 6Q11 14 3 17 M13 21l4-11 4 11 M15 17h4'
    }
    let current
    function choose(button){
      if(current){current.style.background='transparent';current.lastChild.style.opacity='0'}
      current=button
      if(button){button.style.background='var(--dsw-alias-bg-layer-2,#8882)';button.lastChild.style.opacity='.7'}
    }
    function render(){
      list.replaceChildren()
      for(const [id,name] of Object.entries(linkNames)){
        const active=plugins.has(id)
        if(!(id+name+linkActions[id]).toLowerCase().includes(input.value.trim().toLowerCase()))continue
        const b=node('button','','display:flex;align-items:center;text-align:left;gap:12px;width:100%;padding:9px 12px;border:0;border-radius:9px;background:transparent;color:inherit;cursor:pointer;font:inherit')
        const template=document.createElement('template')
        template.innerHTML='<svg></svg>'
        const svg=template.content.firstChild
        for(const [key,value] of Object.entries({width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.6,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':true}))svg.setAttribute(key,value)
        const path=document.createElementNS(svg.namespaceURI,'path')
        path.setAttribute('d',icons[id]);svg.append(path)
        const copy=node('span','','flex:1;display:flex;gap:2px 12px;flex-wrap:wrap;align-items:center;justify-content:space-between')
        copy.append(node('span',name,'font-weight:500'),node('span',active?linkActions[id]:'未启用','font-size:12px;color:var(--dsw-alias-label-secondary)'))
        const arrow=node('span','↵','opacity:0')
        arrow.setAttribute('aria-hidden','true')
        b.append(svg,copy,arrow)
        b.disabled=!active
        if(!active){b.style.opacity='.45';b.style.cursor='default'}
        else b.onmouseenter=b.onfocus=()=>choose(b)
        b.onclick=()=>{box.close();try{navigate(id)}catch(e){window.alert(e.message)}}
        list.append(b)
      }
      choose(list.querySelector('button:enabled'))
      if(!list.childElementCount)list.append(node('p','没有匹配的操作','text-align:center;padding:18px;color:var(--dsw-alias-label-secondary)'))
    }
    input.oninput=render
    input.onkeydown=e=>{
      if(e.isComposing)return
      if(e.key==='Enter'){e.preventDefault();current?.click();return}
      if(!['ArrowUp','ArrowDown'].includes(e.key))return
      const items=Array.from(list.querySelectorAll('button:enabled'))
      if(!items.length)return
      e.preventDefault()
      choose(items[(items.indexOf(current)+(e.key==='ArrowUp'?-1:1)+items.length)%items.length])
      current.scrollIntoView({block:'nearest'})
    }
    render()
    box.append(header,input,pending,list,node('small','↑ ↓ 选择　↵ 打开　Esc 关闭','display:block;color:var(--dsw-alias-label-secondary);border-top:1px solid var(--dsw-alias-border-l1);margin-top:10px;padding-top:10px;font-size:12px'))
    const host=document.querySelector('[data-dsh-workbench]')
    if(!host){listeners.delete(renderPending);return}
    host.append(box);box.showModal();input.focus()
  }
  const keyboard=e=>{
    if(e.defaultPrevented||e.repeat||e.isComposing||!(e.metaKey||e.ctrlKey)||!e.shiftKey||e.altKey||e.code!=='KeyK')return
    e.preventDefault();palette()
  }
  return {plugins,listeners,palette,send,clear,peek(id){return packet?.target===id&&packet.until>Date.now()?packet:null},
    register(id,go){
      if(!plugins.size)window.addEventListener('keydown',keyboard)
      plugins.set(id,go);broadcast()
      return ()=>{
        if(plugins.get(id)!==go)return
        plugins.delete(id)
        if(packet?.target===id||packet?.source===id)clear()
        if(!plugins.size){window.removeEventListener('keydown',keyboard);dialog?.close()}
        broadcast()
      }
    }}
}
function registerLinks(ctx){
  if(typeof window==='undefined'||typeof window.addEventListener!=='function'||typeof document==='undefined')return
  linkHub=window[Symbol.for('dsh.local.link.v1')]??=makeLinkHub()
  ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:'workbench-'+linkId,order:190},()=>h('div',{'data-dsh-workbench':linkId,style:{display:'contents'}})))
  ctx.effect(()=>linkHub.register(linkId,()=>{
    const layout=ctx.get?.('layout')||ctx.layout
    if(!layout?.selectPanel)throw Error('当前 DSH 不支持切换面板，请通过左栏打开')
    layout.selectPanel(linkId==='side-chat'?null:linkId==='code-atlas'?'code-atlas-0b9e4e01':linkId)
    if(linkId==='side-chat'){
      const right=ctx.get?.('sidebarRight')
      if(right?.openTab)setTimeout(()=>right.openTab('side-chat'),160)
      else window.alert('请在当前主对话的右侧边栏打开「侧边聊天」。')
    }
  }),'插件工作台')
}
const linkStyle={border:'1px solid var(--dsw-alias-border-l1,#8885)',background:'transparent',borderRadius:7,padding:'5px 9px',color:'inherit',font:'inherit',fontSize:12,cursor:'pointer',margin:2}
function linkOut(target,label,read){
  if(!linkHub?.plugins.has(target))return null
  return h('button',{type:'button',style:linkStyle,onClick:async e=>{
    const b=e.currentTarget;b.disabled=true
    try{linkHub.send(linkId,target,await read())}catch(err){window.alert(err.message)}finally{b.disabled=false}
  }},label)
}
function LinkInbox({accept,caption,disabled}){
  const [,tick]=React.useState(0)
  const refresh=()=>tick(x=>x+1)
  const [error,note]=React.useState(''),[busy,setBusy]=React.useState(false)
  React.useEffect(()=>{if(!linkHub)return;linkHub.listeners.add(refresh);refresh();return ()=>linkHub.listeners.delete(refresh)},[])
  const p=linkHub?.peek(linkId)
  React.useEffect(()=>{note('')},[p])
  if(!p)return null
  return h('section',{'aria-label':'待接收资料',style:{flexShrink:0,padding:'8px 12px',fontSize:13,overflowWrap:'anywhere',borderBottom:'1px solid var(--dsw-alias-border-l1,#8885)'}},
    h('strong',null,'来自'+linkNames[p.source]+' · '),p.item.name.slice(0,96),
    h('button',{type:'button',style:linkStyle,disabled:disabled||busy,onClick:async()=>{
      if(linkHub.peek(linkId)!==p||p.busy)return
      p.busy=true;setBusy(true);note('')
      try{await accept(p.item);if(linkHub.peek(linkId)===p)linkHub.clear()}
      catch(e){note(e.message)}finally{setBusy(false);p.busy=false}
    }},caption),h('button',{type:'button',disabled:busy,style:linkStyle,onClick:()=>{if(linkHub.peek(linkId)===p)linkHub.clear()}},'丢弃'),
    error?h('div',{role:'alert'},error):null)
}
// DSH_LINKS_END
