import {T,group,turn,joint,tau,sides,PI,sin,cos,woods,stone,leaf,red,oak,rim,gold,light,pick,rand,cut,block,beam,cyl,rod,oval,gem,arc,paving,bend,disc,scallop,blade,tuft,stonelet,verge,ellipse} from './craft.js'
import {add} from './pack.js'

// Timber frame and dressed masonry
export function wallRing(p,r,y,h,n,phase=0,depth=0.27,colors=stone){
  for(let i=0;i<n;i++){
    const g=turn(p,i*tau/n+phase)
    const w=2*(r+depth/2)*Math.tan(PI/n)
    paving(g,0,y,r,w-0.014,h,depth,pick(colors))
  }
}
function archDoor(p,x,y,z,r,h,archedStone=false){
  const g=group(p,x,y,z),straight=h-r
  const profile=[[-r,0],[r,0]]
  for(let i=0;i<=14;i++)profile.push([cos(PI*i/14)*r,straight+r*sin(PI*i/14)])
  cut(g,profile,0.08,'#512d20')
  const frame=archedStone?'#d6b394':'#9f6037'
  for(const k of sides){
    for(let i=0;i<3;i++)paving(g,k*(r+0.079),(i+0.5)*straight/3,0.033,0.16,straight/3,0.18,frame)
  }
  for(let i=0;i<9;i++)arc(g,0,straight,0.035,r+0.004,r+(i===4?0.2:0.16),i*PI/9+0.008,(i+1)*PI/9-0.008,0.17,frame,2)
  const door=joint(g,'Door',-r,0,0.05)
  for(let i=0;i<8;i++){
    const a=r*i/4+0.009,b=r*(i+1)/4-0.009
    const top=u=>straight+Math.sqrt(Math.max(0,r*r-(u-r)**2))-0.023
    cut(door,[[a,0.015],[b,0.015],[b,top(b)],[a,top(a)]],0.049,pick(woods))
  }
  cyl(door,1.55*r,h*0.42,0.06,0.058,0.07,'#67402b').rotation.x=PI/2
  for(let i=0;i<2;i++)arc(door,1.55*r,h*0.42-0.06,0.11,0.061,0.086,i*PI,(i+1)*PI,0.023,gold,8)
}
function windowFrame(g,x,y,z,shutters=false){
  const win=group(g,x,y,z)
  block(win,0,0,0,0.78,0.78,0.065,oak)
  for(const k of sides){
    for(const j of sides)block(win,0.176*k,0.175*j,0.04,0.302,0.301,0.036,light)
    block(win,0,k*0.405,0.04,0.94,0.1,0.17,pick(woods))
    if(shutters){
      for(let i=0;i<3;i++)block(win,k*(0.445+i*0.09),0,0.036,0.089,0.71,0.07,'#77814a')
      for(const j of sides)block(win,k*0.53,j*0.21,0.085,0.306,0.058,0.045,'#a29857')
    }
  }
  block(win,0,0,0.069,0.049,0.71,0.039,oak)
  block(win,0,0,0.069,0.71,0.049,0.039,oak)
}
export function roof(p,width,depth,base,rise,rows,cols){
  const slope=Math.atan2(rise,width/2),len=Math.hypot(rise,width/2)
  for(const s of sides){
    const g=group(p,0,base+rise,0)
    g.rotation.z=-s*slope
    block(g,s*len/2,0,0,len,0.1,depth,oak)
    const lift=0.104+(rows-1)*0.032
    cut(g,[[0,0],[s*len,0],[s*len,0.121],[0,lift]],depth-0.023,woods[0])
    const a=len/rows,w=depth/cols
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const size=a*1.17, x=w*0.493
      const tile=cut(g,[[-x,0],[x,0],[x,size*0.86],[x*0.68,size*0.96],[x*0.08,size+rand()*0.027],[-x*0.77,size*0.958],[-x,size*0.83]],0.061,pick(red),i*a*s,0.106+(rows-1-i)*0.032,(j+0.5)*w-depth/2,0.005)
      
      
      // local +Y is the downhill direction, +X follows the ridge
      tile.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
        new T.Vector3(0,0,s),new T.Vector3(s,0,0),new T.Vector3(0,1,0)))
      tile.rotateX(0.058)
    }
  }
  for(let i=0;i<cols;i++)arc(p,0,base+rise+0.18,(i+0.5)*depth/cols-depth/2,0.098,0.178,0.14,PI-0.14,depth/cols-0.008,pick(red),5)
}
export function lantern(p,x,y,z){
  const g=group(p,x,y,z)
  cyl(g,0,0,0,0.149,0.38,light,4,0.2).rotation.y=PI/4
  for(const k of sides)for(const j of sides)
    rod(g,[0.106*k,-0.2,0.106*j],[0.145*k,0.2,0.145*j],0.016,'#573122')
  cyl(g,0,0.266,0,0.268,0.145,'#643822',4,0.055).rotation.y=PI/4
  cyl(g,0,-0.211,0,0.181,0.05,'#563525',4).rotation.y=PI/4
  rod(g,[0,0.32,0],[0,0.5,0],0.024,oak)
}
function cottage(p,large){
  const w=large?4.54:3.94,d=large?3.88:3.39,h=large?2.94:2.42,H=large?2.44:1.61,z=d/2
  const body=joint(p,'Frame')
  cut(body,[[-w/2,0],[w/2,0],[w/2,h],[0,h+H],[-w/2,h]],d,'#f8d498')
  for(let i=0;i<4;i++){
    const wall=turn(body,i*PI/2),half=i%2?z:w/2,offset=i%2?w/2:z
    for(let row=0;row<3;row++){
      const n=(i%2?6:8)+row%2
      for(let j=0;j<n;j++)paving(wall,((j+0.5)/n*2-1)*half,0.133+row*0.26,offset+0.022,2*half/n-0.01,0.25,0.134,pick(stone))
    }
    for(const k of sides){
      block(wall,k*(half-0.057),(h+0.75)/2,offset,0.167,h-0.75,0.19,oak)
      beam(wall,[k*(half-0.12),h-0.63,offset+0.06],[k*(half-0.7),h-0.04,offset+0.06],0.115,0.106,pick(woods))
    }
    block(wall,0,h-0.035,offset,2*half+0.12,0.18,0.21,oak)
    if(i%2===0){
      block(wall,0,h+H/2,offset+0.04,0.14,H,0.145,oak)
      for(const k of sides){
        beam(wall,[k*half,h,offset+0.07],[0,h+H,offset+0.07],0.17,0.19,pick(woods))
        beam(wall,[k*0.11,h,offset+0.047],[k*0.86,h+H*0.56,offset+0.047],0.117,0.115,pick(woods))
      }
      if(large)windowFrame(wall,0,h+0.75,offset+0.155,true)
    }
    if(i!==2||large){
      if(!i||large)for(const k of sides)windowFrame(wall,k*half*0.62,large?1.68:1.45,offset+0.042,large&&i!==0)
      else windowFrame(wall,0,1.48,offset+0.04)
    }
  }
  archDoor(p,0,large?0.42:0.15,z+0.085,0.48,1.87)
  const lid=joint(p,'Roof')
  roof(lid,w+0.81,d+0.85,h-0.28,H+0.38,large?7:5,large?11:9)
  const chimney=joint(p,'Chimney',-w*0.26,h+H*0.42,-0.74)
  for(let i=0;i<(large?10:8);i++){
    const a=turn(chimney,i*PI/2)
    for(const k of sides)block(a,0.156*k,0.12+i*0.245,0,0.306,0.242,0.61,pick(stone),0.021)
  }
  const cy=(large?10:8)*0.245
  block(chimney,0,cy,0,0.77,0.16,0.77,'#e3bd98')
  block(chimney,0,cy+0.081,0,0.49,0.02,0.49,'#492f2a')
  if(large){
    const porch=joint(p,'Porch',0,0,z+0.62)
    block(porch,0,0.206,0,3.5,0.41,1.23,woods[1])
    for(const k of sides){
      block(porch,k*1.55,1.37,0.38,0.145,2.02,0.16,oak)
      for(let j=0;j<4;j++)block(porch,k*(0.87+j*0.226),0.74,0.42,0.088,0.66,0.087,woods[2])
      block(porch,k*1.24,1.08,0.42,0.98,0.094,0.12,woods[3])
    }
    block(porch,0,2.3,0.38,3.44,0.15,0.17,oak)
    roof(porch,3.81,1.64,2.13,0.89,4,4)
    lantern(porch,0.91,1.79,0.3)
    for(let i=0;i<3;i++)block(porch,0,0.065*(3-i),0.78+i*0.263,1.59,0.13*(3-i),0.263,woods[4])
  }else block(p,0,0.071,z+0.31,1.33,0.142,0.56,stone[1])
  for(let i=0;i<9;i++) {
    const a=0.53+i*0.657
    const x=(w/2+0.14)*Math.sign(sin(a))*Math.min(1,Math.abs(sin(a))*1.5),v=(z+0.14)*Math.sign(cos(a))*Math.min(1,Math.abs(cos(a))*1.5)
    if(v>0&&Math.abs(x)<1.1)continue
    tuft(p,x,v,0.92);stonelet(p,x+0.17,v,1.17)
  }
}
function tower(p,flag){
  const base=joint(p,'Masonry')
  cyl(base,0,1.93,0,1.48,3.86,'#816d60',32,1.17)
  for(let i=0;i<11;i++)wallRing(base,1.46-i*0.031,0.179+i*0.354,0.347,18,i%2*PI/18,0.27)
  archDoor(p,0,0.23,1.612,0.441,1.55,true)
  for(let i=0;i<2;i++)block(p,0,0.056*(2-i),1.9+i*0.36,1.51,0.112*(2-i),0.4,stone[1])
  for(let i=0;i<4;i++){
    const g=turn(base,i*PI/2,0,2.4)
    const pts=[[-0.18,0],[0.18,0],[0.18,0.46],[0.14,0.6],[0,0.74],[-0.14,0.6],[-0.18,0.46]]
    cut(g,pts.map(([x,y])=>[x*1.61,y*1.21]),0.16,'#d9ba96',0,0,1.406)
    cut(g,pts,0.036,i===0?light:'#554339',0,0.06,1.495)
    block(g,0,0.055,1.44,0.66,0.089,0.29,stone[4])
  }
  for(let i=0;i<12;i++){
    const g=turn(base,i*tau/12)
    cut(g,[[-0.23,0],[0.23,0],[0.23,0.36],[-0.23,0.36]],0.17,stone[2],0,3.64,1.36).rotation.x=0.49
    block(g,0,4.318,1.45,0.41,0.37,0.364,stone[4])
  }
  cyl(base,0,4,0,1.61,0.29,'#d2b799',36)
  wallRing(base,1.43,4.02,0.265,24,0,0.41,[stone[4],stone[1]])
  const roofNode=joint(p,'Spire',0,4.12)
  cyl(roofNode,0,1.03,0,1.35,2.06,oak,18,0.04)
  for(let j=0;j<5;j++){
    const n=18-2*j,r=1.42-0.274*j
    for(let i=0;i<n;i++){
      const g=turn(roofNode,(i+j*0.41)*tau/n),w=Math.tan(PI/n)*r
      cut(g,[[-w,0.07],[0,0],[w,0.07],[w*0.68,0.65],[-w*0.68,0.65]],0.054,pick(red),0,j*0.409,r).rotation.x=-0.617
    }
  }
  cyl(roofNode,0,2.19,0,0.274,0.292,'#d96545',8,0.028)
  if(flag){
    cyl(p,0,6.65,0,0.038,0.86,oak)
    gem(p,0,7.1,0,0.084,0.084,0.084,gold)
    bend(cut(p,[[0,0],[0.26,0.065],[0.6,-0.03],[1,0.01],[0.79,0.21],[1,0.39],[0.6,0.36],[0.26,0.46],[0,0.4]],0.025,gold,0,6.6), (x,y,z)=>[x,y,z+0.135*sin(x*6)])
  }
  verge(p,1.766,11)
}
export function village(){
  add('建筑','cottage','红瓦小屋',p=>cottage(p,false))
  add('建筑','lodge','花廊山舍',p=>cottage(p,true))
  add('建筑','tower','圆石塔',p=>tower(p,false))
  add('建筑','watchtower','金旗瞭望塔',p=>tower(p,true))
}
