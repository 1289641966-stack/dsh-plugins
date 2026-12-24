import {verify,extract} from './shared/backup.js'
import path from 'node:path'
const [folder,target]=process.argv.slice(2)
if(!folder)throw Error('node recover.mjs <快照目录> [新建恢复目录]')
const data=await verify(path.resolve(folder))
if(target)await extract(path.resolve(folder),path.resolve(target))
console.log(target?'已校验并导出至新目录':'已校验',data.files.length,'个文件')
