import { SphereGeometry, Float32BufferAttribute } from 'three'
import { mesh, strip, tau } from './geometry.js'
import { rng } from '../vendor/paperkit-3d.js'

export const ground = (x,z) => Math.sqrt(15.625**2-x*x-z*z)-15.625
const random = rng(612)
const jitter = n => (random()-0.5)*n

// Shared shallow spherical cap. All sheets follow its crown, then curl at their own rim.
function cap(scene,paper,radius,level,ink,phase) {
  const n=level===0?36:25
  const radii=Array.from({length:n},(_,i)=>radius+jitter(0.58)+0.14*Math.cos(5*i*tau/n+phase))
  const edge=radii.flatMap((r,i)=>Array.from({length:12},(_,j)=>{
    const t=j/12, a=-(i+t)*tau/n+phase
    return [a, r*(1-t)+radii[(i+1)%n]*t+jitter(0.041),jitter(0.013)]
  }))
  function ring(f,depth=0) {
    return edge.map(([a,r,bump])=>{
      const dist = f*(radius+(r-radius)*f**4)
      const x=dist*Math.sin(a),z=dist*Math.cos(a)
      const y=ground(x,z)+level+f**10*(0.061*Math.sin(11*a)+bump)-depth
      return [x,y,z,x,z]
    })
  }
  const face=Array.from({length:14},(_,i)=>ring(i/13))
  const top=strip(scene,face,paper(ink),true,true)
  if (level===0) {
    // Quiet warm clearing around the figures, with darker moss towards the cuts.
    const colors=[]
    for(const row of face) for(const [x,,z] of row) {
      const d=Math.hypot(x+0.45,z-1.5)
      const patch=0.055*Math.sin(x*3+Math.sin(z*5))*Math.cos(z*2-x)
      const light=Math.exp(-d*d/3.6)
      colors.push(0.64+0.45*light+patch,0.735+0.15*light+patch,0.74+0.06*light+patch)
    }
    top.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
    top.material.vertexColors=true
  }
  // Narrow fibre lip, darker core and actual underside.
  strip(scene,[ring(1),ring(1.001,0.012)],paper('#ffe4ab'))
  strip(scene,[ring(1.001,0.012),ring(1,0.048)],paper('#a56f43'))
  strip(scene,[ring(1,0.048),ring(0.93,0.048),ring(0.82,0.048),ring(0.68,0.048),ring(0.5,0.048),ring(0.3,0.048),ring(0,0.048)],paper('#cc9859'))
}

// A shingle is built from a broken polygon in longitude/latitude. Some keep
// an open centre with the cut rim turned in towards the darker backing sphere.
function shingle(scene,paper,az,lat,w,h,hole) {
  const ink=['#a48475','#957361','#b39785','#b78b6b','#987763','#ad8d79'][Math.floor(random()*6)]
  const skew=jitter(0.58)
  const outline=[[-0.94,-0.53],[-0.48,-1],[0.5,-0.88],[1,-0.31],[0.89,0.59],[0.26,1],[-0.51,0.89],[-1,0.37]]
  const points=outline.flatMap(([u,v],i)=>{
    const [p,q]=outline[(i+1)%8]
    return Array.from({length:6},(_,j)=>{
      const t=j/6
      return [u+(p-u)*t+jitter(0.024),v+(q-v)*t+jitter(0.04),jitter(0.017)]
    })
  })
  const raised=random()*0.085
  function ring(f,d=0) {
    return points.map(([u,v,r])=>{
      const x=f*(u+skew*v),y=v*f
      const a=az+x*w,b=Math.max(-1.38, Math.min(0.275+0.01*Math.sin(9*a),lat+y*h))
      const dr=raised+d+0.08*f*f+0.087*x+0.11*y+r*f
      const radius=(4.72+dr)*Math.cos(b)-Math.max(0,b-0.152)*3.4
      return [radius*Math.sin(a), -2.03+(3.54+dr)*Math.sin(b), radius*Math.cos(a), x*w*4,y*h*3.6]
    })
  }
  const inside=hole?0.29:0
  strip(scene,[ring(inside),ring(0.56),ring(0.98)],paper(ink),true,true)
  strip(scene,[ring(0.98),ring(1,-0.009)],paper('#d1aa85'))
  strip(scene,[ring(1,-0.009),ring(1,-0.067)],paper('#88573b'))
  if(hole) {
    strip(scene,[ring(inside),ring(0.265,-0.034)],paper('#f5c889'))
    strip(scene,[ring(0.265,-0.034),ring(0.23,-0.44)],paper('#805438'))
  }
}

export function planet(scene,paper) {
  const core=mesh(scene,new SphereGeometry(1,72,40,0,tau,1.2,Math.PI-1.2),paper('#85604b'),0,-2.03,0)
  core.scale.set(4.62,3.46,4.62)
  const rows=[[12,0.055,0.34,0.053],[11,-0.39,0.33,0.27],[8,-0.86,0.34,-0.09],[5,-1.225,0.225,0.35]]
  rows.forEach(([n,lat,h,offset],row)=>{
    for(let i=0;i<n;i++) {
      const az=i*tau/n+offset
      const hole = row===0 ? [1,4,7,10].includes(i) : row===1 && [3,6,9].includes(i)
      shingle(scene,paper,az,lat+jitter(0.09),tau/n*0.62,h,hole)
    }
  })
  // A separate die cut with planar UVs avoids pulling the print into a point at the pole.
  const rim=Array.from({length:27},(_,i)=>1.72+0.13*Math.sin(i*2.13))
  function patch(f,offset=0) {
    return rim.map((r,i)=>{
      const a=i*tau/rim.length, x=r*f*Math.sin(a), z=r*f*Math.cos(a)
      return [x,-5.75+0.068*(x*x+z*z)+offset,z,x,z]
    })
  }
  strip(scene,[patch(0),patch(0.51),patch(1)],paper('#997665'),true,true)
  strip(scene,[patch(1),patch(1,0.056)],paper('#e5b98e'))
  cap(scene,paper,4.48,-0.34,'#a57c61',0.54)
  cap(scene,paper,4.62,-0.24,'#be9572',0.23)
  cap(scene,paper,4.53,-0.136,'#e4bd88',0.07)
  cap(scene,paper,4.27,0,'#aaa87b',0)
}
