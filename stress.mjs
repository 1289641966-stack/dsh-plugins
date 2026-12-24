import {Search} from '../dsh-data-space/lib/search.js'
import {chunks,lengthOf} from '../dsh-video-to-text/lib/pcm.js'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root=fs.mkdtempSync(join(tmpdir(),'pressure-'))
process.env.DSH_HOME=root
const mb=()=>Math.round(process.memoryUsage.rss()/1048576)
try{
 const sparse=join(root,'sparse')
 fs.writeFileSync(sparse,'')
 fs.truncateSync(sparse,1024*1048576+4)
 const initial=mb()
 let bytes=0,peak=initial,block=0
 for(const raw of chunks(sparse,lengthOf(sparse))){
   bytes+=raw.length;block=Math.max(block,raw.length);peak=Math.max(peak,mb())
 }
 assert.equal(bytes,1073741828)
 console.log({bytes,initial,peak,block})
 const index=new Search()
 const files=Array.from({length:2000},(_,i)=>({id:i,path:join(root,String(i)),name:i+'.txt'}))
 for(const f of files)fs.writeFileSync(f.path,'项目记忆和数据一致性 '.repeat(120)+f.id)
 let reads=0
 const find=async q=>{
   reads=0
   const time=performance.now()
   const result=await index.find(files,q,f=>{reads++;return fs.promises.readFile(f.path,'utf8')})
   return {ms:Math.round(performance.now()-time),count:result.total,reads,rss:mb()}
 }
 const cold=await find('数据一致性')
 console.log({cold})
 const times=[]
 let high=mb()
 for(let i=0;i<100;i++){
   const hot=await find('数据一致性')
   assert.equal(hot.count,2000)
   assert.equal(hot.reads,0)
   high=Math.max(high,hot.rss);times.push(hot.ms)
 }
 fs.writeFileSync(files[0].path,'modified')
 const changed=await find('modified')
 assert.equal(changed.reads,1)
 assert.equal(changed.count,1)
 console.log({median:times.sort((a,b)=>a-b)[50],high,changed})
 index.reset()
}finally{fs.rmSync(root,{recursive:true,force:true})}
