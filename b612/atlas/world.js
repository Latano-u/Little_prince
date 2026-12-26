import {closedState,cross,corridor,openedHeight} from './folds.js'
import {ridge,ground,bank,pathDistance,bridge,footbridge,radial,R,shelfHeight,crescent} from './layout.js'
import {tuning} from './config.js'
const {collision:C,camera:cam}=tuning
const {abs,hypot,max,min,sin,cos}=Math
const decks=[{center:bridge,...C.stone},{center:footbridge,...C.wood,vertical:true}]
const deckHeight=(b,u)=>b.top-b.rise*(u/b.halfLength)**2

function shape(p){
  const {id,x,z,angle,scale:s,y}=p
  const [sx,sy,sz]=Array.isArray(s)?s:[s,s,s]
  const box=C.boxes[id],r=C.radii[id]??C.radii[id.split('-')[0]]
  if(!box&&!r)return
  const w=box?box[0]*sx:r*sx,d=box?box[1]*sz:w
  const height=box?box[2]*sy:id.startsWith('volcano')?2.18*sy:
    id==='lamp'?2.38*sy:id==='rose'?1.55*sy:2*w
  return {id,bud:p.bud,x,z,w,d,round:!box,c:cos(angle),s:sin(angle),top:y+height,
    soft:/^(tree|fir|bush|sapling|rose|lamp|sign|rock-|outcrop|lamb)/.test(id)}
}
function separation(o,x,z){
  const a=x-o.x,b=z-o.z
  if(o.round)return hypot(a,b)-o.w
  const u=max(0,abs(a*o.c-b*o.s)-o.w),v=max(0,abs(a*o.s+b*o.c)-o.d)
  return hypot(u,v)
}

