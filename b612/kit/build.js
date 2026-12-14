import {writeFileSync,readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {build} from 'vite'
import {village} from './village.js'
import {catalog} from './pack.js'
import {props} from './props.js'
import {story} from './story.js'
village()
story()
import {nature} from './nature.js'
props()
import {terrain} from './terrain.js'
nature()
terrain()
writeFileSync('catalog.json',JSON.stringify(catalog,null,2))
const src=await build({configFile:false,logLevel:'error',build:{
  lib:{entry:'studio.js',name:'PaperStudio',formats:['iife']},write:false,minify:true
}})
const bundle=src[0].output.find(x=>x.type==='chunk').code
const data=catalog.map(a=>gzipSync(readFileSync('models/'+a.id+'.glb')).toString('base64'))
const doc=readFileSync('studio.html','utf8')
const license=readFileSync('../node_modules/three/LICENSE','utf8')
writeFileSync('B612-assets.html',doc.replace('<!--entry-->',()=>'<script>/* '+license+' */\nconst records='+JSON.stringify(catalog)+', blobs='+JSON.stringify(data)+';\n'+bundle.replace(/<\/script/gi,'<\\/script')+'</script>'))
console.log(catalog.length,'GLB files,',catalog.reduce((sum,a)=>sum+a.triangles,0),'triangles')
