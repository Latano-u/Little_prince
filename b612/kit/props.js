import {T,group,turn,joint,tau,sides,PI,sin,cos,woods,stone,leaf,red,oak,rim,gold,light,pick,rand,cut,block,beam,cyl,rod,oval,gem,arc,paving,bend,disc,scallop,blade,tuft,stonelet,verge,ellipse} from './craft.js'
import {add} from './pack.js'
import {lantern,roof,wallRing} from './village.js'

function wheel(p,r,mill=false){
  const depth=mill?0.88:0.16
  for(const s of mill?sides:[1]){
    const g=group(p,0,0,mill?s*depth/2:0)
    for(let i=0;i<16;i++)arc(g,0,0,0,r*0.815,r,i*PI/8+0.009,(i+1)*PI/8-0.009,0.147,pick(woods),2)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      beam(g,[0,0,0],[0.866*r*sin(a),0.866*r*cos(a),0],r*0.108,0.119,woods[1])
      oval(g,0.91*r*sin(a),0.91*r*cos(a),0.084,r*0.024,r*0.024,0.024,rim,8)
    }
    cyl(g,0,0,0,0.21*r,0.231,woods[4],12).rotation.x=PI/2
    cyl(g,0,0,0,0.124*r,0.267,oak,12).rotation.x=PI/2
  }
  if(mill)for(let i=0;i<16;i++){
    const g=group(p)
    g.rotation.z=i*PI/8
    block(g,0,r*0.92,0,0.089,0.44,depth-0.11,pick(woods))
  }
}
function mill(p){
  const g=joint(p,'Rotor',0,1.55,0)
  wheel(g,1.33,true)
  cyl(g,0,0,0,0.147,2.24,woods[2]).rotation.x=PI/2
  for(const k of sides){
    for(let j=0;j<4;j++){
      const n=4-j,w=(1.44-j*0.262)/n
      for(let i=0;i<n;i++)paving(p,w*(i-n/2+0.5),0.174+0.348*j,0.781*k,w-0.008,0.343,0.33,pick(stone))
    }
    for(let j=0;j<2;j++)paving(p,(j-0.5)*0.48,1.524,k*0.781,0.345,0.32,0.33,stone[1])
    for(const s of sides){tuft(p,s*0.76,k*0.8);stonelet(p,s*0.95,k*0.7)}
  }
}
function cart(p,hay){
  const body=joint(p,'Wagon')
  for(let i=0;i<6;i++)block(body,0,0.683,(i-2.5)*0.203,2,0.106,0.2,pick(woods))
  for(const s of sides){
    for(let i=0;i<3;i++){
      block(body,0,0.815+i*0.216,s*0.63,2.04,0.209,0.092,pick(woods))
      block(body,s*0.942,0.815+i*0.216,0,0.097,0.209,1.19,pick(woods))
    }
    for(const k of sides){
      block(body,k*0.867,1.012,0.691*s,0.146,0.923,0.127,woods[3])
      for(const y of [0.8,1.26])oval(body,k*0.867,y,s*0.76,0.04,0.04,0.03,rim,9)
    }
    beam(body,[-0.71,0.75,s*0.406],[-2.54,0.53,s*0.366],0.104,0.145,woods[2])
    const w=joint(p,s===1?'WheelNear':'WheelFar',0.18,0.619,0.873*s)
    wheel(w,0.62)
  }
  cyl(body,-2.54,0.53,0,0.098,0.98,woods[4]).rotation.x=PI/2
  cyl(body,0.18,0.619,0,0.082,1.95,oak).rotation.x=PI/2
  if(hay){
    const b=joint(p,'Hay',0,1.25)
    for(let i=0;i<3;i++){
      block(b,(i-1)*0.56,0,0,0.554,1.01,1.01,'#e7a338',0.042)
      block(b,(i-1)*0.56,0,0,0.04,1.039,1.032,'#b47434')
    }
  }
}
function well(p){
  for(let i=0;i<4;i++)wallRing(p,0.803,0.14+i*0.28,0.274,14,i%2*PI/14,i===3?0.329:0.25)
  cyl(p,0,0.25,0,0.737,0.043,'#39656a',18)
  for(const k of sides)block(p,0.711*k,1.86,0,0.16,2.31,0.16,oak)
  block(p,0,2.63,0,1.7,0.18,0.15,oak)
  roof(p,2.36,1.69,2.25,0.788,3,5)
  const spindle=joint(p,'Winch',0,1.969)
  cyl(spindle,0,0,0,0.088,2,woods[1]).rotation.z=PI/2
  for(let i=-3;i<=3;i++)cyl(spindle,i*0.048,0,0,0.128,0.042,'#e1ac62').rotation.z=PI/2
  block(spindle,1,-0.17,0,0.079,0.422,0.078,oak)
  cyl(spindle,1.12,-0.34,0,0.058,0.29,woods[2]).rotation.z=PI/2
  const b=joint(p,'Bucket',0,1.041)
  cyl(b,0,0.21,0,0.181,0.367,woods[1],12,0.223)
  cyl(b,0,0.407,0,0.201,0.032,'#582e20')
  arc(b,0,0.403,0,0.185,0.208,0,PI,0.045,oak,12)
  rod(b,[0,0.6,0],[0,0.87,0],0.018,rim)
  for(const s of sides){tuft(p,s*0.737,0.681);stonelet(p,s*0.949,0.49)}
}
function post(p,x,z,h=1){
  block(p,x,h/2,z,0.141,h,0.141,pick(woods))
  block(p,x,h,z,0.174,0.08,0.174,woods[4])
}
function span(p,x,z,len){
  for(const y of [0.32,0.721])block(p,x+len/2,y,z,len,0.141,0.097,woods[2])
}
function fence(p,n){
  for(let i=0;i<=n;i++){
    post(p,(i-n/2)*1.5,0)
    if(i<n)span(p,(i-n/2)*1.5,0,1.5)
  }
}
function gate(p){
  for(const s of sides)post(p,s*0.884,0,1.328)
  const g=joint(p,'GateHinge',-0.78,0.142)
  for(let i=0;i<8;i++)block(g,0.097+i*0.195,0.432,0,0.186,0.89+0.208*sin(PI*(i+0.5)/8),0.104,pick(woods))
  for(const y of [0.157,0.764])block(g,0.781,y,0.084,1.56,0.12,0.089,woods[0])
  beam(g,[0.08,0.156,0.164],[1.46,0.78,0.164],0.105,0.073,woods[2])
}
function crate(p){
  block(p,0,0.44,0,0.84,0.84,0.84,woods[1])
  for(let i=0;i<4;i++){
    const g=turn(p,i*PI/2)
    for(const s of sides){
      block(g,0,0.44+s*0.39,0.45,0.96,0.096,0.075,woods[2])
      block(g,s*0.394,0.44,0.45,0.09,0.716,0.075,woods[3])
      beam(g,[0.318*s,0.119,0.443],[-0.318*s,0.76,0.443],0.084,0.05,woods[2])
    }
  }
  for(let i=-2;i<=2;i++)block(p,i*0.166,0.869,0,0.161,0.036,0.835,pick(woods))
}
function barrel(p){
  for(let i=0;i<14;i++){
    const g=turn(p,i*tau/14)
    const m=cut(g,[[-0.08,0],[-0.096,0.46],[-0.08,0.935],[0.08,0.935],[0.096,0.46],[0.08,0]],0.047,pick(woods),0,0,0.372)
    bend(m,(x,y,z)=>[x,y,z+0.072*sin(y*PI/0.935)])
  }
  for(const y of [0.162,0.77])cyl(p,0,y,0,0.445,0.065,'#88796c',14)
  cyl(p,0,0.46,0,0.36,0.911,woods[3],14)
  for(let i=-2;i<=2;i++)block(p,i*0.132,0.914,0,0.129,0.018,Math.sqrt(0.35**2-(i*0.132)**2)*2,pick(woods))
}
function bridge(p){
  const height=x=>0.17+0.65*(1-(x/2)**2)
  for(let i=0;i<14;i++){
    const x=-2+(i+0.5)*4/14
    const g=group(p,x,height(x),0)
    g.rotation.z=Math.atan(-0.325*x)
    block(g,0,-0.087,0,0.282*Math.hypot(1,0.325*x),0.175,1.72,stone[4])
  }
  for(const k of sides){
    for(let i=0;i<12;i++){
      const a=i*PI/12,b=(i+1)*PI/12
      const pts=[[1.59*cos(a),0.545*sin(a)-0.1],[1.59*cos(b),0.545*sin(b)-0.1],[2*cos(b),height(2*cos(b))-0.065],[2*cos(a),height(2*cos(a))-0.065]]
      cut(p,pts,0.239,pick(stone),0,0,k*0.749)
    }
    for(let i=-2;i<=2;i++){
      const x=i*0.92,y=height(x)
      block(p,x,y+0.275,k*0.761,0.119,0.58,0.127,woods[4])
      if(i<2)beam(p,[x,y+0.464,k*0.761],[x+0.92,height(x+0.92)+0.464,k*0.761],0.091,0.103,woods[2])
    }
  }
}
function garden(p){
  block(p,0,0.06,0,3.03,0.12,3.03,'#935c37')
  for(let i=0;i<4;i++){
    const g=turn(p,i*PI/2)
    for(let j=-1;j<1;j++){post(g,j*1.5,1.5,0.84);span(g,j*1.5,1.5,1.5)}
  }
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const g=group(p,i*0.856,0.12,j*0.826)
    if(i===0)cyl(g,0,0.087,0,0.09,0.217,'#f77a29',9,0.161)
    for(let k=0;k<8;k++)blade(g,k*2.4,0.23+rand()*0.167,i?0.154:0.064,0.23,pick(leaf))
    if(i)gem(g,0,0.325,0,0.199,0.152,0.199,'#b9bf51')
  }
}
export function props(){
  const make=(id,title,fn)=>add('村庄',id,title,fn)
  make('waterwheel','木水轮',mill)
  make('cart','两轮木车',p=>cart(p,false))
  make('haycart','干草车',p=>cart(p,true))
  make('well','井亭',well)
  make('bridge','石拱桥',bridge)
  make('garden','菜圃',garden)
  make('lamp','路灯',p=>{
    post(p,0,0,2.34)
    block(p,0.334,2.154,0,1.08,0.113,0.134,woods[0])
    beam(p,[0,1.721,0],[0.427,2.154,0],0.086,0.102,woods[2])
    lantern(p,0.737,1.637,0)
    tuft(p,-0.14,0.1,0.8)
  })
  make('sign','双向路标',p=>{
    post(p,0,0,1.652)
    for(const s of sides){
      const y=1.19+0.232*s
      cut(p,[[-0.61,-0.146],[0.495,-0.146],[0.709,0],[0.495,0.146],[-0.61,0.146]],0.101,s>0?woods[4]:woods[0],0,y,0.123).rotation.y=s>0?0:PI
      oval(p,0,y,0.18,0.035,0.035,0.042,oak)
    }
    tuft(p,0.21,0);stonelet(p,-0.195,0.08)
  })
  make('gate','庭院木门',gate)
  make('fence','双节木栅',p=>fence(p,2))
  make('fence-short','单节木栅',p=>fence(p,1))
  make('fence-corner','直角木栅',p=>{fence(p,1);const a=turn(p,PI/2,0.75);span(a,0,0,1.5);post(a,1.5,0)})
  make('post','栅栏立柱',p=>post(p,0,0))
  make('crate','木箱',crate)
  make('barrel','箍木桶',barrel)
  make('logs','柴堆',p=>{
    for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
      const x=(i-1+j*0.5)*0.314,y=0.154+j*0.271
      cyl(p,x,y,0,0.156,1.03,oak).rotation.x=PI/2
      for(const k of sides)oval(p,x,y,k*0.516,0.127,0.127,0.012,woods[4])
    }
  })
}
