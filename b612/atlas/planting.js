import {rng} from '../vendor/paperkit-3d.js'
import {ground,bank,pathDistance,prince,buds,ridge,rose,bridge,peaks,homes} from './layout.js'

// One shared set of model placements is used by every lens and the offline packer.
export function planting(){
  const {sin,cos,PI,hypot,atan2}=Math
  const rand=rng(805),list=[],keep=[]
  const pick=items=>items[Math.floor(rand()*items.length)]
  function place(id,x,z,scale,angle=0,y=ground(x,z)-0.016){
    list.push({id,x,y,z,scale,angle})
  }
  buds.forEach(([x,z],bud)=>{
    place('sapling',x,z,.70,bud*1.7)
    list.at(-1).bud=bud
    keep.push([x,z,.92])
  })
  place('prince',...prince,0.56,2.87,ground(...prince)+0.029)
  place('rose',...rose,0.78,-0.13,ground(...rose)+0.248)
  place('bridge',...bridge,0.88,0,-0.258)
  peaks.forEach(([x,z,s],i)=>{
    place(i===0?'volcano':'volcano-smoke',x,z,s,i===0?-0.2:0.41,ground(x,z)-0.105)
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
  keep.push([...rose,2.55],[...bridge,1.96],[-3,9.68,1.85],[-3,12.04,1.4])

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
    ['tree-gold',-5.68,11.06,.82],['tree-green',1.45,11.18,.63],['fir',-6.79,10.46,.49],
    ['fir',-5.94,4.96,.64],['tree-gold',-9.68,5.24,.68],['fir',-10.93,4.12,.69],
    ['tree-amber',-11.27,.42,.72],['tree-green',-10.8,-3.67,.59],['fir',-10,-5.73,.81],
    ['tree-amber',-7.83,-8.06,.77],['fir',-2.22,-10.42,.93],['tree-gold',-.18,-10.51,.89],
    ['fir',5.33,-9.81,.82],['tree-amber',6.87,-9.36,.7],['fir',9.31,-6.94,.75],
    ['tree-gold',8.55,-2.31,.79],['tree-amber',10.78,2.79,.77],['fir',10.15,5.52,.61],
    ['tree-gold',5.73,9.74,.67],['fir',3.96,10.35,.46],['tree-gold',1.31,-1.36,.49],
    ['fir',-5.64,-.26,.61],['fir-small',-6.11,1.79,.67],['tree-green',1.46,-7.68,.61]
  ]
  for(const [id,x,z,s] of trees){
    place(id,x,z,s,rand()*6.28,ground(x,z)-0.081)
    keep.push([x,z,s*0.84])
  }
  for(const [id,x,z,s] of [
    ['sun-drop',-3.64,12.13,.54],['starflower',-2.27,11.85,.5],['grass',-3.76,11.92,.47],
    ['bush-green',-5.41,11.81,.57],['bush-amber',-.43,11.66,.61],['daisy',-4.48,7.38,.64],
    ['starflower',-6.92,6.48,.52],['daisy',-7.46,4.92,.68],['daisy',-3.46,4.37,.6],
    ['daisy',-.42,5.04,.63],['grass',-2.46,3.54,.56],['daisy',-.67,6.03,.54]
  ])place(id,x,z,s,rand()*PI)
  const free=(x,z,r)=>ridge(x,z)>r+.28&&bank(x,z)>r&&pathDistance(x,z)>r+0.04&&
    !keep.some(([a,b,k])=>hypot(x-a,z-b)<r+k)
  for(let i=0;i<490;i++){
    const a=rand()*2*PI,r=Math.sqrt(rand())*12.56,x=r*sin(a),z=r*cos(a)
    if(Math.abs(z-4.47)<.62&&x< -5||Math.abs(x+1.78)<.8&&z< -3||!free(x,z,0.28)||z>3&&z<8&&x>-3.8&&x<2.5)continue
    const type=pick(['rock-2','outcrop','bush-green','bush-green','bush-amber','rock-3','poppy','daisy','sun-drop','grass','poppy','daisy'])
    const s=0.34+0.42*rand()
    place(type,x,z,s,a,ground(x,z)-0.045)
    keep.push([x,z,0.45*s])
    for(let j=0;j<3;j++){
      const xx=x+0.46*sin(a+j*1.47),zz=z+0.46*cos(a+j*1.47)
      if(ridge(xx,zz)>.1&&pathDistance(xx,zz)>0.1&&bank(xx,zz)>0.06)
        place(pick(['rock-1','grass','grass','starflower']),xx,zz,0.22+rand()*0.36,a+j)
    }
  }
  for(let i=0;i<270;i++){
    const x=rand()*17-8,z=rand()*13-3,d=bank(x,z)
    if(hypot(x+3,z-9.68)>1.82&&d>0.08&&d<0.56&&pathDistance(x,z)>0.25&&hypot(x-bridge[0],z-bridge[1])>1.9)
      place(pick(['reed','grass','rock-2']),x,z,0.25+rand()*0.46,x)
  }
  place('bush-green',-4.21,4.47,.71)
  place('fir-small',-4.19,3.21,.96)
  place('daisy',-3.96,3.81,.67)
  place('grass',-3.99,5.01,.63)
  return list
}
