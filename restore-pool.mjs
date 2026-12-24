import {extract,backupRoot,home} from './shared/backup.js'
import path from 'node:path'
import fs from 'node:fs/promises'
import {randomUUID} from 'node:crypto'

const [id,flag]=process.argv.slice(2)
if(!process.env.DSH_HOME||!path.isAbsolute(home())||flag!=='--stopped'||!/^\d{13}-[a-f0-9-]{36}$/.test(id))
  throw Error('请退出所有 DSH 实例，设置绝对路径 DSH_HOME 后运行 node restore-pool.mjs 快照编号 --stopped')
const root=path.join(home(),'project-memory')
const pool=path.join(root,'shared-pool')
const old=path.join(root,'previous-'+randomUUID())
const staged=path.join(root,'.restore-'+randomUUID())
const folder=path.join(backupRoot('dsh-project-memory'),id)
if(!(await fs.lstat(root)).isDirectory())throw Error('仅支持默认项目记忆目录')
const lock=path.join(root,'.pool-restore')
await fs.writeFile(lock,JSON.stringify({old,staged,pool}),{flag:'wx',mode:0o600,flush:true})
let pending=false
try{
  await extract(folder,staged)
  const next=path.join(staged,'pool')
  if(!(await fs.lstat(next)).isDirectory())throw Error('快照没有共享池')
  const current=await fs.lstat(pool).catch(e=>{if(e.code!=='ENOENT')throw e})
  if(current){
    if(!current.isDirectory())throw Error('共享池路径不是普通目录')
    await fs.rename(pool,old)
    pending=true
  }
  try{await fs.rename(next,pool)}
  catch(error){
    if(pending)await fs.rename(old,pool)
    pending=false
    throw error
  }
  pending=false
  console.log('已还原共享池。',current?'原目录保留在 '+old:'未发现旧池')
}finally{
  if(!pending){
    await fs.rm(staged,{recursive:true,force:true})
    await fs.unlink(lock)
  }
}
