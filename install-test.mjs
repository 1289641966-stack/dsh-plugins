import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync,readdirSync,appendFileSync,chmodSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const scratch=mkdtempSync(join(tmpdir(),'DSH 部署 '))
const cwd=join(scratch,'安装目录')
const win=process.platform==='win32'
try{
  cpSync(resolve(process.argv[2]),cwd,{recursive:true})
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
  const run=()=>spawnSync(win?'pwsh':'sh',win?['-NoProfile','-File','install.ps1','desktop']:['install.sh','desktop'],{cwd,env:{...process.env,DSH_CLI:cli,DSH_HOME:home},encoding:'utf8'})
  const result=run()
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/8 installed versions verified/)
  const packages=join(cwd,'packages')
  appendFileSync(join(packages,readdirSync(packages)[0]),'damage')
  assert.notEqual(run().status,0)
  console.log('Installer contract, Unicode paths, unpacked versions and checksum rejection passed')
}finally{rmSync(scratch,{recursive:true,force:true})}
