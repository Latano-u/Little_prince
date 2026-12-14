import {T,group,turn,joint,tau,sides,PI,sin,cos,woods,stone,leaf,red,oak,rim,gold,light,pick,rand,cut,block,beam,cyl,rod,oval,gem,arc,paving,bend,disc,scallop,blade,tuft,stonelet,verge,ellipse} from './craft.js'
import {add} from './pack.js'

// Local +Z faces the viewer. Each joint is modelled in its own hinge space.
function child(p){
  const skin='#ffc28d',hair='#f2a528',coat='#797e48',trim='#b5ab68',shoe='#783f26'
  const body=joint(p,'Torso',0,0.563)
  cyl(body,0,0.313,0,0.324,0.626,coat,16,0.231)
  for(const k of sides){
    const leg=joint(p,k<0?'Leg_R':'Leg_L',k*0.129,0.66)
    cyl(leg,0,-0.198,0,0.089,0.397,'#d5a565',9,0.107)
    cyl(leg,0,-0.465,0,0.093,0.329,shoe,10,0.119)
    cyl(leg,0,-0.333,0,0.121,0.062,woods[0])
    cut(leg,[[-0.125,0],[0.205,0],[0.22,0.076],[0.19,0.112],[0.088,0.132],[0.048,0.175],[-0.093,0.157]],0.212,shoe,0,-0.66,0.015,0.017).rotation.y=-PI/2
    block(leg,0,-0.646,0.056,0.222,0.031,0.342,'#4d2a1c')
    const arm=joint(body,k<0?'Arm_R':'Arm_L',k*0.206,0.567,0)
    arm.rotation.z=k*0.31
    cyl(arm,0,-0.19,0,0.113,0.435,coat,10,0.079)
    cyl(arm,0,-0.392,0,0.119,0.064,trim)
    gem(arm,0,-0.462,0.018,0.074,0.101,0.075,skin,1)
    gem(arm,0,-0.447,0.077,0.039,0.053,0.038,skin)
    block(body,k*0.184,0.198,0.219,0.12,0.051,0.029,trim).rotation.y=k*0.625
  }
  for(let i=0;i<3;i++)oval(body,0,0.204+i*0.142,0.302-0.021*i,0.027,0.027,0.024,gold)
  beam(body,[0,0.02,0.322],[0,0.593,0.234],0.016,0.014,'#575a32')
  cyl(body,0,0.665,0,0.131,0.211,skin)
  const neck=joint(body,'Scarf',0,0.68,0)
  for(let i=0;i<2;i++)cyl(neck,0,0.074*i,0,0.266-i*0.013,0.091,gold,15,0.238).rotation.z=(i-0.5)*0.23
  const tail=joint(neck,'ScarfTail',-0.102,0.045,-0.148)
  const sc=cut(tail,[[0,0],[-0.25,-0.03],[-0.56,0.02],[-0.85,-0.04],[-1.09,-0.15],[-1.23,-0.264],[-1.072,-0.266],[-1.105,-0.408],[-0.835,-0.264],[-0.561,-0.185],[-0.31,-0.195],[0,-0.106]],0.028,'#ffc03e')
  bend(sc,(x,y,z)=>[x,y,z+0.138*sin(6*x)+0.31*y])
  const head=joint(body,'Head',0,1.078,0)
  gem(head,0,0,0,0.358,0.354,0.342,skin,2)
  for(const k of sides){
    gem(head,k*0.341,-0.052,0,0.063,0.08,0.049,skin,1)
    oval(head,k*0.129,-0.024,0.318,0.018,0.036,0.018,'#442720').rotation.y=k*0.37
    oval(head,k*0.185,-0.082,0.279,0.051,0.028,0.01,'#f48665').rotation.y=k*0.56
  }
  arc(head,0,-0.1,0.318,0.054,0.06,4.02,5.44,0.009,'#8e482f',6)
  gem(head,0,0.127,-0.052,0.399,0.318,0.391,hair,1)
  // Overlapping cut locks follow the head, with shorter fringe above the eyes.
  for(let j=0;j<2;j++)for(let i=0;i<13;i++){
    const a=(i+j*0.55)*tau/13
    const g=turn(head,a,0,0.416+0.04*j,-0.036)
    const h=(0.518-0.162*cos(a)-j*0.11)*(0.92+rand()*0.15)
    const m=cut(g,[[0,0],[-0.093,-0.063],[-0.142,-h*0.61],[-0.112,-h*0.89],[-0.037,-h],[0.109,-h*0.91],[0.095,-h*0.76],[0.145,-h*0.797],[0.107,-h*0.33]],0.022,pick(['#ffbd32','#ffce51','#f6ab29']))
    bend(m,(x,y,z)=>[x+0.071*y/h,y,z+0.412*Math.sin(Math.min(1,-y/h*1.4)*PI/2)+j*0.034])
  }
  for(const k of sides)cut(head,[[0,0],[0.15,0.016],[0.21,0.123],[0.117,0.093],[0,0.102]],0.044,gold,0,0.416,0).rotation.y=k<0?PI:0
}
function rose(p,bud){
  p=group(p)
  p.scale.setScalar(1.075)
  const stem=joint(p,'Stem')
  cyl(stem,0,0.484,0,0.039,0.971,'#566136',8,0.03)
  for(const k of sides){
    const g=turn(stem,k<0?PI:0,0,k<0?0.228:0.337,0)
    const shape=[[0,0],[0.079,0.151],[0.233,0.235],[0.396,0.201],[0.521,0.129],[0.37,0.058],[0.252,-0.006],[0.137,0.014]]
    bend(cut(g,shape,0.019,'#73803d'),(x,y,z)=>[x,y,z+k*0.61*y])
    beam(g,[0,0,0.021*k],[0.421,0.133,0.1*k],0.012,0.014,'#bca958')
  }
  const bloom=joint(stem,'Blossom',0,0.867)
  bloom.rotation.x=0.224
  for(let i=0;i<6;i++)blade(turn(bloom,i*tau/6),0,bud?0.41:0.148,0.077,bud?0.198:0.257,'#697337')
  for(let j=0;j<4;j++){
    const n=6-j,r=(bud?0.255:0.54)*(1-j*0.224)
    for(let i=0;i<n;i++){
      const g=turn(bloom,(i+j*0.477)*tau/n)
      const h=(bud?0.52:0.39)+0.036*j
      const shape=ellipse(1,1,20).map(([u,v])=>[u*(1+v*0.213),0.5*(1+v)])
      const petal=cut(g,shape,0.019,pick(['#cc2f47','#e34749','#b8203b','#ef5750']),0,0,0,0.002)
      bend(petal,(u,t,z)=>{
        const a=u*4.13/n
        const rad=0.032+r*(bud?Math.sin(t*2.44):0.83*t+0.126*t*t)+z+0.024*u
        return [rad*sin(a),t*h+0.032*u+0.034*cos(u*5),rad*cos(a)]
      })
    }
  }
  cyl(bloom,0,0.209,0,0.041,0.417,'#972032')
}
function volcano(p,state){
  const colors=['#925f50','#905552','#a67561','#bd8665','#a0624f']
  const mountain=joint(p,'Cone')
  const n=12
  // A frustum and a separate ring lining keep the crater open.
  for(let i=0;i<n;i++){
    const g=turn(mountain,i*tau/n)
    const w=Math.tan(PI/n)
    const panel=cut(g,[[-1.824*w,0],[1.824*w,0],[1.326*w,0.867],[0.583*w,2.14],[-0.583*w,2.14],[-1.326*w,0.867]],0.056,pick(colors))
    bend(panel,(x,y,z)=>[x,y,z+1.807-0.584*y])
    const apron=cut(g,[[-0.48,0],[0.5,0],[0.349,0.51],[0.124,0.677+0.392*rand()],[-0.232,0.608]],0.037,pick(colors))
    bend(apron,(x,y,z)=>[x,y,z+1.978-0.782*y])
    const band=cut(g,[[-0.15,0],[0.15,0],[0.18,-0.092],[0.075,-(0.13+rand()*0.39)],[-0.182,-0.088]],0.039,state===1?'#ac8263':'#ff7326',0,2.14)
    bend(band,(x,y,z)=>[x,y,z+0.604-0.575*y])
    arc(mountain,0,2.14,0,0.429,0.613,i*tau/n,(i+1)*tau/n,0.057,state===1?'#ae8663':gold,2).rotation.x=PI/2
    block(g,0,2,0.459,0.254,0.268,0.072,'#973320')
  }
  cyl(p,0,1.915,0,0.48,0.128,state===1?oak:light,24)
  if(state===1)for(let i=0;i<19;i++)gem(p,0.521*cos(i*2.4),2.166+rand()*0.12,0.521*sin(i*2.4),0.218,0.247,0.228,pick(stone))
  if(state===2){
    const plume=joint(p,'Smoke',0,1.998,0)
    cyl(plume,0,0.247,0,0.094,0.479,light,8,0.182)
    for(let i=0;i<8;i++){
      const r=0.183+0.037*i
      const cloud=oval(plume,0.097*i+0.136*sin(i*1.45),0.467+i*0.186,0.035*i,r,r*0.876,0.056,i%2?'#f0d1b3':'#fae4cf')
      cloud.rotation.y=0.471*sin(i)
    }
  }
  verge(p,1.959,10)
}
function lamb(p){
  p=turn(p,PI/2)
  gem(p,0,0.55,0,0.55,0.348,0.352,'#ffeaca',1)
  for(const k of sides)for(const s of sides)cyl(p,k*0.297,0.172,s*0.186,0.051,0.357,'#513529')
  for(let i=0;i<31;i++){
    const a=i*2.4,h=i/31
    const r=Math.sqrt(1-(h-0.21)**2)
    gem(p,r*0.484*sin(a),0.437+0.444*h,r*0.312*cos(a),0.155,0.15,0.134,'#fff0d2')
  }
  gem(p,-0.581,0.598,0,0.184,0.251,0.182,'#543128',1)
  for(const k of sides){
    gem(p,-0.541,0.711,k*0.197,0.07,0.078,0.126,'#69391f')
    gem(p,-0.713,0.638,k*0.1,0.026,0.024,0.023,'#251915')
  }
}
export function story(){
  const make=(id,label,fn)=>add('星球',id,label,fn)
  make('prince','小王子',child)
  make('rose','玫瑰',p=>rose(p,false))
  make('rose-bud','玫瑰花苞',p=>rose(p,true))
  make('lamb','小羊',lamb)
  for(const [i,title] of ['火山 · 静止','火山 · 堆积','火山 · 喷发'].entries())
    make(['volcano','volcano-ash','volcano-smoke'][i],title,p=>volcano(p,i))
}
