import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

async function hashOf(path) {
  return createHash('sha1').update(await readFile(path)).digest('hex').slice(0, 8)
}

const js = await hashOf('dist/nav.js')
const css = await hashOf('dist/nav.css')

let html = await readFile('dist/app.html', 'utf8')
html = html.replace('href="nav.css"', `href="nav.css?v=${css}"`)
html = html.replace('src="nav.js"', `src="nav.js?v=${js}"`)
await writeFile('dist/app.html', html)

console.log(`stamped nav.css?v=${css} nav.js?v=${js}`)
