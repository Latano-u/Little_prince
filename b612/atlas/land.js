import * as T from 'three'
import {group,mesh,strip,tau,folded,card,ellipse} from '../src/geometry.js'
import {planet} from '../src/planet.js'
import {rng} from '../vendor/paperkit-3d.js'
import {bank,ground,waterY,R,cx,cz,rose,trails,footbridge} from './layout.js'
import {planting} from './planting.js'
const {cos,sin,hypot}=Math

// Clip each triangle at the same sampled shoreline for grass, cut edges and water.
// Keeping the cut vertices coincident prevents gaps around tight bends and forks.
function relief(scene,paper,random){
  const base=group(scene,cx,-1.06,cz)
  base.scale.set(2.98,2.83,2.98).multiplyScalar(R/13.3)
  planet(base,paper)
  const batches=new Map()
  function tri(ink,a,b,c){
    if(!batches.has(ink))batches.set(ink,{xyz:[],uv:[],rgb:[]})
    const {xyz,uv,rgb}=batches.get(ink)
    for(const [x,y,z] of [a,b,c]){
      xyz.push(x,y,z)
      uv.push(x+y*0.42,z+y*0.65)
      const hue=0.085*sin(1.9*x+sin(3*z))+0.07*cos(1.31*z-0.75*x)+0.06*sin(5*x+7*z)
      rgb.push(0.91+hue*1.32,0.93+hue*0.8,0.88+hue*0.65)
    }
  }
  function wall(a,b,outer=false){
    let l=a,r=b
    const strata=outer?[[0.034,'#ffdf96'],[0.12,'#916337'],[0.33,'#e4bc81'],[0.49,'#ad734d'],[0.78,'#dbad76'],[2.85,'#925937']]:
      [[0.028,'#ffdc92'],[0.082,'#865733'],[0.205,'#e9ba86'],[0.24,'#a26946'],[0.56,'#ca8c62']]
    for(const [depth,ink] of strata){
      const drop=([x,y,z])=>{
        const shift=outer?0.012*sin(19*depth):0
        return [x+(x-cx)*shift,outer&&depth>2?-depth:y-depth,z+(z-cz)*shift]
      }
      const p=drop(a),q=drop(b)
      tri(ink,l,r,q);tri(ink,l,q,p)
      l=p;r=q
    }
  }
  function tile(...points){
    const sides=[[],[]],cut=[]
    points.forEach((a,i)=>{
      const b=points[(i+1)%3]
      sides[+(a[3]<0)].push(a)
      if((a[3]<0)===(b[3]<0))return
      const t=a[3]/(a[3]-b[3])
      const v=a.map((k,j)=>k+(b[j]-k)*t)
      cut.push(v)
      sides.forEach(s=>s.push(v))
    })
    if(cut.length)wall(...cut)
    sides.forEach((list,i)=>{
      const ps=i?list.map(([x,,z])=>[x,waterY,z]):list
      for(let j=2;j<ps.length;j++)tri(i?'#419caa':'#a7ac58',ps[0],ps[j-1],ps[j])
    })
  }
  const n=384, count=104
  const rim=Array.from({length:n},(_,i)=>0.32*cos(17*tau*i/n)+0.22*sin(29*tau*i/n)+random()*0.09)
  let last
  for(let j=0;j<=count;j++){
    const row=rim.map((delta,i)=>{
      const r=R*j/count+delta*(j/count)**9
      const a=(i+0.27*(j%2))*tau/n,x=cx+r*sin(a),z=cz+r*cos(a)
      return [x,ground(x,z),z,bank(x,z)]
    })
    if(j)row.forEach((p,i)=>{
      const k=(i+1)%n
      tile(last[i],p,row[k])
      if(j>1)tile(last[i],row[k],last[k])
      if(j===count)wall(p,row[k],true)
    })
    last=row
  }
  for(const [ink,{xyz,uv,rgb}] of batches){
    const geo=new T.BufferGeometry()
    for(const [key,data,size] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
    geo.computeVertexNormals()
    const stock=paper(ink)
    stock.vertexColors=true
    const top=mesh(scene,geo,stock)
    top.userData.printShadow=ink==='#419caa'||ink==='#a7ac58'
    if(top.userData.printShadow)top.userData.surface=ink==='#419caa'?'water':'grass'
  }
}

function paths(scene,paper,random){
  for(const [i,ps] of trails.entries()){
    const sections=ps.map(([x,z,w],j)=>{
      const [a,b]=ps[Math.max(j-1,0)],[u,v]=ps[Math.min(j+1,ps.length-1)]
      const length=hypot(u-a,v-b)
      return [-1,-0.52,0,0.52,1].map(k=>{
        const off=k*(w+random()*0.084-0.02),skew=(random()-0.5)*0.134
        const xx=x+((v-b)*off+(u-a)*skew)/length,zz=z+((b-v)*skew-(u-a)*off)/length
        return [xx,ground(xx,zz)+0.037+i*0.003,zz,xx,zz]
      })
    })
    const down=row=>row.map(([x,y,z])=>[x,y-0.046,z,x,z])
    for(let j=0;j<sections.length-1;j+=2){
      const rows=sections.slice(j,j+3)
      const ink=['#f2c68a','#edb97a','#fac98f','#eebd83'][Math.floor(random()*4)]
      rows.forEach((row,k)=>{if(k===rows.length-1)rows[k]=row.map(([x,y,...rest])=>[x,y-0.006,...rest])})
      const paving=strip(scene,rows,paper(ink),false)
      paving.userData.printShadow=true
      paving.userData.surface='trail'
      const edge=paper('#d49862')
      strip(scene,[rows[0],down(rows[0])],edge,false)
      for(const k of [0,4]){
        const side=rows.map(row=>row[k])
        strip(scene,[side,down(side)],edge,false)
      }
    }
  }
}

function crossing(scene,paper){
  const g=group(scene,footbridge[0],-0.135,footbridge[1])
  const timber=(x,y,z,w,h,d,ink)=>mesh(g,new T.BoxGeometry(w,h,d),paper(ink),x,y,z)
  for(let i=-5;i<=5;i++){
    const slat=timber(0,0.127-0.0047*i*i,0.221*i,1.48+0.045*sin(i*18),0.092,0.216,i%2?'#c28244':'#e2a962')
    slat.rotation.x=i*0.043
    slat.userData.surface='wood'
  }
  for(const s of [-1,1]){
    timber(s*0.56,-0.037,0,0.11,0.19,2.38,'#734527')
    for(let i=-1;i<=1;i++){
      timber(s*0.68,-0.026,i*1.05,0.112,0.52,0.112,'#855132')
      timber(s*0.68,0.247,i*1.05,0.145,0.056,0.142,'#f4bc6f')
    }
    timber(s*0.68,0.176,0,0.081,0.089,2.15,'#e8ae64')
  }
}
function waterDetails(scene,paper,random){
  for(let i=0;i<1470;i++){
    const x=random()*18-8.7,z=13*random()-3
    if(bank(x,z)>-0.35)continue
    const leaf=i%6===0
    const line=[[-0.25,0],[-0.12,0.033],[0.012,0],[0.156,0.021],[0.25,0],[0.171,0.04],[0,0.019],[-0.128,0.05]]
    const shape=leaf?[[0,0],...ellipse(0.19,0.162,16).slice(1)]:line
    const m=card(scene,shape,paper(leaf?'#a7b958':'#a6ddd1'),0.012,x,waterY+0.014+random()*0.009,z)
    m.rotation.set(-Math.PI/2,0,leaf?i:sin(i)*0.61)
    m.scale.setScalar(0.43+0.8*random())
    if(leaf&&i%12===0)folded(scene,7,0.039,0.071,0.062,paper('#ffd976'),x,waterY+0.039,z)
  }
}
// A single ground print darkens contact at prop bases even at overview distance.
// Its UVs use world coordinates, so the same shade continues across separate paving pieces.
function contact(scene){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1536
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,1536,1536)
  const span=2*(R+2)
  ctx.translate(768,768);ctx.scale(1536/span,1536/span);ctx.translate(-cx,-cz)
  function shade(x,z,rx,rz,alpha,angle=0){
    ctx.save()
    ctx.translate(x,z);ctx.rotate(angle);ctx.scale(rx,rz)
    const grad=ctx.createRadialGradient(0,0,0,0,0,1)
    grad.addColorStop(0,'#351709')
    grad.addColorStop(0.42,'#4b250dac')
    grad.addColorStop(1,'#7a4a2300')
    ctx.globalAlpha=alpha;ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  for(const {id,x,z,scale:s} of planting()){
    if(id==='prince')continue
    if(id==='rose')shade(x,z,1.38,1.33,0.86)
    else if(id==='bridge')shade(x,z,2.22,1.47,0.8)
    else if(id.startsWith('volcano'))shade(x,z,2.63*s,2.63*s,0.95)
    else if(id==='cottage'||id==='lodge')shade(x,z,3*s,3*s,0.96)
    else if(id==='fence'||id==='gate')shade(x,z,1.09,0.23,0.44)
    else {
      const r=s*(id.startsWith('tree')||id==='fir'?1.3:id.startsWith('bush')?1.08:0.64)
      shade(x-0.12*r,z+0.17*r,r,0.87*r,0.73)
    }
  }
  const print=new T.CanvasTexture(canvas)
  print.flipY=false
  print.channel=1
  const modified=new Set()
  scene.traverse(o=>{
    if(!o.userData.printShadow)return
    const p=o.geometry.attributes.position,uv=new Float32Array(p.count*2)
    for(let j=0;j<p.count;j++){
      uv[2*j]=(p.getX(j)-cx)/span+0.5
      uv[2*j+1]=(p.getZ(j)-cz)/span+0.5
    }
    o.geometry.setAttribute('uv1',new T.BufferAttribute(uv,2))
    const m=o.material
    if(modified.has(m))return
    modified.add(m)
    const setup=m.onBeforeCompile
    m.aoMap=print
    m.customProgramCacheKey=()=> 'atlas-contact'
    m.onBeforeCompile=shader=>{
      setup(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
        'reflectedLight.directDiffuse *= texture2D(aoMap,vAoMapUv).rgb;\n#include <aomap_fragment>')
    }
  })
}
export function land(scene,paper){
  const random=rng(1623)
  relief(scene,paper,random)
  paths(scene,paper,random)
  crossing(scene,paper)
  waterDetails(scene,paper,random)
  contact(scene)
  const g=group(scene,rose[0],ground(...rose),rose[1])
  g.scale.y=0.72
  folded(g,10,0.79,0.94,0.34,paper('#996043'),0,-0.04)
  folded(g,10,0.766,0.805,0.062,paper('#dbb36c'),0,0.286)
  for(let i=0;i<10;i++){
    const a=group(g);a.rotation.y=tau*i/10
    const panel=card(a,[[-0.327,-0.07],[0.32,-0.066],[0.247,0.308],[0.11,0.361],[-0.223,0.33]],paper(['#c28b64','#ebbd84','#dfaa79'][i%3]),0.078,0,0,0.923)
    panel.rotation.x=-0.47
  }
  for(let i=0;i<16;i++){
    const r=0.93+random()*0.48,x=rose[0]+r*cos(i*2.4),z=rose[1]+r*sin(i*2.4)
    if(x< -2.56)continue
    const petal=card(scene,[[0,0],[0.082,0.052],[0.148,0.04],[0.163,-0.038],[0.097,-0.084]],paper(i%2?'#db4048':'#fb7571'),0.011,x,ground(x,z)+0.027,z)
    petal.rotation.set(-1.45,0,i)
  }
}
