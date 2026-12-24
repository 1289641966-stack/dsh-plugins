import {existsSync,realpathSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,rmSync,readdirSync,appendFileSync,chmodSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const scratch=join(realpathSync.native(tmpdir()),'DSH 部署 '+randomUUID().slice(0,10))
mkdirSync(scratch)
const cwd=join(scratch,'安装目录')
const win=process.platform==='win32'
try{
  const source=resolve(process.argv[2])
  mkdirSync(join(cwd,'packages'),{recursive:true})
  for(const file of ['install.ps1','install.sh','SHA256SUMS',...readdirSync(join(source,'packages')).map(f=>join('packages',f))]){
    copyFileSync(join(source,file),join(cwd,file))
  }
  for(const f of ['install.ps1','install.sh','SHA256SUMS'])assert.ok(existsSync(join(cwd,f)),f)
  const home=join(scratch,'test-profile')
  const cli=join(scratch,win?'test.ps1':'test.sh')
  writeFileSync(cli,win?'node "$PSScriptRoot/test.cjs" @args\nif($LASTEXITCODE){exit $LASTEXITCODE}\n':'#!/bin/sh\nexec node "$(dirname "$0")/test.cjs" "$@"\n')
  chmodSync(cli,0o700)
  writeFileSync(join(scratch,'test.cjs'),String.raw`
    const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
    const args=process.argv.slice(2)
    assert.deepEqual(args.slice(0,6),['plugin','--profile','desktop','add','--offline','--ignore-scripts'])
    assert.equal(args.length,14)
    for(const pack of args.slice(6)){
      const [,name]=path.basename(pack).match(/^local-(dsh-[a-z-]+)-[0-9.]+\.tgz$/)
      const dest=path.join(process.env.DSH_HOME,'profiles/desktop/node_modules/@local',name)
      fs.mkdirSync(dest,{recursive:true})
      // Windows tar loses Unicode in command-line paths. Node handles both paths.
      require('node:child_process').execFileSync('tar',['-xzf','-','--strip-components','1'],{cwd:dest,input:fs.readFileSync(pack)})
      assert.equal(JSON.parse(fs.readFileSync(path.join(dest,'package.json'))).name,'@local/'+name)
    }
  `)
  const pwsh=join(process.env.ProgramFiles||'','PowerShell','7','pwsh.exe')
  const shell=win?(existsSync(pwsh)?pwsh:'pwsh.exe'):'sh'
  const run=()=>{
    const child=spawnSync(shell,win?['-NoProfile','-File',join(cwd,'install.ps1'),'desktop']:[join(cwd,'install.sh'),'desktop'],{env:{...process.env,DSH_CLI:cli,DSH_HOME:home},encoding:'utf8'})
    if(child.error)throw child.error
    assert.equal(child.signal,null)
    return child
  }
  const result=run()
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/8 installed versions verified/)
  const packages=join(cwd,'packages')
  appendFileSync(join(packages,readdirSync(packages)[0]),'damage')
  const damaged=run()
  assert.notEqual(damaged.status,0)
  assert.match(damaged.stderr+damaged.stdout,/checksum mismatch|FAILED|did NOT match/i)
  console.log('Installer contract, Unicode paths, unpacked versions and checksum rejection passed')
}finally{rmSync(scratch,{recursive:true,force:true})}
