import {CatmullRomCurve3,Vector3} from 'three'

// Plan coordinates (x,z). North is -Z. One unit is roughly the height of the child.
export const prince=[-3,12.04], rose=[-1.68,5.14]
export const bridge=[0.87,1.96], footbridge=[-3,9.68]
export const homes=[[5.5,-2.08],[6.87,-6.66]]
export const peaks=[[-9.86,2.76,0.94],[-8.44,-3.26,1.1],[-4.72,-8.5,1.19]]
export const pool=[6.93,6.42]
export const R=13.3, waterY=-0.52
const {sin,cos,hypot,exp}=Math
const mix=(a,b,t)=>a+(b-a)*t
export const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

export function curve(points,step){
  const path=new CatmullRomCurve3(points.map(([x,z,w=1])=>new Vector3(x,w,z)))
  return path.getSpacedPoints(Math.ceil(path.getLength()/step)).map(p=>[p.x,p.z,p.y])
}
export const buds=[[-5.04,7.43],[-6.42,6.5],[-7.57,5.59]]
export const seat=[-3.07,5.55]
const streams=[
  [[2.9,-14,0.78],[2.92,-6,0.62],[2.17,-1.55,0.61],[...bridge,1.02],[1.52,4.42,1.04],[2.35,6.64,0.89],[3.68,8.2,0.78]],
  [[-11,9.6,0.69],[-6.6,9.45,0.65],[...footbridge,0.73],[-0.2,9.23,0.74],[3.68,8.2,0.78],[5.63,7.12,1],[...pool,1.86],[12,7.48,0.55]]
]
export const trails=[
  [[-2.53,12.72],prince,[-3,10.84]],
  [[-3,8.52],[-3.89,8.14],[-5.64,8.15],[-7.31,7.6],[-8.57,6.06],[-8.27,4.78],
    [-7.33,3.11],[-7.56,1.7],[-7.73,0.46],[-6.23,-1.46],[-5.62,-3.75],[-4.57,-5.35],
    [-2.8,-6.17],[-1.27,-6.56],[0.55,-5.87],[1.11,-4.47],[0.77,-2.42],[0.28,-0.35],
    [-1.42,1.03],[-1.73,2.11],[-1.62,3.13]],
  [[2.57,1.96],[3.44,1.82],[3.83,0.12],[5.39,-0.79]],
  [[3.85,0.21],[3.73,-1.82],[4.04,-4.22],[6.55,-5.12]],
  [[3.44,1.82],[3.65,3.92],[4.74,5.54],[4.29,6.05]]
].map((ps,i)=>curve(ps,0.29).map(([x,z])=>[x,z,i<3?0.61:0.41]))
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
export const ridge=distance([spine])
export const crest=(x,z)=>2.42+1.23*smooth((6-z)/5)+.17*sin(x*1.9+z)+.12*cos(z*3)
  +1.04*exp(-((x+4.93)**2+(z-5.46)**2)/1.57)
  +.84*exp(-((x+.6)**2+(z-7.11)**2)/1.13)
export function ground(x,z){
  const r=hypot(x,z),d=bank(x,z)
  const north=smooth((5.9-z)/13.5)
  const rise=2.06*north*smooth((-x+1.85)/5)+.49*north*smooth((2.4-x)/3)
  let y=.014+rise+.075*sin(x*1.36+z*.5)+.046*cos(1.23*z-x*.44)
  y-=.48*smooth((r-11.55)/2.1)
  y=mix(y,-.105,smooth((z-7.5)/2.6))
  y=mix(y,-.10,smooth((3.15-hypot(x+1.68,z-5.14))/1.4))
  for(const [i,[a,b]] of homes.entries())y=mix(y,i?0.19:0.08,smooth((2.64-hypot(a-x,b-z))/1.05))
  for(const [i,[a,b]] of peaks.entries())y=mix(y,[.26,1.39,2.35][i],smooth((3.1-hypot(a-x,b-z))/1.18))
  y=mix(y,-.075,smooth((4.08-hypot(x-6.96,(z-2.27)*1.23))/1.01))
  y=mix(y,-.19,smooth((2.12-hypot(x-9.19,z+4.96))/.69))
  return mix(-.115,y,smooth((d-.24)/1.42))
}
