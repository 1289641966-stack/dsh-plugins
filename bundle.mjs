import {names,sync} from './catalog.mjs'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,renameSync,rmSync,existsSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const here=import.meta.dirname
if(!process.argv[2])throw Error('Specify a new output directory')
const final=resolve(process.argv[2])
assert.ok(!existsSync(final),'Output exists')
const dest=final+'.tmp-'+randomUUID()
const manifest=JSON.parse(readFileSync(join(here,'release-manifest.json')))
for(const modules of [false,true])sync(here,{modules,check:true})
const sums=[]
try{
  mkdirSync(join(dest,'packages'),{recursive:true})
  for(const name of names){
    const cwd=join(dirname(here),name)
    const meta=manifest.plugins[name]
    assert.ok(!existsSync(join(cwd,'local-'+name+'-'+meta.version+'.tgz')),'Archive already exists in source')
    const [pkg]=JSON.parse(execFileSync('npm',['pack','--json','--ignore-scripts'],{cwd,encoding:'utf8',shell:process.platform==='win32'}))
    assert.equal(pkg.name,meta.package)
    assert.equal(pkg.version,meta.version)
    assert.equal(pkg.filename,'local-'+name+'-'+meta.version+'.tgz')
    for(const f of pkg.files)assert.ok(!/(^|\/)(node_modules|\.git|\.dsh|\.env|\.credentials.yaml)(\/|$)/.test(f.path))
    const file='packages/'+pkg.filename
    renameSync(join(cwd,pkg.filename),join(dest,file))
    sums.push(createHash('sha256').update(readFileSync(join(dest,file))).digest('hex')+'  '+file)
  }
  writeFileSync(join(dest,'SHA256SUMS'),sums.join('\n')+'\n')
  for(const f of ['install.sh','install.ps1','安装说明.md'])copyFileSync(join(here,'deployment',f),join(dest,f))
  mkdirSync(join(dest,'recovery/shared'),{recursive:true})
  for(const f of ['shared/backup.js','recover.mjs','restore-pool.mjs'])copyFileSync(join(here,f),join(dest,'recovery',f))
  copyFileSync(join(here,"release-lock.json"),join(dest,"release-lock.json"))
  copyFileSync(join(here,'release-manifest.json'),join(dest,'release-manifest.json'))
  renameSync(dest,final)
}finally{rmSync(dest,{recursive:true,force:true})}
