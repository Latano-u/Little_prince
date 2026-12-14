import {T,group,turn,joint,tau,sides,PI,sin,cos,woods,stone,leaf,red,oak,rim,gold,light,pick,rand,cut,block,beam,cyl,rod,oval,gem,arc,paving,bend,disc,scallop,blade,tuft,stonelet,verge,ellipse} from './craft.js'
import {add} from './pack.js'

const colors=[leaf,['#b57a2d','#d49a32','#efba3e','#ffcd51'],['#cc6228','#e17e2e','#f4a337','#bf4c22'],['#ab3023','#db4534','#f37136','#d1533f']]
function crown(p,x,y,z,r,palette){
  const g=group(p,x,y,z)
  g.scale.setScalar(r)
  gem(g,0,0.094,0,0.595,0.381,0.595,palette[0],1)
  for(let j=0;j<3;j++){
    const n=[11,8,4][j]
    for(let i=0;i<n;i++){
      const axis=turn(g,(i+j*0.517)*tau/n)
      const v=scallop(axis,0,0.028+j*0.24,0.826-j*0.211,0.393+0.072*rand(),pick(palette),5)
      v.rotation.x=-0.45-j*0.348+rand()*0.194
      v.rotateZ(rand()*0.87)
      bend(v,(a,b,c)=>[a,b,c-0.43*a*a-0.22*b*b])
    }
  }
  scallop(g,0,0.587,0,0.343,palette[2]).rotation.x=-1.55
}
function tree(p,palette,stage=3){
  const g=group(p)
  g.scale.setScalar([0.19,0.45,0.714,1][stage])
  rod(g,[0,0,0],[-0.097,1.19,0.068],stage===3?0.48:0.35,woods[0],0.268,10)
  rod(g,[-0.097,1.144,0.068],[0.046,2.575,0],0.273,woods[0],0.141)
  for(let i=0;i<7;i++){
    const r=turn(g,i*tau/7)
    cut(r,[[0,0],[0.884,0],[0.69,0.106],[0.431,0.449],[0.227,1.206],[0.032,1.321]],0.155,pick(woods))
    if(i%2===0&&stage!==1){
      rod(r,[0,1.17+i*0.076,0],[0.887,2.12,0],0.197,woods[0],0.113)
      rod(r,[0.716,1.971,0],[1.32,2.424,0.174],0.119,woods[1],0.051)
      crown(r,1.07,2.557,0,0.922,palette)
    }
  }
  crown(g,0,3.011,0,stage===1?1.75:1.38,palette)
  verge(g,0.804,5)
}
function pine(p,s){
  const g=group(p)
  g.scale.setScalar(s)
  cyl(g,0,0.931,0,0.158,1.862,oak,10,0.084)
  for(let j=0;j<4;j++){
    const y=0.56+j*0.595,r=1.12-j*0.172
    cyl(g,0,y+0.474,0,r*0.825,1.041,'#455637',12,0.084)
    for(let i=0;i<10;i++){
      const a=turn(g,(i+j*0.5)*tau/10)
      const w=r*0.356
      const m=cut(a,[[-w,0.179],[-w*0.434,0.081],[0,0],[w*0.672,0.087],[w,0.202],[0.031,1.212],[-0.031,1.212]],0.032,['#456337','#516534','#687a39','#778743'][j],0,y)
      bend(m,(x,u,z)=>[x,u,z+r*(1-u/1.259)**2*0.38+r*(1-u/1.259)*0.62])
    }
  }
}
export function flowers(p,x,z,s,c,count=5,y=0){
  const g=group(p,x,y,z)
  g.scale.setScalar(s)
  for(let j=0;j<count;j++){
    const a=j*2.4,b=0.25*Math.sqrt(j/count),h=0.359+rand()*0.22
    const pos=[b*sin(a),h,b*cos(a)]
    rod(g,[0,0,0],pos,0.014,'#697039')
    const d=group(g,...pos)
    d.rotation.x=-0.508-rand()*0.43
    d.rotation.y=rand()*1.39-0.62
    scallop(d,0,0,0,0.131,c,6)
    oval(d,0,0,0.018,0.041,0.041,0.027,gold)
    blade(g,a,0.227,0.07,0.253,pick(leaf))
  }
}
function star(p){
  rod(p,[0,0,0],[0,0.69,0],0.023,leaf[3])
  for(let i=0;i<3;i++)blade(turn(p,i*2.4,0,0.09*i),0,0.217,0.089,0.258,pick(leaf))
  const f=group(p,0,0.685)
  f.rotation.x=-0.581
  for(let i=0;i<5;i++)cut(f,[[-0.049,0],[-0.081,0.134],[0,0.278],[0.078,0.123],[0.036,0]],0.026,'#ffda72').rotation.z=i*tau/5
  gem(f,0,0,0.034,0.071,0.071,0.048,'#ef8832')
}
export function rock(p,x,z,s=1,y=0){
  const m=gem(p,x,y+0.216*s,z,0.611*s,0.439*s,0.517*s,pick(stone),0)
  bend(m,(u,v,w)=>[u,Math.max(-0.493,v+0.216*u),w])
  m.rotation.y=rand()*tau
}
function reeds(p){
  tuft(p,0,0,1.413)
  for(let i=-1;i<=1;i++){
    const y=0.982+rand()*0.274
    rod(p,[0,0,0],[0.264*i,y,0],0.014,leaf[0])
    gem(p,0.264*i,y,0,0.055,0.148,0.055,'#c38531').rotation.z=-0.231*i
  }
}
export function nature(){
  const make=(id,name,fn)=>add('植被',id,name,fn)
  make('sprout','猴面包树 · 幼苗',p=>{
    cyl(p,0,0.23,0,0.035,0.46,woods[2],7,0.026)
    for(const k of sides)blade(group(p,0,0.392),k*PI/2,0.232,0.102,0.207,leaf[k+1])
  })
  make('sapling','猴面包树 · 小树',p=>tree(p,leaf,1))
  make('young-tree','猴面包树 · 中树',p=>tree(p,leaf,2))
  for(const [i,title] of ['绿','金','橙','红'].entries()){
    const suffix=['green','gold','amber','red'][i]
    make('tree-'+suffix,'猴面包树 · '+title,p=>tree(p,colors[i]))
    if(i!==1)make('bush-'+suffix,'灌木 · '+title,p=>crown(p,0,0.272,0,0.946,colors[i]))
  }
  make('fir','冷杉',p=>pine(p,1))
  make('fir-small','小冷杉',p=>pine(p,0.55))
  make('grass','草丛',p=>tuft(p,0,0,1.314))
  make('reed','香蒲',reeds)
  make('daisy','白雏菊',p=>flowers(p,0,0,1,'#fff4dc'))
  make('poppy','红花丛',p=>flowers(p,0,0,1,'#e84136',7))
  make('sun-drop','黄花丛',p=>flowers(p,0,0,1,'#ffb12d'))
  make('lavender','薰衣草',p=>{
    for(let i=-1;i<=1;i++){
      rod(p,[0,0,0],[0.187*i,0.738,0],0.013,leaf[3])
      for(let j=0;j<5;j++)gem(p,0.188*i,0.517+0.064*j,0,0.07-0.006*j,0.064,0.06,j%2?'#8c61a8':'#ad79be')
    }
    tuft(p,0,0,0.686)
  })
  make('starflower','星星花',star)
  for(const [i,s] of [0.38,0.79,1.33].entries())make('rock-'+(1+i),'岩石 · '+['小','中','大'][i],p=>rock(p,0,0,s))
  make('outcrop','岩石组',p=>{rock(p,0,0,1.2);rock(p,0.612,0.246,0.65);rock(p,-0.523,0.384,0.483);tuft(p,0.154,0.495)})
  make('flower-rock','花岩',p=>{rock(p,0,0);flowers(p,0,0,0.964,'#ff633e',5,0.48);tuft(p,0.357,0.24)})
  make('wildflowers','花草地毯',p=>{
    disc(p,0.799,0.019,leaf[0])
    for(let i=0;i<3;i++)flowers(p,0.425*sin(i*2.1),0.425*cos(i*2.1),0.757,i?'#fff4dd':'#dc4038',4)
    tuft(p,0,0,0.98)
  })
}
