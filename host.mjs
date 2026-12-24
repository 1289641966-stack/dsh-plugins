// Dedicated test hosts only. No mailbox, model or GitHub login required.
import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const cwd=resolve(process.argv[2]||'offline')
const manifest=JSON.parse(readFileSync(join(cwd,'release-manifest.json'))).plugins
const scratch=mkdtempSync(join(tmpdir(),'DSH test-'))
const win=process.platform==='win32'
const cli=process.env.DSH_CLI||'dsh'
const command=win&&cli.includes(' ')?'"'+cli+'"':cli
const env={...process.env,HOME:join(scratch,'home'),USERPROFILE:join(scratch,'home'),DSH_HOME:join(scratch,'dsh'),DSH_CLI:cli}
delete env.DSH_PROFILE_DIR
for(const p of [env.HOME,env.DSH_HOME])mkdirSync(p)
const run=(command,args)=>{
  const r=spawnSync(command,args,{cwd,env,timeout:180000,encoding:'utf8',shell:win&&command!=='pwsh'})
  assert.equal(r.status,0,'Failed: '+command+' '+args.slice(0,2).join(' '))
}
let child
try{
  run(command,['web','--help'])
  for(let n=0;n<2;n++)run(win?'pwsh':'sh',win?['-NoProfile','-File','install.ps1','web']:['install.sh','web'])
  child=spawn(command,['web','--host','127.0.0.1','--port','0','--no-open'],{cwd,env,shell:win,stdio:['ignore','pipe','pipe']})
  let log='',failed=false
  child.on('error',()=>{failed=true})
  for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk.toString()).slice(-16000)})
  for(let i=0;i<180;i++){
    await delay(500)
    if(failed||child.exitCode!=null)throw Error('DSH stopped before readiness')
    const match=log.match(/http:\/\/127\.0\.0\.1:\d+[^\s]*/)
    if(!match)continue
    const url=new URL(match[0])
    const boot=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(8000)})
    const cookie=boot.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ')
    await boot.body?.cancel()
    for(const [id,meta] of Object.entries(manifest)){
      const res=await fetch(new URL('/api/plugin-check/'+id,url.origin),{headers:{cookie},redirect:'manual',signal:AbortSignal.timeout(8000)})
      assert.equal(res.status,200,id)
      const status=await res.json()
      assert.equal(status.id,id)
      assert.equal(status.version,meta.version)
      console.log(id,status.version,status.checks.filter(c=>!c.ok).map(c=>c.label))
    }
    console.log('DSH Web registered all eight plugins')
    break
  }
  assert.match(log,/http:\/\/127\.0\.0\.1:\d+/)
}finally{
  if(child?.pid&&child.exitCode==null){
    if(win)spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'])
    else child.kill('SIGTERM')
    for(let n=0;n<50&&child.exitCode==null&&child.signalCode==null;n++)await delay(100)
    if(child.exitCode==null&&child.signalCode==null)child.kill('SIGKILL')
  }
  rmSync(scratch,{recursive:true,force:true,maxRetries:5})
}
