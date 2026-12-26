import {CatmullRomCurve3,Vector3} from 'three'

// Plan coordinates (x,z). North is -Z. One unit is roughly the height of the child.
export const prince=[-3,12.04], rose=[-1.68,5.14]
export const bridge=[0.87,1.96], footbridge=[-3,9.68]
export const homes=[[5.5,-2.08],[6.87,-6.66]]
// Widen the northwest quadrant around the original bridge and garden.
// All placements remain in world space, so the hero, bridge and seat stay put.
export const cx=-3.55,cz=-5,R=18.3,waterY=-.52
export const radial=(x,z)=>Math.hypot(x-cx,z-cz)
export const peaks=[[-12.36,2.65,.97],[-18.03,-7.65,1.16],[-4.82,-19.10,1.25]]
export const pool=[6.93,6.42]
const {sin,cos,hypot,exp}=Math
const mix=(a,b,t)=>a+(b-a)*t
export const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

export function curve(points,step){
  const path=new CatmullRomCurve3(points.map(([x,z,w=1])=>new Vector3(x,w,z)))
  return path.getSpacedPoints(Math.ceil(path.getLength()/step)).map(p=>[p.x,p.z,p.y])
}
export const buds=[[-5.17,7.36],[-6.83,6.86],[-7.87,5.48]]
export const seat=[-3.07,5.55]
const streams=[
  [[.2,-25,.8],[3.76,-16.3,.84],[3.37,-11.2,.74],[2.92,-6,.62],[2.17,-1.55,0.61],[...bridge,1.02],[1.52,4.42,1.04],[2.35,6.64,0.89],[3.68,8.2,0.78]],
  [[-16,9.45,.72],[-10,9.82,.68],[-6.6,10.09,.65],[...footbridge,0.73],[-0.2,9.23,0.74],[3.68,8.2,0.78],[5.63,7.12,1],[...pool,1.86],[12,7.48,0.55]]
]
// Half-width is interpolated with each bend. The deck, the seedling
// turn and the sheltered return are intentionally narrower than the climb.
export const trails=[
  [[-2.71,12.44,.67],[...prince,.78],[-3,10.84,.63]],
  [[-3,8.46,.58],[-3.33,8.15,.46],[-4.16,8.24,.65],[-6.29,8.34,.88],[-8.45,7.63,.94],
    [-9.31,6.20,1.03],[-9.22,4.47,1.07],[-8.51,2.65,1.20],[-8.53,.25,1.26],
    [-10.53,-1.63,1.31],[-13.28,-3.35,1.34],[-14.06,-5.52,1.27],[-13.70,-7.65,1.26],
    [-12.26,-9.91,1.30],[-10.55,-10.62,1.38],[-8.48,-11.01,1.34],[-6.95,-13.39,1.27],
    [-4.82,-14.65,1.31],[-1.78,-13.5,1.15],[.46,-11.93,1.06],[.8,-9.15,1.02],
    [.19,-6.15,1.00],[.7,-4.47,.86],[.77,-2.42,.63],[.32,-1.18,.58],[-.16,-.29,.65],
    [-1.34,1.03,.81],[-1.73,2.11,.9],[-1.62,3.13,1.01]],
  [[2.57,1.96,.6],[3.44,1.82,.62],[3.83,.12,.65],[5.04,-.53,.61]],
  [[3.85,.21,.47],[3.59,-1.82,.47],[4.04,-4.22,.56],[6.55,-5.12,.52]],
  [[3.44,1.82,.49],[3.65,3.92,.56],[4.74,5.54,.53],[4.29,6.05,.46]]
].map(ps=>curve(ps,.25))
function distance(paths){
  const segments=paths.flatMap(ps=>ps.slice(1).map(([u,v,b],i)=>{
    const [x,z,a]=ps[i],dx=u-x,dz=v-z
    return {x,z,a,dx,dz,dr:b-a,k:1/(dx*dx+dz*dz)}
  }))
  return (x,z)=>{
    let d=100
    for(const s of segments){
      const u=x-s.x,v=z-s.z,t=clamp((u*s.dx+v*s.dz)*s.k)
      d=Math.min(d,Math.sqrt((u-t*s.dx)**2+(v-t*s.dz)**2)-s.a-s.dr*t)
    }
    return d
  }
}
export const pathDistance=distance(trails)
const river=distance(streams.map(ps=>curve(ps,0.38)))
export const bank=(x,z)=>river(x,z)+0.085*sin(x*3.61+z*2.12)+0.063*cos(5.3*z-x)+0.032*sin(12*x+3*z)
// [x,z,half width] along the spine, from the south bank to the pass.
export const spine=curve([[1.93,6.66,.72],[.04,7.02,.77],[-2,7.17,.74],[-4.33,6.39,.79],
  [-5.43,4.26,.88],[-5.03,1.73,.96],[-4.18,-.57,1.06],[-3.18,-2.62,1.05],[-1.51,-3.38,.89],[-.65,-2.71,.68]],.26)
export const crescent=distance([spine])
// Overlapping layers tie the climbing bend to the wind gate. A shelf's
// base ellipse is shared by walking, props, camera clearance and the mesh.
export const shelves=[
  {x:-7.0,z:-5.56,rx:4.48,rz:3.04,lift:1.04},
  {x:-3.33,z:-7.42,rx:2.31,rz:4.06,lift:1.43}
]
const edge=(s,x,z)=>(hypot((x-s.x)/s.rx,(z-s.z)/s.rz)-1)*Math.min(s.rx,s.rz)
export function ridge(x,z){
  let d=crescent(x,z)
  for(const s of shelves)d=Math.min(d,edge(s,x,z))
  return d
}
export function shelfHeight(x,z,pad=0){
  let lift=0
  for(const s of shelves)if(edge(s,x,z)<=pad)lift=Math.max(lift,s.lift)
  return lift
}
export const crest=(x,z)=>2.42+1.23*smooth((6-z)/5)+.17*sin(x*1.9+z)+.12*cos(z*3)
  +1.04*exp(-((x+4.93)**2+(z-5.46)**2)/1.57)
  +.84*exp(-((x+.6)**2+(z-7.11)**2)/1.13)
  +.88*exp(-((x+2.87)**2+(z-6.86)**2)/1.64)
export function ground(x,z){
  const r=radial(x,z),d=bank(x,z)
  const north=smooth((5.6-z)/21.7)
  const rise=north*(2.55*smooth((3.3-x)/5.7)+.63*smooth((3.15-x)/3))
  let y=.014+rise+.075*sin(x*1.36+z*.5)+.046*cos(1.23*z-x*.44)
  y-=.48*smooth((r-R+1.75)/2.1)
  y=mix(y,-.105,smooth((z-7.5)/2.6))
  y=mix(y,-.10,smooth((3.15-hypot(x+1.68,z-5.14))/1.4))
  for(const [i,[a,b]] of homes.entries())y=mix(y,i?0.19:0.08,smooth((2.64-hypot(a-x,b-z))/1.05))
  // A gentle landing after the root fold leaves both feet level at the first bend.
  y=mix(y,.21,smooth((2.75-hypot(x+8.46,z-2.71))/1.22))
  for(const [i,[a,b]] of peaks.entries())y=mix(y,[.26,1.92,3.22][i],smooth((3.88-hypot(a-x,b-z))/(3.88-2.06*peaks[i][2])))
  y=mix(y,-.075,smooth((4.08-hypot(x-6.96,(z-2.27)*1.23))/1.01))
  y=mix(y,-.19,smooth((2.12-hypot(x-9.19,z+4.96))/.69))
  return mix(-.115,y,smooth((d-.24)/1.42))
}
