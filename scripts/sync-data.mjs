import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// 主界面是 public/ 下的静态页，没法直接 import，构建前把数据同步过去
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const from = resolve(root, 'src/data/majors_full.json')
const to = resolve(root, 'public/data/majors_full.json')

mkdirSync(dirname(to), { recursive: true })
copyFileSync(from, to)
console.log('majors_full.json -> public/data/')
