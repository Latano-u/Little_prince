import * as T from 'three'
import { group, ellipse, tau } from '../src/geometry.js'
import { rng } from '../vendor/paperkit-3d.js'
export { T, group, ellipse, tau }
export const sides=[-1,1], {sin,cos,PI}=Math
export const woods=['#a15a34','#b47042','#bf814d','#9b5532','#cc8a54']
export const stone=['#ac9082','#bfab93','#a99289','#a58c7b','#d3b798']
export const leaf=['#879040','#a6a848','#bfc057','#6f8037','#c5b54b']
export const red=['#bd4534','#cb5139','#ac3e32','#d65e45','#c44b3d']
export const oak='#874529',rim='#f1b877',gold='#f9b847',light='!#ffcc5e'
export let rand
export function seed(s){rand=rng(s)}
export const pick=a=>a[Math.floor(rand()*a.length)]
export function joint(p,name,x=0,y=0,z=0){
  const g=group(p,x,y,z)
  g.name=name
  return g
}
export function turn(p,a,x=0,y=0,z=0){
  const g=group(p,x,y,z)
  g.rotation.y=a
  return g
}
export function solid(p,geo,c,x=0,y=0,z=0){
  const m=new T.Mesh(geo,null)
  m.userData.ink=c
  p.add(m)
  m.position.set(x,y,z)
  return m
}
// Polygon bevels catch the light along the fibres. Points lie in local XY.
export function cut(p,pts,d,c,x=0,y=0,z=0,b=0.006) {
  b=Math.min(b,d*0.23)
  const shape=new T.Shape(pts.map(v=>new T.Vector2(...v)))
  const geo=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelEnabled:b>0,bevelSegments:1,bevelThickness:b,bevelSize:b})
  geo.translate(0,0,b-d/2)
  return solid(p,geo,c,x,y,z)
}
export function block(p,x,y,z,w,h,d,c,b=0.01){
  b=Math.min(w*0.15,h*0.15,b,d*0.2)
  const a=w/2-b,f=h/2-b
  return cut(p,[[-a,-f],[a,-f],[a,f],[-a,f]],d,c,x,y,z,b)
}
export function cyl(p,x,y,z,r,h,c,n=12,top=r){
  return solid(p,new T.CylinderGeometry(top,r,h,n),c,x,y,z)
}
export function beam(p,a,b,w,d,c){
  const u=new T.Vector3(...a), v=new T.Vector3(...b), mid=u.clone().lerp(v,0.5)
  const m=block(p,...mid.toArray(),w,u.distanceTo(v),d,c)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize())
  return m
}
export function rod(p,a,b,r,c,top=r,n=9){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,0.5)
  const m=cyl(p,...mid.toArray(),r,u.distanceTo(v),c,n,top)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize())
  return m
}
export function oval(p,x,y,z,a,b,d,c,n=12){
  return cut(p,ellipse(a,b,n),d,c,x,y,z,0.002)
}
export function gem(p,x,y,z,a,b,d,c,detail=0){
  const m=solid(p,new T.DodecahedronGeometry(1,detail),c,x,y,z)
  m.scale.set(a,b,d)
  return m
}
export function arc(p,x,y,z,r,R,start,end,d,c,n=6){
  const pts=[]
  for(const rad of [R,r])for(let i=0;i<=n;i++){
    const a=start+(end-start)*(rad===R?i/n:1-i/n)
    pts.push([rad*cos(a),rad*sin(a)])
  }
  return cut(p,pts,d,c,x,y,z,0.004)
}
export function paving(p,x,y,z,w,h,d,c){
  const a=w/2-0.009,b=h/2-0.009
  const f=()=>0.04+0.23*rand()
  return cut(p,[[-a,-b*(1-f())],[-a*(1-f()),-b],[a*(1-f()),-b],[a,-b*(1-f())],[a,b*(1-f())],[a*(1-f()),b],[-a*(1-f()),b],[-a,b*(1-f())]],d,c,x,y,z,0.009)
}
// Bend the entire layered cross-section, including the cut wall.
export function bend(m,fn){
  const v=m.geometry.attributes.position
  for(let i=0;i<v.count;i++)v.setXYZ(i,...fn(v.getX(i),v.getY(i),v.getZ(i)))
  return m
}
export function disc(p,r,y,c,h=0.04){
  return cut(p,ellipse(r,r,26).map(([x,v])=>{const a=0.93+rand()*0.07;return [x*a,v*a]}),h,c,0,y,0).rotation.x=-PI/2
}
export function scallop(p,x,y,z,s,c,petals=6){
  const pts=ellipse(1,1,petals*4).map(([u,v],i)=>{
    const r=s*([0.68,0.93,1,0.94][i%4]+rand()*0.06)
    return [u*r,v*r]
  })
  return cut(p,pts,0.016,c,x,y,z,petals===5?0:0.002)
}
export function blade(p,a,len,w,out,c){
  const g=turn(p,a)
  const m=cut(g,[[0,0],[w*0.58,len*0.21],[w,len*0.53],[w*0.7,len*0.8],[0,len],[-w*0.73,len*0.81],[-w,len*0.48],[-w*0.45,len*0.19]],0.014,c,0,0,0,0.002)
  return bend(m,(x,y,z)=>[x,y,z+out*(y/len)**2-0.33*Math.abs(x)])
}
export function tuft(p,x,z,s=1,y=0){
  const g=group(p,x,y,z)
  g.scale.setScalar(s)
  for(let i=0;i<8;i++)blade(g,i*2.4,0.19+rand()*0.28,0.045+rand()*0.04,0.1+rand()*0.26,pick(leaf))
}
export function stonelet(p,x,z,s=1,y=0){
  const m=gem(p,x,y+0.08*s,z,0.22*s,0.15*s,0.18*s,pick(stone))
  m.rotation.set(rand()*0.4,rand()*4,rand()*0.3)
}
export function verge(p,r,count=7){
  for(let i=0;i<count;i++){
    const a=i*tau/count+0.13
    tuft(p,r*sin(a),r*cos(a),0.48+0.52*rand())
    stonelet(p,r*sin(a+0.19),r*cos(a+0.19),0.46+rand()*0.6)
  }
}
