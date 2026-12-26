import {cross,closedState} from './folds.js'
import {rng} from '../vendor/paperkit-3d.js'
import {ground,bank,pathDistance,prince,buds,ridge,rose,bridge,peaks,homes,cx,cz,R,radial,footbridge,shelfHeight} from './layout.js'

// One shared set of model placements is used by every lens and the offline packer.
export function planting(){
  const {sin,cos,PI,hypot,atan2}=Math
  const rand=rng(805),list=[],keep=[]
  const pick=items=>items[Math.floor(rand()*items.length)]
  function place(id,x,z,scale,angle=0,y=ground(x,z)-0.016){
    list.push({id,x,y,z,scale,angle})
  }
  buds.forEach(([x,z],bud)=>{
    place('sapling',x,z,[.64,.56,.60][bud],bud*1.7)
    list.at(-1).bud=bud
    keep.push([x,z,.92])
  })
  place('prince',...prince,0.56,2.87,ground(...prince)+0.029)
  place('rose',...rose,0.78,-0.13,ground(...rose)+0.248)
  place('bridge',...bridge,0.88,0,-0.258)
  peaks.forEach(([x,z,s],i)=>{
    place(i===0?'volcano':'volcano-smoke',x,z,s,i===0?-0.2:0.41,ground(x,z)-0.105)
    keep.push([x,z,2.16*s+.18])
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
  keep.push([...rose,2.55],[...bridge,1.96],[...footbridge,1.85],[...prince,1.4])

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
  // Group tall silhouettes on the outer rim and leave alternating windows
  // along the inside of the climb. The two trees below the pass frame the turn.
  const trees=[
    ['tree-gold',-5.68,11.06,.74],['tree-green',1.45,11.18,.61],
    ['fir-small',-7.38,11.18,.62],
    ['tree-gold',-12.10,6.32,.74],['fir',-12.99,5.43,.54],['fir-small',-10.87,7.95,.62],
    ['tree-amber',-15.39,2.71,.84],['fir',-14.37,.50,.60],['fir-small',-15.28,.12,.69],
    ['tree-green',-18.12,-1.06,.67],['fir',-19.15,-2.57,.72],
    ['tree-gold',-16.67,-11.67,.79],['fir',-15.43,-13.49,.55],['fir-small',-14.12,-13.76,.57],
    ['tree-amber',-12.26,-16.39,.81],['tree-green',-10.54,-17.44,.63],
    ['fir',-8.07,-19.21,.74],['fir-small',-7.47,-20.36,.68],
    ['tree-gold',-1.05,-18.16,.72],['fir',1.46,-15.91,.62],
    ['fir',4.54,-18.76,.69],['tree-green',5.86,-16.39,.76],['tree-gold',7.72,-15.14,.56],
    ['fir',5.33,-9.81,.82],['tree-amber',6.87,-9.36,.7],['fir',9.31,-6.94,.75],
    ['tree-gold',8.55,-2.31,.79],['tree-amber',10.78,2.79,.72],['fir',9.89,5.16,.57],
    ['tree-gold',5.73,9.74,.58],['fir-small',3.96,10.35,.67],
    ['tree-gold',.54,-.12,.43],['fir-small',-1.03,-8.5,.64],
    ['fir',-10.42,-6.58,.61],['fir-small',-9.67,-5.51,.67],
    ['fir-small',-2.55,-9.60,.58],['fir-small',-7.95,-6.85,.59],
    ['fir-small',-8.60,-5.16,.59],['tree-amber',-2.02,-7.38,.45]
  ]
  for(const [id,x,z,s] of trees){
    place(id,x,z,s,rand()*2*PI,ground(x,z)+shelfHeight(x,z)-.064)
    keep.push([x,z,s*.94])
  }
  for(const [id,x,z,s] of [
    ['sun-drop',-3.97,12.08,.42],['starflower',-2.04,11.83,.32],['grass',-3.91,11.80,.29],
    ['bush-green',-5.12,11.81,.48],['bush-amber',-.43,11.66,.55],['daisy',-4.48,7.46,.42],
    ['starflower',-6.1,7.2,.33],['daisy',-7.19,5.12,.42],['daisy',-3.46,4.37,.41],
    ['daisy',-.42,5.04,.41],['grass',-2.88,3.54,.27],['daisy',-.67,6.03,.38],
    ['bush-green',-6.56,5.35,.46],['bush-green',-4.21,4.47,.53],['fir-small',-4.19,3.21,.79],
    ['daisy',-3.96,3.81,.39],['grass',-3.99,5.01,.30]
  ])place(id,x,z,s,rand()*PI)
  for(const [id,x,z,s] of [
    ['bush-green',-5.98,-3.42,.49],['bush-green',-9.43,-4.65,.49],['daisy',-9.12,-4.01,.42],['rock-3',-8.31,-3.72,.59],
    ['grass',-8.77,-3.71,.31],['sun-drop',-7.85,-3.28,.48],['poppy',-7.46,-3.12,.42],
    ['bush-amber',-7.33,-7.82,.53],['daisy',-6.68,-7.52,.42],['rock-2',-3.74,-10.60,.56],
    ['bush-green',-2.33,-6.74,.56],['daisy',-2.02,-6.06,.47],['rock-3',-2.37,-5.41,.50]
  ])place(id,x,z,s,rand()*PI,ground(x,z)+shelfHeight(x,z)-.04)
  // Measure the full footprint from the paving edge, not just the trunk.
  // Only low paper flora can grow in the verge. Reserve the gate sweep,
  // the approach to the seat and a clear strip around each interaction.
  const folded=closedState()
  const open=(x,z,r)=>radial(x,z)<R-.63-r&&bank(x,z)>r+.08&&ridge(x,z)>r+.13&&
    !cross(x,z,folded,r+.36)&&!(z>2.6&&z<8&&x>-4.35&&x<2.5)&&
    !keep.some(([a,b,k])=>hypot(x-a,z-b)<r+k)
  const low=['grass','grass','starflower','poppy','sun-drop','daisy']
  function tuft(x,z,a){
    if(pathDistance(x,z)<.14||!open(x,z,.10))return
    const id=pick(low)
    const scale=id==='grass'?.21+.12*rand():id==='starflower'?.20+.13*rand():.29+.18*rand()
    place(id,x,z,scale,a,ground(x,z)-.024)
  }
  for(let i=0;i<610;i++){
    const a=rand()*2*PI,r=Math.sqrt(rand())*(R-.75),x=cx+r*sin(a),z=cz+r*cos(a)
    if(!open(x,z,.18))continue
    const margin=pathDistance(x,z)
    if(margin<.18)continue
    if(margin>1.16&&rand()<.55){
      const id=pick(['rock-2','rock-3','outcrop','bush-green','bush-green','bush-amber'])
      const s=.36+.23*rand(),radius=.93*s
      if(!open(x,z,radius))continue
      place(id,x,z,s,a,ground(x,z)-.045)
      keep.push([x,z,radius])
    }else tuft(x,z,a)
    for(let j=0;j<2;j++)tuft(x+.68*sin(a+j*1.22),z+.68*cos(a+j*1.22),a+j)
  }
  for(let i=0;i<300;i++){
    const x=rand()*20-11,z=rand()*16-5,d=bank(x,z)
    if(d>.14&&d<.58&&radial(x,z)<R-.92&&pathDistance(x,z)>.51&&ridge(x,z)>.25&&
      hypot(x-footbridge[0],z-footbridge[1])>1.85&&hypot(x-bridge[0],z-bridge[1])>1.9)
      place(pick(['reed','grass','rock-1']),x,z,.25+rand()*.22,x)
  }
  return list
}
