import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {names} from './catalog.mjs'
const source=readFileSync(new URL('./shared/links.inc',import.meta.url),'utf8')
test('all eight clients bundle identical workbench logic with their own id',()=>{
 for(const name of names){
   const client=readFileSync(new URL('../'+name+'/client.js',import.meta.url),'utf8')
   const between=client.slice(client.indexOf('// DSH_LINKS_BEGIN'),client.indexOf('// DSH_LINKS_END'))
   const clean=s=>s.trim().split('\n').map(l=>l.trim()).join('\n')
   assert.equal(clean(between),clean(source.split('// DSH_LINKS_END')[0].replace('__PLUGIN__',name.slice(4))))
   assert.equal(client.match(/registerLinks\(ctx\)\s*$/gm)?.length,1)
 }
})
test('optional recipients, confirmation, target isolation, expiry and unload',()=>{
 let ok=false,expire,opened=0
 const window={addEventListener(){},removeEventListener(){},confirm:()=>ok}
 const hub=vm.runInNewContext(source+'\nmakeLinkHub()',{window,Blob,setTimeout(fn,ms){assert.equal(ms,120000);expire=fn},clearTimeout(){}})
 const item={name:'report',text:'local data'}
 const send=()=>hub.send('school-mail','data-space',item)
 assert.throws(send)
 const off=hub.register('data-space',()=>opened++)
 assert.equal(send(),false)
 assert.equal(opened,0)
 ok=true
 assert.equal(send(),true)
 assert.equal(hub.peek('data-space').item,item)
 assert.equal(hub.peek('side-chat'),null)
 assert.throws(()=>hub.send('school-mail','data-space',{name:'large',file:{size:13*1048576}}))
 assert.equal(hub.peek('data-space').item,item)
 expire()
 assert.equal(hub.peek('data-space'),null)
 send();off()
 assert.equal(hub.peek('data-space'),null)
 assert.throws(send)
})
