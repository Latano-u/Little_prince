import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {build} from 'vite'
import {planting} from './planting.js'

const ids=[...new Set(planting().map(p=>p.id))]
if(ids.some(id=>!existsSync('kit/models/'+id+'.glb')))
  execFileSync(process.execPath,['build.js'],{cwd:'kit',stdio:'inherit'})
const data=Object.fromEntries(ids.map(id=>[id,gzipSync(readFileSync('kit/models/'+id+'.glb')).toString('base64')]))
const src=await build({configFile:false,logLevel:'error',build:{
  lib:{entry:'atlas/main.js',name:'B612Atlas',formats:['iife']},write:false,minify:true
}})
const bundle=src[0].output.find(x=>x.type==='chunk').code
const license='Papercraft 0.7.0 by xikhar (MIT), adapted for B612.\nThree.js\n'+readFileSync('node_modules/three/LICENSE','utf8')
const doc=readFileSync('atlas/shell.html','utf8')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/B612-Atlas.html',doc.replace('<!--entry-->',()=>'<script>/* '+license+' */\nconst files='+JSON.stringify(data)+';\n'+bundle.replace(/<\/script/gi,'<\\/script')+'</script>'))
console.log('dist/B612-Atlas.html',ids.length,'models',planting().length,'instances')
