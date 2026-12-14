import { T, seed } from './craft.js'
import { crc32, deflateSync } from 'node:zlib'
import { rng } from '../vendor/paperkit-3d.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Repeating unbleached fibre print embedded in every GLB, no external texture URI.
function fibre(){
  const n=128,r=rng(612),pixels=new Float32Array(n*n)
  const index=(x,y)=>((y+n)%n)*n+(x+n)%n
  for(let i=0;i<pixels.length;i++)pixels[i]=227+36*(r()-0.5)
  for(let i=0;i<3200;i++){
    const x=r()*n,y=r()*n,a=r()*Math.PI*2,t=(r()-0.48)*40
    for(let k=0;k<5;k++)pixels[index(Math.floor(x+k*Math.cos(a)),Math.floor(y+k*Math.sin(a)))]+=t
  }
  const bytes=Buffer.alloc(n*(n+1))
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)bytes[y*(n+1)+1+x]=Math.min(255,Math.max(135,pixels[index(x,y)]))
  const u=i=>{const b=Buffer.alloc(4);b.writeUInt32BE(i);return b}
  function chunk(type,data){
    const d=Buffer.concat([Buffer.from(type),data])
    return Buffer.concat([u(data.length),d,u(crc32(d))])
  }
  const head=Buffer.concat([u(n),u(n),Buffer.from([8,0,0,0,0])])
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))])
}
const print=fibre()
const colors=new Map()
function ink(code){
  if(!colors.has(code)) colors.set(code,new T.Color(code.replace('!','')).toArray().map(c=>Math.round(c*65535)))
  return colors.get(code)
}

// Flatten static meshes inside each named pivot. Preserve joint transforms and material boundaries.
function compile(root){
  const files=[], nodes=[],meshes=[],views=[],accessors=[]
  let offset=0,total=0
  function append(b,target){
    const index=views.push({buffer:0,byteOffset:offset,byteLength:b.length,target})-1
    const pad=Buffer.alloc((4-b.length%4)%4)
    files.push(b,pad)
    offset+=b.length+pad.length
    return index
  }
  const image=append(print)
  function attr(data,n,Type=Float32Array,normalized=false,min,max){
    const type=Type===Float32Array?5126:Type===Uint16Array?5123:5125
    return accessors.push({bufferView:append(Buffer.from(new Type(data).buffer),n===1?34963:34962),componentType:type,count:data.length/n,type:['','SCALAR','VEC2','VEC3','VEC4'][n],normalized,min,max})-1
  }
  const pivotNames=[]
  function visit(g,parent){
    const local=parent?parent.matrixWorld.clone().invert().multiply(g.matrixWorld):g.matrixWorld
    const node={name:g.name,children:[],matrix:local.toArray()}
    const id=nodes.push(node)-1
    if(parent)pivotNames.push(g.name)
    const inv=g.matrixWorld.clone().invert(),batches=new Map()
    function collect(obj){
      if(obj!==g && obj.name){node.children.push(visit(obj,g));return}
      if(obj.isMesh){
        const code=obj.userData.ink,mat=+code.startsWith('!')
        if(!batches.has(mat))batches.set(mat,{cache:new Map(),pos:[],normal:[],uv:[],color:[],idx:[],bbox:new T.Box3()})
        const {cache,pos,normal,uv,color,idx,bbox}=batches.get(mat)
        const matrix=inv.clone().multiply(obj.matrixWorld),geo=obj.geometry,src=geo.attributes.position
        const count=geo.index?.count??src.count,verts=[new T.Vector3(),new T.Vector3(),new T.Vector3()],n=new T.Vector3()
        const rgb=ink(code)
        for(let i=0;i<count;i+=3){
          verts.forEach((v,k)=>v.fromBufferAttribute(src,geo.index?geo.index.getX(i+k):i+k).applyMatrix4(matrix))
          T.Triangle.getNormal(...verts,n)
          if(n.lengthSq()<0.5)continue
          const axis=Math.abs(n.y)>Math.max(Math.abs(n.x),Math.abs(n.z))?1:Math.abs(n.x)>Math.abs(n.z)?0:2
          for(const v of verts){
            const key=[...v,...n].map(t=>Math.round(t*1e6)).join(',')+code
            if(!cache.has(key)){
              cache.set(key,pos.length/3)
              bbox.expandByPoint(v)
              pos.push(...v);normal.push(...n)
              uv.push((axis===0?v.z:v.x)/0.91,(axis===1?v.z:v.y)/0.91)
              color.push(...rgb,65535)
            }
            idx.push(cache.get(key))
          }
        }
      }
      obj.children.forEach(collect)
    }
    collect(g)
    if(!node.children.length)delete node.children
    const primitives=[]
    for(const [material,{pos,normal,uv,color,idx,bbox}] of batches){
      assert(pos.every(Number.isFinite)&&idx.length>0)
      total+=idx.length/3
      const attributes={POSITION:attr(pos,3,Float32Array,false,bbox.min.toArray().map(Math.fround),bbox.max.toArray().map(Math.fround)),
        NORMAL:attr(normal,3),TEXCOORD_0:attr(uv,2),COLOR_0:attr(color,4,Uint16Array,true)}
      primitives.push({attributes,indices:attr(idx,1,pos.length/3>65535?Uint32Array:Uint16Array),material})
    }
    if(primitives.length)node.mesh=meshes.push({name:g.name,primitives})-1
    return id
  }
  visit(root)
  assert.equal(new Set(pivotNames).size,pivotNames.length,root.name)
  const paper={name:'Cotton paper',doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:1}}
  const materials=[paper]
  if(meshes.some(m=>m.primitives.some(p=>p.material)))materials.push({...paper,name:'Honey light',emissiveFactor:[0.95,0.39,0.056]})
  const json={asset:{version:'2.0',generator:'B612 / Paper Village'},scene:0,scenes:[{nodes:[0]}],nodes,meshes,materials,
    images:[{bufferView:image,mimeType:'image/png'}],textures:[{source:0}],buffers:[{byteLength:offset}],bufferViews:views,accessors}
  const j=Buffer.from(JSON.stringify(json)),jsonSize=(j.length+3)&~3
  const header=new Uint32Array([0x46546c67,2,28+jsonSize+offset,jsonSize,0x4e4f534a])
  const bytes=Buffer.concat([Buffer.from(header.buffer),j,Buffer.alloc(jsonSize-j.length,32),Buffer.from(new Uint32Array([offset,0x004e4942]).buffer),...files])
  return {bytes,total,pivotNames}
}

export const catalog=[]
mkdirSync('models',{recursive:true})
export function add(category,id,title,build,options={}){
  assert(!catalog.some(a=>a.id===id))
  seed([...id].reduce((s,c)=>Math.imul(31,s)+c.charCodeAt(0),612))
  const root=new T.Group()
  root.name=id
  build(root)
  const bounds=new T.Box3().setFromObject(root,true)
  // Terrain uses the top seam as datum. Props rest on their lowest vertex.
  if(!options.tile){
    const content=new T.Group()
    content.add(...root.children.slice())
    content.position.y=-bounds.min.y
    root.add(content)
  }
  bounds.setFromObject(root,true)
  const {bytes,total,pivotNames}=compile(root)
  writeFileSync('models/'+id+'.glb',bytes)
  catalog.push({id,title,category,triangles:total,kib:Math.ceil(bytes.length/1024),
    size:bounds.getSize(new T.Vector3()).toArray().map(v=>+v.toFixed(4)),pivots:pivotNames,...options})
}
