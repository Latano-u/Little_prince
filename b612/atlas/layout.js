import {CatmullRomCurve3,Vector3} from 'three'

// Plan coordinates (x,z). North is -Z. One unit is roughly the height of the child.
export const prince=[-2.91,6.88], rose=[-1.68,5.14]
export const bridge=[0.87,1.96], footbridge=[-3,10.61]
export const homes=[[5.5,-2.08],[6.87,-6.66]]
export const peaks=[[-6.99,-2.92,1.25],[-4.85,-8.45,1.19],[-8.68,3.49,1.01]]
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
const streams=[
  [[1.18,-2.16,1.2],[1.03,-0.8,0.77],[...bridge,1.02],[1.52,4.42,1.04],[2.35,6.64,0.89],[3.68,8.2,0.78]],
  [[-7.18,7.77,1.05],[-5.47,9.71,0.68],[...footbridge,0.76],[-0.84,10.04,0.9],[1.23,9.34,0.69],[3.68,8.2,0.78],[5.63,7.12,1],[...pool,1.86]]
]
export const trails=[
  // Meander between the two crossings, passing the rose on its left.
  [[-1.34,12.7],[-2.55,12.22],[-3,11.76]],
  [[-3,9.44],[-3.28,8.17],prince,[-3.25,5.13],[-2.54,3.45],[-1.56,2.12],[-0.79,1.96]],
  [[2.57,1.96],[3.44,1.82],[3.83,0.12],[5.39,-0.79]],
  // The northern return stays above the spring.
  [[3.85,0.21],[3.26,-1.82],[3.26,-4.22],[1.2,-5.8],[-0.69,-5.68],[-2.17,-3.2],[-1.57,-0.7],[-1.56,2.12]],
  [[3.26,-4.22],[4.65,-4.41],[6.55,-5.12]],
  [[-0.65,-5.7],[-1.24,-7.97],[-2.62,-9.38]],
  [[-2.17,-3.2],[-4.2,-1.43],[-5.46,0.24],[-6.06,2.71],[-4.92,4.28],[-3.21,5.15]],
  [[3.44,1.82],[3.65,3.92],[4.74,5.54],[4.29,6.05]]
].map((ps,i)=>curve(ps,0.34).map(([x,z])=>[x,z,i<3?0.62:0.41]))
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
export function ground(x,z){
  const r=hypot(x,z)
  const rolling=0.085*sin(x*1.36+z*0.5)+0.053*cos(1.23*z-x*0.44)
  let y=0.19-0.0058*r*r+rolling+1.06*exp(-((x+6)**2+(z+6)**2)/35)
  y-=1.25*smooth((r-10)/3.5)
  y=mix(y,-0.14-0.52*smooth((z-11.86)/1.4),smooth((z-9.38)/1.3)*smooth((5.7-Math.abs(x))/2.2))
  for(const [i,[a,b]] of homes.entries())y=mix(y,i?0.19:0.08,smooth((2.64-hypot(a-x,b-z))/1.05))
  for(const [i,[a,b]] of peaks.entries())y=mix(y,[0.69,0.59,0.16][i],smooth((4.3-hypot(a-x,b-z))/2.16))
  // Level the two plots under the fence posts and vegetable beds.
  y=mix(y,-0.075,smooth((4.08-hypot(x-6.96,(z-2.27)*1.23))/1.01))
  y=mix(y,-0.19,smooth((2.12-hypot(x-9.19,z+4.96))/0.69))
  const d=bank(x,z)
  return mix(-0.116+rolling*0.27,y,smooth((d-0.36)/1.8))
}
