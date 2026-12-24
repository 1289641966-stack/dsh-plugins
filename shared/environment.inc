function EnvironmentCheck() {
  const dialog = React.useRef(null)
  const [report,setReport] = React.useState(null)
  const [busy,setBusy] = React.useState(false)
  const zh = typeof document === 'undefined' || (document.documentElement.lang || navigator.language || 'zh').startsWith('zh')
  const tr = (a,b) => zh ? a : b
  const title = tr('环境检查','Environment check')
  const labels = {
    storage:tr('DSH 数据目录可写','Writable DSH home'), model:tr('模型服务接口','Model service'),
    sessions:tr('对话服务','Session service'),credentials:tr('凭据服务','Credential service'),
    platform:tr('自动安装平台支持','Runtime platform support'),engine:tr('记忆引擎','Memory engine'),
    video:tr('解码和 OCR','Video decoding and OCR'),speech:tr('语音模块路径','Speech module path'),
    template:tr('Excel 模板','Excel template'),
  }
  const fixes = {
    storage:tr('检查 DSH 数据目录的写入权限。','Check write access to DSH home.'),
    model:tr('在 DSH 设置中启用模型服务。','Enable model services in DSH.'),
    sessions:tr('重新打开主对话。','Reopen the main conversation.'),
    credentials:tr('请在桌面版启用凭据服务。','Enable the desktop credential service.'),
    reveal:tr('请使用系统文件管理器手动打开路径。','Open the path in a file manager.'),
    git:tr('安装 Git 并重启 DSH。没有 Git 时可用 tar 下载源码快照。','Install Git and restart DSH. With tar, a source snapshot is still available.'),
    tar:tr('安装 tar 以使用归档下载。Git 克隆仍可单独使用。','Install tar for archive downloads. Git can clone independently.'),
    platform:tr('请使用支持的系统和处理器。','Use a supported OS and processor.'),
    engine:tr('检查独立引擎是否已启用且为 0.8.9，或重新安装内置版。','Check standalone engine 0.8.9 or reinstall the bundled version.'),
    video:tr('等待自检结束。若失败，在视频页重试安装。','Wait for validation, then retry on the video page if needed.'),
    speech:tr('检查 DSH 安装包中的 sherpa-onnx-node。','Check sherpa-onnx-node in the DSH installation.'),
    template:tr('重新安装插件，已有词汇表请保留。','Reinstall the plugin and keep existing workbooks.'),
  }
  async function check(){
    setBusy(true)
    try {
      const r=await fetch('/api/plugin-check/PLUGIN_ID',{cache:'no-store',signal:AbortSignal.timeout(7000)})
      if (!r.ok) throw Error()
      const data=await r.json()
      if (!Array.isArray(data.checks)) throw Error()
      setReport(data)
    }catch{setReport(false)}finally{setBusy(false)}
  }
  const btn={display:'inline-flex',alignItems:'center',justifyContent:'center',gap:6,padding:'6px 10px',border:'1px solid var(--dsw-alias-border-l1)',borderRadius:8,background:'var(--dsw-alias-bg-base)',color:'var(--dsw-alias-label-primary)',font:'inherit',fontSize:13,cursor:'pointer'}
  const muted={color:'var(--dsw-alias-label-secondary)',fontSize:12,lineHeight:1.65,overflowWrap:'anywhere'}
  return h(React.Fragment,null,
    h('button',{type:'button',title,'aria-label':title,'aria-haspopup':'dialog',style:{...btn,width:30,height:30,padding:0,flex:'none',border:0,color:muted.color},onClick:()=>{dialog.current.showModal();void check()}},
      h('svg',{width:17,height:17,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round','aria-hidden':true},h('circle',{cx:12,cy:12,r:9}),h('path',{d:'M12 11v5M12 7.5v.2'}))),
    h('dialog',{ref:dialog,'aria-label':title,style:{background:'var(--dsw-alias-bg-base)',color:'var(--dsw-alias-label-primary)',margin:'auto',width:'min(390px,92vw)',maxHeight:'85vh',padding:22,borderRadius:16,border:'1px solid var(--dsw-alias-border-l1)',boxShadow:'0 12px 48px color-mix(in srgb,var(--dsw-alias-label-primary) 13%,transparent)',textAlign:'left',fontSize:14,lineHeight:1.6,overflow:'auto',whiteSpace:'normal'}},
      h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between'}},h('strong',{style:{fontSize:17}},title),h('button',{type:'button',style:btn,onClick:()=>dialog.current.close()},tr('关闭','Close'))),
      h('div',{'aria-live':'polite',style:{margin:'12px 0'}},busy?tr('检查中…','Checking…'):report===false?tr('无法读取状态，请重启 DSH 后重试。','Restart DSH and try again.'):report?h(React.Fragment,null,
        h('p',{style:{...muted,marginBottom:14}},report.id+' '+report.version+' · '+report.system+' '+report.arch+' · Node '+report.node),
        report.checks.map(item=>h('div',{key:item.label,style:{borderTop:'1px solid var(--dsw-alias-border-l1)',padding:'10px 0'}},
          h('div',{style:{display:'flex',justifyContent:'space-between',gap:12}},labels[item.label]||item.label,h('span',{style:{color:item.ok?'var(--dsw-alias-state-success-primary)':'var(--dsw-alias-state-warn-primary)'}},item.ok?tr('通过','OK'):tr('待处理','Check'))),
          !item.ok?h('div',{style:muted},fixes[item.help]):null)),
        h('p',{style:muted},tr('仅检查本机组件与路径。账号、模型调用和网络连接未测试。','Local components and paths only. Accounts, inference and network access are untested.'))):null),
      h('button',{type:'button',disabled:busy,onClick:check,style:btn},tr('重新检查','Check again'))))
}
