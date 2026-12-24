import {names} from './catalog.mjs'
import {execFileSync} from 'node:child_process'
import {join,dirname} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const lock=JSON.parse(readFileSync(new URL('release-lock.json',import.meta.url)))
const owner=process.env.GITHUB_REPOSITORY_OWNER||'1289641966-stack'
assert.match(owner,/^[a-zA-Z0-9-]+$/)
for(const name of names){
  const sha=lock[name]
  assert.match(sha,/^[a-f0-9]{40}$/)
  const cwd=join(dirname(import.meta.dirname),name)
  if(process.argv.includes('--clone')){
    execFileSync('git',['clone','--no-checkout','https://github.com/'+owner+'/'+name+'.git',cwd])
    execFileSync('git',['checkout','--detach',sha],{cwd})
  }
  assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim(),sha)
  assert.equal(execFileSync('git',['status','--porcelain'],{cwd,encoding:'utf8'}).trim(),'')
}
