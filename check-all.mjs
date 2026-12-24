import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { names, sync } from './catalog.mjs'
const root = dirname(import.meta.dirname)
const scratch = mkdtempSync(join(tmpdir(), 'dsh-quality-'))
const failures = []
try {
  for (const modules of [false, true]) sync(import.meta.dirname, { check: true, modules })
  execFileSync(process.execPath, ['--test','catalog.test.mjs','pool.test.mjs','links.test.mjs'], {cwd:import.meta.dirname, stdio:'inherit'})
  for (const name of names) {
    const cwd = join(root, name)
    const env = { ...process.env, DSH_HOME: join(scratch, name), DSH_PROFILE_DIR: join(cwd,'tests','engine'), DSH_REQUIRE_ENGINE: '1' }
    const run = (...args) => execFileSync('npm', args, { env, cwd, stdio: 'inherit', shell: process.platform === 'win32' })
    try {
      console.log('\n=== ' + name + ' ===')
      if (name === 'dsh-project-memory' && process.argv.includes('--install-engine')) {
        run('ci','--prefix','tests/engine','--ignore-scripts','--no-audit','--no-fund')
      }
      run('run','quality')
      run('test')
      if (process.argv.includes('--bench')) run('run','benchmark','--if-present')
    } catch (err) {
      failures.push(name)
      console.error(name, err.message)
    }
  }
} finally { rmSync(scratch, { recursive: true, force: true, maxRetries: 3 }) }
if (failures.length) throw Error('检查失败 ' + failures.join(', '))
console.log('全部 8 个插件和索引检查通过')
