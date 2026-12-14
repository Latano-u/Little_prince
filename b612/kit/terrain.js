import {T,group,turn,joint,tau,sides,PI,sin,cos,woods,stone,leaf,red,oak,rim,gold,light,pick,rand,cut,block,beam,cyl,rod,oval,gem,arc,paving,bend,disc,scallop,blade,tuft,stonelet,verge,ellipse} from './craft.js'
import {add} from './pack.js'
import {flowers,rock} from './nature.js'

// Coordinates are specified as [X,Z] footprints, surface height measured from the grass.
function layer(p,points,y,h,c){
  const part=cut(p,points.map(([x,z])=>[x,-z]),h,c,0,y-h/2,0,0)
  part.rotation.x=-PI/2
  return part
}
const square=[[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]]
const turf='#b4ba61',water='#61abb2',sand='#f2c184'
function base(p){
  layer(p,square,-0.324,0.126,'#ac6c43')
  layer(p,square,-0.193,0.131,'#d19662')
}
function land(p,points){
  layer(p,points,-0.058,0.135,'#e6af75')
  layer(p,points,0,0.058,turf)
}
function wave(p,x,z,a){
  const g=turn(p,a,x,-0.144,z)
  layer(g,[[-0.26,0],[-0.061,-0.052],[0.064,0],[0.26,-0.03],[0.061,0.024],[-0.079,-0.025]],0,0.008,'#a7dad1')
}
function line(r,bend){
  return Array.from({length:17},(_,i)=>{
    const t=i/16,a=t*PI/2
    const v=r+0.049*sin(t*PI*4)+0.022*sin(t*PI*10)
    return bend?[1.5-v*cos(a),1.5-v*sin(a)]:[1.5-v,1.5-t*3]
  })
}
function channel(p,bend,trail){
  base(p)
  const w=trail?0.489:0.762,inner=line(1.5-w,bend),outer=line(1.5+w,bend)
  if(trail){
    land(p,square)
    layer(p,[...inner,...outer.reverse()],0.013,0.013,sand)
  }else{
    layer(p,square,-0.154,0.039,water)
    land(p,[...inner,...(bend?[[1.5,1.5]]:[[1.5,-1.5],[1.5,1.5]])])
    land(p,[...outer,...(bend?[[1.5,-1.5],[-1.5,-1.5],[-1.5,1.5]]:[[-1.5,-1.5],[-1.5,1.5]])])
    for(let i=0;i<6;i++){
      const a=(i+0.5)*PI/12,r=1.5+0.286*cos(i*3.14)
      if(bend)wave(p,1.5-r*cos(a),1.5-r*sin(a),-a)
      else wave(p,1.5-r,i*0.479-1.17,0)
    }
  }
}
function pond(p){
  const coast=ellipse(1.45,1.26,32).map(([x,z],i)=>[x*(1+0.064*cos(i)),z*(1+0.071*sin(i))])
  layer(p,coast,0.046,0.046,woods[2])
  layer(p,coast,0.08,0.034,turf)
  layer(p,coast.map(([x,z])=>[0.864*x,0.869*z]),0.099,0.019,water)
  for(let i=0;i<7;i++){
    const g=turn(p,i*2.4,0.797*sin(i*2.4),0.114,0.721*cos(i*2.4))
    arc(g,0,0,0,0.011,0.194,0.356,tau,0.015,leaf[i%4],15).rotation.x=PI/2
    if(i%2===0)scallop(g,0,0.042,0,0.101,gold).rotation.x=-PI/2
  }
  for(const k of sides)tuft(p,k*1.238,0.154,0.91,0.076)
}
function grade(p,rise){
  base(p)
  land(p,square)
  p.traverse(m=>{
    if(m.isMesh)bend(m,(x,y,z)=>[x,y,z+(m.position.y< -0.32 && z<0?0:rise*(y+1.5)/3)])
  })
}
export function terrain(){
  const tile=(id,title,fn,extra={})=>add('地形',id,title,fn,{tile:true,grid:3,...extra})
  tile('field','草原地块',p=>{base(p);land(p,square)})
  tile('meadow','花草地块',p=>{
    base(p);land(p,square)
    for(let i=0;i<7;i++){
      const x=rand()*2.21-1.1,z=rand()*2.21-1.1
      if(i%2)flowers(p,x,z,0.612,'#fff3ce',3)
      else tuft(p,x,z,0.72)
    }
  })
  tile('path','小径 · 直段',p=>channel(p,false,true))
  tile('path-elbow','小径 · 转弯',p=>channel(p,true,true))
  tile('stream','河道 · 直段',p=>channel(p,false,false))
  tile('stream-elbow','河道 · 转弯',p=>channel(p,true,false))
  tile('bank','河岸',p=>{
    base(p);layer(p,square,-0.154,0.039,water)
    land(p,[...line(1.5,false),[-1.5,-1.5],[-1.5,1.5]])
    for(let i=0;i<4;i++)wave(p,0.7,-1+i*0.693,0)
    tuft(p,-0.357,0.66);rock(p,-0.362,-0.432,0.51)
  })
  tile('water','水面',p=>{
    base(p);layer(p,square,-0.154,0.039,water)
    for(let i=0;i<12;i++)wave(p,(i%3-1)*0.894,Math.floor(i/3)*0.7-1.142+rand()*0.174,0)
  })
  tile('slope','缓坡',p=>grade(p,0.3),{rise:0.3})
  tile('ramp','斜坡',p=>grade(p,0.6),{rise:0.6})
  tile('bluff','悬崖',p=>{
    const edge=[[-1.5,-1.5],[1.5,-1.5],[1.5,0.844],[0.886,1.356],[0.13,1.187],[-0.425,1.499],[-1.164,1.241],[-1.5,0.84]]
    for(let i=0;i<4;i++)layer(p,edge,-0.192-0.237*i,0.237,pick(stone))
    land(p,edge)
    tuft(p,-0.47,0.905,0.714)
  })
  add('地形','pond','睡莲池',pond)
}
