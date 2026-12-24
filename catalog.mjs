import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'

export const names = ['code-atlas','data-space','github-workbench','project-memory','school-mail','side-chat','translate-excel','video-to-text'].map(n => 'dsh-' + n)
export const shared = {
  'lib/backup.js':'backup.js',
  'lib/resources.js':'resources.js',
  'tests/backup.test.mjs':'backup.test.mjs',
  'tests/resources.test.mjs':'resources.test.mjs',
  'lib/environment.js': 'environment.js',
  'tests/environment.test.mjs': 'environment.test.mjs',
  'lib/uninstall.js': 'uninstall.js',
  'scripts/quality.mjs': 'quality.mjs',
  '.github/workflows/quality.yml': 'quality.yml',
}
export function sync(indexDir, { check, modules }) {
  const root = dirname(indexDir)
  const read = path => readFileSync(path, 'utf8').replaceAll('\r\n','\n')
  const output = new Map()
  let table = read(join(indexDir, 'README.md'))
  const plugins = {}
  for (const name of names) {
    const dir = join(root, name)
    const pkg = JSON.parse(read(join(dir, 'package.json')))
    if (pkg.name !== '@local/' + name || !/^\d+\.\d+\.\d+$/.test(pkg.version) || !pkg.engines?.dsh) throw new Error('清单不匹配 ' + name)
    if (modules) {
      for (const [file, source] of Object.entries(shared)) output.set(join(dir, file), read(join(indexDir, 'shared', source)))
      if (pkg.scripts?.benchmark) output.set(join(dir, "scripts/measure.mjs"), read(join(indexDir, "shared/measure.mjs")))
    } else {
      const pattern = new RegExp('(https://github[.]com/1289641966-stack/' + name + '> \\| )[^ |\\n]+','g')
      if (table.match(pattern)?.length !== 1) throw new Error('安装索引缺失或重复 ' + name)
      table = table.replace(pattern, (_, prefix) => prefix + pkg.version)
      plugins[name] = { package: pkg.name, version: pkg.version, dsh: pkg.engines.dsh }
    }
  }
  if (!modules) {
    output.set(join(indexDir, 'README.md'), table)
    output.set(join(indexDir, 'release-manifest.json'), JSON.stringify({ schema: 1, plugins }, null, 2) + '\n')
  }
  const drift = [...output].filter(([path, content]) => !existsSync(path) || read(path) !== content)
  if (check && drift.length) throw new Error('文件未同步\n' + drift.map(([path]) => path).join('\n'))
  for (const [path, content] of drift) {
    mkdirSync(dirname(path), {recursive: true})
    writeFileSync(path, content)
  }
  console.log(modules ? '共享文件' : '版本清单', '8 个插件，更新文件数', drift.length)
}
