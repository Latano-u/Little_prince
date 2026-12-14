import { readFile, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

// The scene has one JS entry and no external images. Inline it for file:// viewing.
const page = await readFile('dist/index.html','utf8')
const entry = page.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
assert(entry,'Expected a single Vite module')
const js = await readFile('dist/'+entry[1],'utf8')
const license = await readFile('node_modules/three/LICENSE','utf8')
const credits = 'Papercraft 0.7.0 by xikhar (MIT), adapted for B612.\nThree.js\n'+license
const inline = '<script type="module">\n/* '+credits+' */\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>'
await writeFile('dist/B612.html',page.replace(entry[0],()=>inline))
