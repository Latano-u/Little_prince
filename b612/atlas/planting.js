import {rng} from '../vendor/paperkit-3d.js'
import {ground,bank,pathDistance,prince,rose,bridge,peaks,homes} from './layout.js'

// One shared set of model placements is used by every lens and the offline packer.
export function planting(){
  const {sin,cos,PI,hypot,atan2}=Math
  const rand=rng(805),list=[],keep=[]
  const pick=items=>items[Math.floor(rand()*items.length)]
  function place(id,x,z,scale,angle=0,y=ground(x,z)-0.016){
    list.push({id,x,y,z,scale,angle})
  }
  place('prince',...prince,0.56,2.87,ground(...prince)+0.029)
  place('rose',...rose,0.78,-0.13,ground(...rose)+0.248)
  place('bridge',...bridge,0.88,0,-0.258)
  peaks.forEach(([x,z,s],i)=>{
    place(i===2?'volcano':'volcano-smoke',x,z,s,i===0?-0.2:0.41,ground(x,z)-0.105)
    keep.push([x,z,1.91*s])
  })
  homes.forEach(([x,z],i)=>{
    place(i?'lodge':'cottage',x,z,i?0.49:0.589,i?-0.31:-0.43)
    keep.push([x,z,1.68])
  })
  place('lamp',2.94,-0.39,0.83,-0.13)
  place('barrel',6.94,-1.14,0.48)
  place('logs',7.59,-2.43,0.71,-0.32)
  place('garden',9.19,-4.96,0.71,0.28)
  place('sign',-0.82,-4.67,0.49,-0.2)
  place('sapling',-4.96,1.93,0.54,0.13)
  place('sprout',-4.17,2.33,0.64,0.45)
  place('sprout',-4.54,1.26,0.69,0.95)
  keep.push([...rose,1.44],[...bridge,1.96],[9.19,-4.96,1.46],[-3,10.61,1.52])

  const corral=[[4.2,1.12],[6.14,0.41],[8.02,0.38],[9.42,1.41],[9.69,2.99],[8.68,4.16],[6.79,4.26],[5.12,3.85],[4.31,2.42]]
  corral.forEach(([x,z],i)=>{
    const [a,b]=corral[(i+1)%corral.length]
    const d=hypot(a-x,b-z)
    const s=i===corral.length-1?d/1.78:d/3
    place(i===corral.length-1?'gate':'fence',(x+a)/2,(z+b)/2,[s,i===corral.length-1?0.38:0.54,0.61],atan2(z-b,a-x))
  })
  place('lamb',5.06,1.34,0.82,-0.93)
  place('lamb',7.17,1.4,0.74,0.42)
  place('lamb',8.12,2.97,0.65,-1.6)
  keep.push([6.99,2.23,2.4])
  const trees=[
    ['tree-gold',-6.14,6.89,0.79],['tree-gold',-6.93,10.07,0.96],['fir',-8.65,6.79,0.63],['tree-amber',-11.57,2,0.72],
    ['tree-green',-10.8,-3.67,0.59],['fir',-10,-5.73,0.81],['tree-amber',-7.99,-8.36,0.77],
    ['fir',-2.22,-10.42,0.93],['fir',-1.04,-8.51,0.69],['tree-gold',-0.18,-10.51,0.89],
    ['tree-green',2.21,-10.76,0.53],['fir',5.33,-9.81,0.82],['tree-amber',6.87,-9.36,0.7],
    ['fir',9.31,-6.94,0.75],['fir',10.82,-4.5,0.53],['tree-gold',8.55,-2.31,0.79],
    ['tree-amber',10.78,2.79,0.77],['fir',10.15,5.52,0.61],['tree-gold',5.73,9.74,0.67],
    ['fir',3.96,10.35,0.46],['fir',-6.66,1.59,0.71],['fir-small',-7.51,0.92,0.59],
    ['fir',-10.54,-0.44,0.63],['tree-green',1.54,-7.68,0.43],['fir',-0.96,-9.26,0.56]
  ]
  for(const [id,x,z,s] of trees){
    place(id,x,z,s,rand()*6.28,ground(x,z)-0.081)
    keep.push([x,z,s*0.84])
  }
  for(const [id,x,z,s] of [
    ['poppy',-4.3,6.53,0.68],['daisy',-4.05,7.12,0.72],['starflower',-4.28,3.93,0.65],
    ['poppy',-5.15,5.01,0.72],['outcrop',-6.26,4.95,0.8],['grass',-4.23,7.96,0.96],
    ['bush-amber',-4.71,8.41,0.96],['bush-amber',0.22,8.39,0.99],['bush-green',-0.6,7.94,0.49],
    ['daisy',-1.32,7.11,0.7],['poppy',-1.36,7.82,0.58],['grass',-0.61,5.34,0.74],
    ['rock-3',-0.1,7.45,0.68],['poppy',-5.81,-0.47,0.81],['bush-green',-5.01,0.96,0.59],
    ['bush-green',-5.36,5.78,0.69],['reed',0.45,5.06,0.43],['grass',-2.01,6.52,0.42]
  ]){
    place(id,x,z,s,rand()*PI)
    keep.push([x,z,0.49*s])
  }
  const free=(x,z,r)=>bank(x,z)>r&&pathDistance(x,z)>r+0.04&&
    !keep.some(([a,b,k])=>hypot(x-a,z-b)<r+k)
  for(let i=0;i<490;i++){
    const a=rand()*2*PI,r=Math.sqrt(rand())*12.56,x=r*sin(a),z=r*cos(a)
    if(!free(x,z,0.28)||z>3&&z<8&&x>-3.8&&x<2.5)continue
    const type=pick(['rock-2','outcrop','bush-green','bush-green','bush-amber','rock-3','poppy','daisy','sun-drop','grass','poppy','daisy'])
    const s=0.34+0.42*rand()
    place(type,x,z,s,a,ground(x,z)-0.045)
    keep.push([x,z,0.45*s])
    for(let j=0;j<3;j++){
      const xx=x+0.46*sin(a+j*1.47),zz=z+0.46*cos(a+j*1.47)
      if(pathDistance(xx,zz)>0.1&&bank(xx,zz)>0.06)
        place(pick(['rock-1','grass','grass','starflower']),xx,zz,0.22+rand()*0.36,a+j)
    }
  }
  for(let i=0;i<270;i++){
    const x=rand()*17-8,z=rand()*13-3,d=bank(x,z)
    if(d>0.08&&d<0.56&&pathDistance(x,z)>0.25&&hypot(x-bridge[0],z-bridge[1])>1.9)
      place(pick(['reed','grass','rock-2']),x,z,0.25+rand()*0.46,x)
  }
  return list
}
