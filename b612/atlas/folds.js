import {spine,crest,ground,cx,cz,R} from './layout.js'

// Each cross-section is shared by the cardstock, walking and sight probes.
export const cuts=[
  {key:'pasture',a:[2.49,1.3],b:[2.49,2.62],opening:[1.3,2.62]},
  {key:'roots',a:[cx-R,4.47],b:[-5.37,4.47],opening:[-11.16,-6.77]},
  {key:'wind',a:[-1.78,cz-R],b:[-1.78,-9.65],opening:[-15.49,-11.28]}
]
export function closedState(){
  return {roots:0,wind:0,shortcut:0,pasture:0,removed:[false,false,false],revision:0}
}
export const corridor=(x,z)=>x> -4.35&&z>5.9
export function openedHeight(x,z,t){
  const south=Math.min(1,Math.max(0,(z-4.1)/1.72))
  const y=crest(x,z)
  const end=ground(x,z)+(.86+.15*Math.cos(x*2))*(1-south)-south*.16
  return y+t*(end-y)
}
export function cross(x,z,state,pad=0){
  for(const {key,a,b,opening} of cuts){
    const h=a[1]===b[1],v=h?x:z
    if(Math.abs(h?z-a[1]:x-a[0])>.21+pad||v<(h?a[0]:a[1])||v>(h?b[0]:b[1]))continue
    if(v<opening[0]+pad||v>opening[1]-pad||state[key]<.98)return key
  }
}
export function spineRows(){
  return spine.map(([x,z,r],i)=>{
    const [a,b]=spine[Math.max(0,i-1)],[u,v]=spine[Math.min(spine.length-1,i+1)]
    const d=Math.hypot(u-a,v-b)
    return {x,z,y:crest(x,z),nx:(v-b)*r/d,nz:(a-u)*r/d,base:ground(x,z)}
  })
}
