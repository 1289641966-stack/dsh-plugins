import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {backups} from './shared/backup.js'
test('offline pool replacement retains rollback copy and rejects damage',async t=>{
  const home=await fs.mkdtemp(join(tmpdir(),'pool-'))
  t.after(()=>fs.rm(home,{force:true,recursive:true}))
  const root=join(home,'project-memory'),pool=join(root,'shared-pool'),file=join(pool,'item')
  const dir=join(home,'backups/plugins/dsh-project-memory')
  await fs.mkdir(pool,{recursive:true})
  await fs.writeFile(file,'before')
  const {id}=await backups(dir,()=>({pool})).save(true)
  await fs.writeFile(file,'after')
  const run=()=>execFileSync(process.execPath,[join(import.meta.dirname,'restore-pool.mjs'),id,'--stopped'],{env:{...process.env,DSH_HOME:home},stdio:'pipe'})
  run()
  assert.equal(await fs.readFile(file,'utf8'),'before')
  const previous=(await fs.readdir(root)).find(x=>x.startsWith('previous-'))
  assert.equal(await fs.readFile(join(root,previous,'item'),'utf8'),'after')
  await fs.writeFile(join(dir,id,'data/pool/item'),'wrong')
  assert.throws(run)
  assert.equal(await fs.readFile(file,'utf8'),'before')
})