export function makeWorld(layout,surface,state=closedState()){
  const objects=layout.map(shape).filter(Boolean)
  // One-unit spatial buckets feed manual sliding, A* and the swept camera probe.
  const bins=new Map(),key=(x,z)=>Math.floor(x)*128+Math.floor(z)
  for(const o of objects){
    const bound=hypot(o.w,o.d)+max(C.radius,cam.clearance+(o.soft?0:cam.edgeBlend))
    for(let x=Math.floor(o.x-bound);x<=o.x+bound;x++)
      for(let z=Math.floor(o.z-bound);z<=o.z+bound;z++){
        const k=key(x,z)
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push(o)
      }
  }
  function obstacle(x,z,pad){
    const bucket=bins.get(key(x,z))
    if(!bucket)return
    for(const o of bucket){
      if(!state.removed[o.bud]&&separation(o,x,z)<pad)return o.id
    }
  }
  function deck(x,z,extension=0){
    for(const b of decks){
      const dx=abs(x-b.center[0]),dz=abs(z-b.center[1])
      const u=b.vertical?dz:dx,v=b.vertical?dx:dz
      if(u<=b.halfLength+extension&&v<=b.halfWidth)return {b,u,v}
    }
  }
  function blocked(x,z){
    if(radial(x,z)>R-C.rimMargin-C.radius)return 'rim'
    if(ridge(x,z)<C.radius&&!(state.shortcut>=.98&&corridor(x,z)))return 'ridge'
    const fold=cross(x,z,state,C.radius)
    if(fold)return fold
    const hit=obstacle(x,z,C.radius)
    if(hit)return hit
    const crossing=deck(x,z)
    if(crossing&&crossing.v<=crossing.b.halfWidth-crossing.b.rail-C.radius)return
    for(const b of decks){
      const dx=abs(x-b.center[0]),dz=abs(z-b.center[1])
      const along=b.vertical?dz:dx,side=b.vertical?dx:dz
      if(hypot(max(0,along-b.halfLength),side-b.halfWidth)<C.radius+b.rail)return 'rail'
    }
    if(bank(x,z)<C.radius+C.bankMargin)return 'water'
  }
  function paving(x,z){
    const exact=surface?.(x,z)
    if(exact!=null)return exact
    const path=pathDistance(x,z)
    return ground(x,z)+0.048*min(1,max(0,0.5-path*8))
  }
  function height(x,z){
    // The walk surface spans the seams between individual stones and planks.
    // Join its ends to the approach without sampling a lower layer in a gap.
    const d=deck(x,z,C.approach)
    if(!d)return paving(x,z)
    const {b,u}=d
    if(u<=b.halfLength)return deckHeight(b,u)
    const t=(u-b.halfLength)/C.approach
    const end=deckHeight(b,b.halfLength)
    return end+(paving(x,z)-end)*t*t*(3-2*t)
  }
  function move(pos,dx,dz){
    const n=max(1,Math.ceil(hypot(dx,dz)/C.step))
    dx/=n;dz/=n
    let hit
    for(let i=0;i<n;i++){
      const x=pos.x+dx,z=pos.z+dz
      const reason=blocked(x,z)
      if(!reason){pos.x=x;pos.z=z;continue}
      hit=reason
      // Resolve only one axis when a diagonal would cross the boundary.
      const slideX=dx&&!blocked(x,pos.z),slideZ=dz&&!blocked(pos.x,z)
      if(slideX&&(!slideZ||abs(dx)>=abs(dz)))pos.x=x
      else if(slideZ)pos.z=z
    }
    pos.y=height(pos.x,pos.z)
    return hit
  }
  // Solve the minimum viewing angle along the horizontal ray. A rail passing
  // through the line of sight should raise the eye, never truncate its arm.
  function terrainPitch(origin,yaw,distance){
    const dx=sin(yaw),dz=cos(yaw)
    let slope=-Infinity
    for(let t=cam.probeStep;t<distance+cam.probeStep;t+=cam.probeStep){
      const s=min(t,distance),x=origin.x+dx*s,z=origin.z+dz*s
      if(radial(x,z)>R+0.6)break
      const surface=ground(x,z),lift=shelfHeight(x,z,.1)
      let floor=surface+(lift?lift+.17:.06)
      if(crescent(x,z)<.1&&!(state.shortcut>.95&&corridor(x,z)))
        floor=Math.max(floor,openedHeight(x,z,state.shortcut)+.17)
      if(cross(x,z,state))floor+=1.24
      for(const b of decks){
        const a=abs(x-b.center[0]),e=abs(z-b.center[1])
        const u=b.vertical?e:a,v=b.vertical?a:e
        const outside=max(0,u-b.halfLength)
        if(outside>1||v>b.halfWidth+1)continue
        const top=deckHeight(b,min(u,b.halfLength))-outside
        const rail=b.railHeight-max(0,abs(v-b.halfWidth)-b.rail)
        floor=max(floor,top+max(rail,-max(0,v-b.halfWidth)))
      }
      slope=max(slope,(floor+cam.clearance-origin.y)/s)
    }
    return Math.atan(slope)
  }
  // Ease in before a wall's edge crosses the camera ray. Only actual solid
  // contact inside the minimum arm length forces the camera above the wall.
  function castObstacles(origin,dir,distance,minArm){
    const step=cam.probeStep
    let limit=distance,hit
    for(let t=step;t<limit+step;t+=step){
      const s=min(t,distance),x=origin.x+dir.x*s,z=origin.z+dir.z*s
      const bucket=bins.get(key(x,z))
      if(!bucket)continue
      const y=origin.y+dir.y*s
      for(const o of bucket){
        // Small foreground objects use the screen-space fade in effects.js.
        if(o.soft)continue
        // Give the side of a wall more lead-in than the top of a low fence.
        const f=max((separation(o,x,z)-cam.clearance)/cam.edgeBlend,
          (y-o.top-cam.clearance)/cam.topBlend)
        if(f>=1)continue
        if(f<=0){
          hit=o.id
          let lo=t-step,hi=s
          for(let j=0;j<7;j++){
            const m=(lo+hi)/2
            if(origin.y+dir.y*m<=o.top+cam.clearance&&
              separation(o,origin.x+dir.x*m,origin.z+dir.z*m)<=cam.clearance)hi=m
            else lo=m
          }
          return {distance:min(limit,lo),hit}
        }
        if(s<minArm)continue
        const allowed=s+(distance-s)*f*f*(3-2*f)
        if(allowed<limit){limit=allowed;hit=o.id}
      }
    }
    return {distance:limit,hit}
  }
  return {state,blocked,height,move,terrainPitch,castObstacles}
}
