import {layout} from './sample.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=q=>document.querySelector(q)
const renderer=new T.WebGLRenderer({canvas:$('canvas'),alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0.01,90)
const controls=new OrbitControls(camera,$('canvas'))
controls.enablePan=false
controls.minZoom=0.4
controls.maxZoom=5
const sun=new T.DirectionalLight('#ffe1be',3.35)
sun.position.set(-4,7,4)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-2.8,right:2.8,top:2.8,bottom:-2.8,near:0.1,far:20})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.radius=6
sun.shadow.normalBias=0.0018
sun.shadow.bias=-0.00011
const edge=new T.DirectionalLight('#ffd794',3.2)
edge.position.set(2,3,-4)
const fill=new T.DirectionalLight('#e9edff',1.24)
fill.position.set(4,2,4)
const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({color:'#62351e',opacity:0.26}))
floor.rotation.x=-Math.PI/2
floor.receiveShadow=true
scene.add(floor,sun,edge,fill,new T.HemisphereLight('#fff7e4','#e8c4ad',1.58))
const loader=new GLTFLoader()
let model,version=0,current,data
const views={iso:[0.6,0.38,1],front:[0,0,1],side:[1,0,0],back:[0,0,-1],top:[0,1,0.0001]}
function render(){renderer.render(scene,camera)}
function view(name){
  camera.zoom=1
  camera.position.set(...views[name]).normalize().multiplyScalar(10)
  camera.updateProjectionMatrix()
  controls.update()
  render()
}
for(const id of Object.keys(views)) $('#'+id).onclick=()=>view(id)
$('canvas').ondblclick=()=>view('iso')
controls.addEventListener('change',render)
function resize(){
  const {clientWidth:w,clientHeight:h}=$('main'),r=w/h
  camera.right=1.48*Math.max(1,r)
  camera.left=-camera.right
  camera.top=1.48*Math.max(1,1/r)
  camera.bottom=-camera.top
  camera.updateProjectionMatrix()
  renderer.setSize(w,h)
  render()
}
function dispose(m){
  scene.remove(m)
  m.traverse(o=>{if(o.isMesh){
    o.geometry.dispose()
    o.material.map?.image?.close?.()
    o.material.map?.dispose()
    o.material.dispose()
  }})
}
async function unpack(id){
  const i=records.findIndex(a=>a.id===id),a=records[i]
  const compressed=Uint8Array.from(atob(blobs[i]),c=>c.charCodeAt(0))
  const bytes=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const glb=await loader.parseAsync(bytes,'')
  const m=glb.scene

  let count=0
  m.traverse(o=>{if(o.isMesh){
    o.castShadow=o.receiveShadow=true
    count+=o.geometry.index.count/3
    if(!o.material.map||!o.material.vertexColors)throw Error('Missing stock '+id)
  }})
  if(count!==a.triangles||a.pivots.some(k=>!m.getObjectByName(k)))throw Error('Invalid GLB '+id)
  const box=new T.Box3().setFromObject(m,true),size=box.getSize(new T.Vector3())
  if(size.toArray().some((v,j)=>!Number.isFinite(v)||Math.abs(v-a.size[j])>0.002))throw Error('Bounds '+id)
  return {m,a,bytes}
}
async function load(id){
  const request=++version
  const demo=id==='village'
  let result
  if(demo){
    const m=new T.Group()
    const unique=new Set(layout.map(args=>args[0]))
    const assets=new Map(await Promise.all([...unique].map(async key=>[key,(await unpack(key)).m])))
    for(const [key,x,z,yaw=0,y=0] of layout){
      const obj=assets.get(key).clone()
      obj.position.set(x,y,z)
      obj.rotation.y=yaw
      m.add(obj)
    }
    result={m,a:{id,title:'河畔村庄'}}
  }else result=await unpack(id)
  const {m,a,bytes}=result
  if(request!==version){dispose(m);return}
  if(model)dispose(model)
  current=a
  data=bytes
  model=m
  const box=new T.Box3().setFromObject(m,true),size=box.getSize(new T.Vector3())
  const s=(demo?2.24:2)/Math.max(...size.toArray())
  m.scale.setScalar(s)
  m.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-s)
  floor.position.y=-size.y*s/2-0.002
  scene.add(m)
  $('h2').textContent=a.title
  $('#save').hidden=demo
  $('#info').textContent=demo?'5 × 5 地块   ·   '+layout.length+' 个实例':id+'   ·   '+a.triangles.toLocaleString()+' 三角面   ·   '+a.kib+' KiB'
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.id===id))
  views.iso=demo?[0.38,0.88,1]:[0.6,0.38,1]
  view('iso')
  document.body.dataset.ready=id
}
function menu(){
  const q=$('input').value.toLowerCase()
  $('nav').replaceChildren()
  let category
  for(const [i,a] of records.entries()){
    if(!(a.id+a.title+a.category).includes(q))continue
    if(category!==a.category){
      const h=document.createElement('h3')
      h.textContent=category=a.category
      $('nav').append(h)
    }
    const b=document.createElement('button')
    b.innerHTML=a.title+'<span>'+String(i+1).padStart(2,'0')+'</span>'
    b.dataset.id=a.id
    b.classList.toggle('on',current?.id===a.id)
    b.onclick=()=>load(a.id)
    $('nav').append(b)
  }
}
$('#demo').onclick=()=>load('village')
$('input').oninput=menu
$('#save').onclick=()=>{
  if(!data)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}))
  a.download=current.id+'.glb'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
window.preview={load,view,records}
menu()
resize()
new ResizeObserver(resize).observe($('main'))
load(records[0].id)
