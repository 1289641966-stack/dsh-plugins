import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, cpSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { names, sync } from './catalog.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'dsh-catalog-'))
  t.after(() => rmSync(root, {recursive:true,force:true}))
  const dir = join(root, 'dsh-plugins')
  mkdirSync(dir)
  for (const file of ['README.md','shared']) cpSync(join(import.meta.dirname, file), join(dir,file), {recursive:true})
  for (const name of names) {
    mkdirSync(join(root, name))
    writeFileSync(join(root,name,'package.json'), JSON.stringify({name:'@local/'+name,version:'9.9.9',engines:{dsh:'test'},scripts:{benchmark:'test'}}))
  }
  return { dir, root }
}

test('sync is idempotent, detects drift and does not write in check mode', t => {
  const {dir, root} = fixture(t)
  for (const modules of [true,false]) {
    sync(dir, {modules})
    sync(dir, {modules,check:true})
    const target = modules ? join(root,names[0],'lib','uninstall.js') : join(dir,'release-manifest.json')
    writeFileSync(target, 'drift')
    assert.throws(() => sync(dir,{modules,check:true}), /未同步/)
    assert.equal(readFileSync(target, 'utf8'), 'drift')
    sync(dir,{modules})
    sync(dir,{modules,check:true})
  }
})
test('invalid last repository prevents partial publication', t => {
  const {dir,root} = fixture(t)
  const file = join(dir,'README.md')
  const initial = readFileSync(file,'utf8')
  writeFileSync(join(root,names.at(-1),'package.json'), '{}')
  assert.throws(() => sync(dir, {}), /不匹配/)
  assert.equal(readFileSync(file,'utf8'),initial)
})
