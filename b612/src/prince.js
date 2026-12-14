import { group,ellipse,card,folded,strip } from './geometry.js'
import { ground } from './planet.js'

export function prince(scene,paper,x,z) {
  const g=group(scene,x,ground(x,z)-0.02,z)
  g.rotation.y=0.94
  const skin=paper('#f0b888'), coat=paper('#697244'), trim=paper('#dca84d')
  const boot=paper('#70402b'), scarf=paper('#f9ac24'), gold=paper('#f6bf43')
  for(const sign of [-1,1]){
    const foot=group(g,sign*0.15,0,-sign*0.048)
    folded(foot,7,0.104,0.113,0.29,boot)
    card(foot,[[-0.12,0],[0.26,0],[0.28,0.09],[0.13,0.15],[0.02,0.18],[-0.12,0.15]],boot,0.20,0,0,0.03).rotation.y=-Math.PI/2
    folded(foot,7,0.12,0.145,0.39,paper('#be8b4f'),0,0.25)
    const arm=group(g,sign*0.241,1.14,0)
    arm.rotation.z=sign*0.16
    folded(arm,7,0.083,0.108,0.43,coat,0,-0.43)
    folded(arm,7,0.11,0.113,0.055,trim,0,-0.45)
    folded(arm,7,0.063,0.05,0.125,skin,0,-0.565)
  }
  folded(g,9,0.21,0.31,0.59,coat,0,0.58)
  folded(g,9,0.27,0.275,0.054,boot,0,0.807)
  card(g,ellipse(0.046,0.046,8),trim,0.028,0,0.83,0.279)
  for(let i=0;i<3;i++) card(g,ellipse(0.017,0.019,7),trim,0.022,0,0.92+0.075*i,0.262-i*0.011)
  folded(g,9,0.176,0.19,0.28,skin,0,1.14)
  for(let i=0;i<2;i++) folded(g,10,0.245,0.229,0.08,scarf,0,1.136+i*0.075).rotation.z=0.09-i*0.33
  const head=group(g,0,1.57)
  head.rotation.y=0.16
  const jaw=ellipse(0.35,0.362,14)
  strip(head,[-0.255,0,0.24,0.31].map((depth,i)=>jaw.map(([u,v])=>{
    const f=[0.53,1,0.82,0.56][i]
    return [u*f,v*f,depth,u,v]
  })),skin,true,true)
  card(head,ellipse(0.189,0.194,14),skin,0.02,0,0,-0.256)
  card(head,ellipse(0.199,0.201,14),skin,0.018,0,0,0.31)
  for(const sign of [-1,1]){
    card(head,ellipse(0.019,0.037,10),paper('#492820'),0.013,0.13*sign,-0.012,0.331)
    card(head,ellipse(0.075,0.094,10),skin,0.06,sign*0.328,-0.038,0.006).rotation.y=sign*1.15
  }
  card(head,[[-0.04,0],[0,-0.008],[0.039,0.006],[0,-0.016]],boot,0.008,0,-0.122,0.329)
  // Two nested, pleated crowns. Longer locks at the nape keep the face clear.
  for(let layer=0;layer<2;layer++){
    const ring=(r,h,tip=0)=>ellipse(1,1,26,layer*0.24).map(([u,v],i)=>{
      const fold=i%2?0.028:-0.014
      const radius=r+(r?fold:0)
      const y=h+tip*(v*0.16-0.14*(i%2)+0.034*Math.cos(7*i))
      return [u*radius,y,v*radius,u*r,v*r]
    })
    const ends=ring(0.396+layer*0.04,0.1+layer*0.192,1-layer*0.4)
    const crease=ring(0.347-layer*0.072,0.315+layer*0.09)
    strip(head,[ring(0,0.43+layer*0.05),crease,ends],layer?gold:paper('#e9a32b'))
    strip(head,[ends,ends.map(([u,v,w])=>[u*0.94,v-0.012,w*0.94])],trim)
  }
  const tail=group(g,0,1.235,-0.14)
  tail.rotation.y=-0.94
  const path=[[0,0,0],[-0.31,-0.06,0],[-0.7,-0.07,0.09],[-1.09,0.075,0.12],[-1.43,0.005,0.22],[-1.79,-0.23,0.34]]
  for(let i=0;i<2;i++) {
    const rows=[-1,1].map(sign=>path.map(([u,v,w],k)=>[u*(1-i*0.09),v+sign*(0.057+k*0.011)-i*k*0.024,w+sign*0.042+i*0.042,u,sign*0.14]))
    strip(tail,rows,i?trim:scarf,false)
    strip(tail,[rows[1],rows[1].map(([a,b,c])=>[a,b,c-0.028])],paper('#ffdc78'),false)
  }
}

