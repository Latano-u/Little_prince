import { card,group,strip,folded,ellipse,tau } from './geometry.js'
import { ground } from './planet.js'
import { rng } from '../vendor/paperkit-3d.js'
const rand=rng(88)

export function leaf(parent,paper,length,az,h,ink) {
  const g=group(parent,0,h,0)
  g.rotation.y=az
  const edge=[[0,0],[0.26,0.16],[0.57,0.21],[0.79,0.15],[1,0]]
  function row(side,dy=0) {
    return edge.map(([u,v])=>{
      const x=u*length,y=(0.45*u+0.18*Math.sin(Math.PI*u)-Math.sign(Math.cos(az))*side*v*0.64+Math.abs(side)*v*0.35)*length+dy
      return [x,y,side*v*length,x,side*v*length]
    })
  }
  for(const sign of [-1,1]){
    strip(g,[row(0),row(sign)],paper(ink),false)
    strip(g,[row(sign),row(sign,-0.018)],paper('#e2bc65'),false)
    strip(g,[row(sign,-0.018),row(0,-0.018)],paper('#667139'),false)
  }
  strip(g,[row(-0.05,0.009),row(0.05,0.009)],paper('#e4bb6d'),false)
}

function sprout(scene,paper,x,z,s) {
  const g=group(scene,x,ground(x,z)-0.05,z)
  g.scale.setScalar(s)
  folded(g,6,0.043,0.10,0.8,paper('#86583a'))
  for(let i=0;i<3;i++){
    const root=card(g,[[0,0],[0.32,0],[0.15,0.09],[0,0.26]],paper('#91623a'),0.04)
    root.rotation.y=i*tau/3
    leaf(g,paper,0.6+rand()*0.19,i*tau/3+0.3,0.71+i*0.045,['#64753e','#b0ae57','#849343'][i])
  }
}

function bush(scene,paper,x,z,s,az) {
  const g=group(scene,x,ground(x,z)-Math.min(s*0.12,0.1),z)
  g.rotation.y=az
  g.scale.setScalar(s)
  for(let i=0;i<3;i++){
    const h=[0.58,0.84,0.49][i]*(0.9+0.22*rand())
    const w=0.35+rand()*0.08
    const pts=ellipse(w,h*0.58,22).map(([u,v])=>[u+0.012*rand(),v+0.42*h])
    const layer=group(g,(i-1)*0.46,0,i===1?0.055:0)
    layer.rotation.z=(1-i)*0.33
    card(layer,pts,paper(['#919243','#a4a65a','#848949'][i]),0.047,0,0,0,paper('#edd593'))
    card(layer,[[-0.1,0],[0.08,0],[-0.05,h*0.6],[-0.11,h*0.48]],paper('#82873b'),0.02,0,0,0.033)
  }
}

function rock(scene,paper,x,z,s) {
  const g=group(scene,x,ground(x,z)-0.1,z)
  g.rotation.y=rand()*2
  g.scale.setScalar(s)
  const base=ellipse(0.68,0.54,7).map(([u,v])=>[u,-0.12,v,u*1.55,v*1.55])
  const mid=base.map(([u,,v])=>[u*0.89,0.14+rand()*0.34,v*0.94,u*0.88,v*0.91])
  const peak=base.map(([u,,v])=>[u*0.47,0.61+u*0.25,v*0.5,u*0.49,v*0.5])
  strip(g,[base,mid,peak],paper('#b49b88'))
  strip(g,[peak,peak.map(()=>[0,0.61,0,0,0])],paper('#dcc4a0'))
}

export function garden(scene,paper) {
  for(const p of [[-3.3,0.53,0.95],[-2.48,-0.46,0.69],[-1.96,-1.59,0.54],[-0.96,-2.37,0.96]]) sprout(scene,paper,...p)
  for(const p of [[-3.96,-0.37,1.38,0.52],[-3.48,-1.44,0.97,0.39],[-1.06,3.59,1.07,-0.15],[-0.39,3.65,0.63,-0.08],[1.8,-2.54,0.84,-0.2],[-1.12,-3.48,1.12,0.38],[2.73,-0.75,0.61,-0.21],[0.38,3.34,0.52,0.1],[-2.18,3.03,0.55,0.24]]) bush(scene,paper,...p)
  for(const p of [[1.56,2.77,1.04],[-1.77,2.26,0.56],[1.86,-1.61,0.48],[3.34,-0.65,0.32],[-2.64,-2.03,0.32]]) rock(scene,paper,...p)
  const blooms=[[-2.98,1.81],[-1.61,2.58],[-0.14,3.03],[0.31,3.19],[0.6,2.52],[2.41,1.86],[2.28,1.25],[2.4,0.34],[3.37,0.04],[0.21,-1.33],[-3.74,0.95]]
  for(const [x,z] of blooms) {
    const g=group(scene,x,ground(x,z)+0.032,z)
    g.rotation.set(-Math.PI/2-0.064*z,0.064*x,rand())
    g.scale.setScalar(0.7+rand()*0.52)
    for(let i=0;i<5;i++){
      const petal=group(g)
      petal.rotation.z=i*tau/5
      card(petal,[[-0.035,0.027],[-0.05,0.102],[0,0.2],[0.049,0.11],[0.033,0.029]],paper('#fff0b7'),0.016).rotation.x=0.22
    }
    card(g,ellipse(0.046,0.046,8),paper('#ed962e'),0.048,0,0,0.024)
  }
  for(const [x,z] of [[-2.49,2.16],[-0.46,3.19],[2.85,0.84],[2,0.17],[1.5,-0.59],[-2.91,-0.66],[3.42,0.56],[-1.54,3.25],[0.06,-2.1]]) {
    const g=group(scene,x,ground(x,z)-0.02,z)
    for(let i=-1;i<=1;i++){
      const h=0.1+rand()*0.18
      card(g,[[-0.065,0],[0.01,h],[0.07,0]],paper(i?'#8a9136':'#bcb355'),0.023,0.08*i,0,i*0.04).rotation.z=-i*0.49
    }
  }
}
