import * as T from 'three'
import {DefaultCameraPose as pose,GardenCameraPose as garden,GameplayCamera,tuning} from './config.js'

const c=tuning.camera
const {degToRad:rad,radToDeg:deg,clamp,lerp}=T.MathUtils
const damp=(k,dt)=>1-Math.exp(-k*dt)
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
const ease=t=>t*t*(3-2*t)
function direction(yaw,pitch){
  const v=Math.cos(pitch)
  return new T.Vector3(Math.sin(yaw)*v,Math.sin(pitch),Math.cos(yaw)*v)
}
function frame(eye,focus,fov,paper=0){
  const arm=eye.clone().sub(focus)
  return {focus,yaw:Math.atan2(arm.x,arm.z),pitch:Math.asin(arm.y/arm.length()),
    distance:arm.length(),fov,paper}
}
function blend(a,b,t,lift=0){
  return {focus:a.focus.clone().lerp(b.focus,t),yaw:a.yaw+delta(b.yaw-a.yaw)*t,
    wide:lerp(a.wide??0,b.wide??0,t),
    gameplay:lerp(a.gameplay??0,b.gameplay??0,t),
    pitch:Math.min(rad(89),lerp(a.pitch,b.pitch,t)+rad(lift)*Math.sin(Math.PI*t)),
    distance:lerp(a.distance,b.distance,t),fov:lerp(a.fov,b.fov,t),paper:lerp(a.paper,b.paper,t)}
}
export class CameraRig{
  constructor(actor,world){
    this.actor=actor
    this.world=world
    this.camera=new T.PerspectiveCamera(garden.fov,1,c.near,c.far)
    this.mode='play'
    // Calibrate once at spawn. The arm points to the hero for collision tests,
    // while the optical axis looks past their shoulder towards the garden.
    const eye=new T.Vector3(...garden.eye)
    const arm=frame(eye,new T.Vector3(...garden.anchor),garden.fov)
    const view=frame(eye,new T.Vector3(...garden.target),garden.fov)
    this.garden={yawOffset:arm.yaw-garden.heading,pitch:arm.pitch,distance:arm.distance,
      pan:view.yaw-arm.yaw,tilt:view.pitch-arm.pitch,depth:view.distance/arm.distance}
    this.follow=GameplayCamera.useOriginal?this.garden:{
      pitch:rad(GameplayCamera.pitch),
      distance:arm.distance*GameplayCamera.distanceScale,
      pan:0,tilt:rad(GameplayCamera.tilt),depth:1
    }
    this.aim=new T.Vector3()
    this.body=[]
    actor.root?.traverseVisible(mesh=>{
      if(mesh.isMesh&&!actor.ribbon.some(part=>part.geo===mesh.geometry))this.body.push(mesh)
    })
    this.viewProjection=new T.Matrix4()
    this.clip=new T.Matrix4()
    this.vertex=new T.Vector3()
    this.play=this.standard()
    this.desired=this.play.distance
    this.current=this.play
    this.transition=null
    this.inspect=null
    this.armLimit=Infinity
    this.lift=0
    this.verticalSpeed=0
    this.update(0)
  }
  pivot(){
    const focus=this.actor.pos.clone()
    focus.y+=this.actor.height*c.targetHeights
    return focus
  }
  get homeYaw(){return this.actor.yaw+this.garden.yawOffset}
  standard(){
    return {focus:this.pivot(),yaw:this.homeYaw,wide:1,paper:0,
      gameplay:this.follow===this.garden?0:1,
      pitch:this.follow.pitch,distance:this.follow.distance,fov:garden.fov}
  }
  get playing(){return this.mode==='play'}
  get orbit(){return this.playing?this.play:this.inspect}
  get switching(){return this.transition?.kind==='mode'}
  transitionTo(kind,seconds){
    this.transition={kind,from:this.current,time:0,seconds}
  }
  overview(eye,target,fov,map){
    this.transitionTo('mode',c.modeSeconds)
    this.mode=map?'map':'detail'
    this.inspect=frame(new T.Vector3(...eye),new T.Vector3(...target),fov,+map)
    this.desired=this.inspect.distance
  }
  enter(){
    if(this.playing)return
    this.transitionTo('mode',c.modeSeconds)
    this.mode='play'
    this.desired=this.play.distance
    this.play.focus=this.pivot()
    this.verticalSpeed=0
  }
  frameChapter(name){
    const shot=tuning.chapter[name]
    if(shot.seconds)this.transitionTo('watch',shot.seconds)
    this.play={...this.standard(),yaw:shot.yaw}
    if(shot.pitch!=null)this.play.pitch=rad(shot.pitch)
    this.desired=this.play.distance
    if(!shot.seconds)this.update(0)
  }
  reset(){
    this.transitionTo('reset',pose.resetSeconds)
    this.mode='play'
    // Lock the destination heading on keydown. Recomputing it as WASD turns
    // the actor would feed the changing camera angle back into the turn.
    this.play=this.standard()
    this.verticalSpeed=0
    this.desired=this.play.distance
    this.armLimit=Infinity
    this.lift=0
  }
  rotate(dx,dy){
    if(this.switching)return
    if(this.transition){
      // Interrupt the turn without baking a collision-shortened arm into play.
      this.play.yaw=this.current.yaw
      this.play.pitch=this.current.pitch
      this.transition=null
    }
    const o=this.orbit
    const [lo,hi]=this.playing?[c.minPitch,c.maxPitch]:c.overviewPitch
    o.yaw-=rad(dx*c.orbitDegreesPerPixel)
    o.pitch=clamp(o.pitch+rad(dy*c.orbitDegreesPerPixel),rad(lo),rad(hi))
  }
  zoom(delta){
    if(this.playing||this.switching)return
    const [lo,hi]=this.mode==='map'?[c.mapMin,c.mapMax]:[c.detailMin,c.detailMax]
    this.desired=clamp(this.desired*Math.exp(delta*c.wheelScale),lo,hi)
  }
  // Retract immediately, then gradually release the arm. If a wall leaves
  // less than a portrait's worth of space, raise the boom over the shoulder.
  safe(o,dt){
    const min=this.actor.height*c.minHeights
    const test=pitch=>this.world.castObstacles(o.focus,direction(o.yaw,pitch),o.distance,min)
    const floor=this.world.terrainPitch(o.focus,o.yaw,o.distance)
    let pitch=Math.max(o.pitch,floor),probe=test(pitch)
    this.hit=probe.hit??(floor>o.pitch?'ground':null)
    if(probe.distance<min){
      let high=rad(89),low=pitch
      for(let j=0;j<12;j++){
        const mid=(low+high)*0.5
        if(test(mid).distance>=min)high=mid
        else low=mid
      }
      pitch=high
    }
    this.lift=Math.max(pitch-o.pitch,this.lift*Math.exp(-c.recover*dt))
    if(this.lift<0.0001)this.lift=0
    pitch=Math.min(rad(89),o.pitch+this.lift)
    if(this.lift)probe=test(pitch)
    if(probe.hit)this.armLimit=Math.min(this.armLimit,probe.distance)
    if(this.armLimit<o.distance){
      this.armLimit=Math.min(probe.distance,lerp(this.armLimit,o.distance,damp(c.recover,dt)))
      if(!probe.hit&&o.distance-this.armLimit<0.003)this.armLimit=Infinity
    }else this.armLimit=Infinity
    return {...o,pitch,distance:Math.min(probe.distance,this.armLimit)}
  }
  resize(w,h){
    this.camera.aspect=w/h
    this.update(0)
  }
  // Shift the lens, not the orbit or movement heading. The trailing scarf
  // is animated independently and must not pull the body off centre.
  centerBody(weight){
    if(!weight||!this.body.length)return
    const {camera,viewProjection,clip,vertex}=this
    this.actor.root.updateWorldMatrix(true,true)
    viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    let left=Infinity,right=-Infinity
    for(const mesh of this.body){
      clip.multiplyMatrices(viewProjection,mesh.matrixWorld)
      const positions=mesh.geometry.attributes.position
      for(let i=0;i<positions.count;i++){
        const x=vertex.fromBufferAttribute(positions,i).applyMatrix4(clip).x
        left=Math.min(left,x)
        right=Math.max(right,x)
      }
    }
    // In a perspective projection element 8 is subtracted from NDC x.
    const shift=(left+right)/2-(2*GameplayCamera.bodyCenter-1)
    camera.projectionMatrix.elements[8]+=weight*shift
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  update(dt){
    const o=this.orbit,transition=this.transition
    if(this.playing){
      const pivot=this.pivot()
      // Critically damp only elevation. Horizontal input keeps its normal response.
      const k=c.heightResponse,decay=Math.exp(-k*dt),dy=o.focus.y-pivot.y
      const impulse=(this.verticalSpeed+k*dy)*dt
      this.verticalSpeed=(this.verticalSpeed-k*impulse)*decay
      o.focus=o.focus.clone().lerp(pivot,damp(c.follow,dt))
      o.focus.y=pivot.y+(dy+impulse)*decay
    }
    o.distance=lerp(o.distance,this.desired,damp(c.zoomDamping,dt))
    if(Math.abs(o.distance-this.desired)<0.0001)o.distance=this.desired
    const isMap=this.mode==='map'
    const scale=this.playing?1:Math.min(1,this.camera.aspect/(isMap?1:1.12))
    let out={...o,fov:deg(2*Math.atan(Math.tan(rad(o.fov/2))/scale))}
    this.hit=null
    if(this.playing&&(!transition||transition.kind==='mode'))out=this.safe(out,dt)
    if(transition){
      transition.time+=dt
      const t=Math.min(1,transition.time/transition.seconds)
      const lifting=transition.kind==='mode'
      out=blend(transition.from,out,ease(t),lifting?c.transitionLift:0)
      if(!lifting){
        if(t===1){this.lift=0;this.armLimit=Infinity}
        out=this.safe(out,dt)
      }
      if(t===1)this.transition=null
    }
    this.current=out
    const camera=this.camera
    camera.position.copy(out.focus).addScaledVector(direction(out.yaw,out.pitch),out.distance)
    // Ease the offset on narrow screens and when an obstacle shortens the arm.
    const mix=out.gameplay??0
    const offset=(out.wide??0)*Math.min(1,camera.aspect/garden.fullOffsetAspect)
      *Math.min(1,out.distance/lerp(this.garden.distance,this.follow.distance,mix))
    this.viewYaw=out.yaw+offset*lerp(this.garden.pan,this.follow.pan,mix)
    const sight=direction(this.viewYaw,out.pitch+offset*lerp(this.garden.tilt,this.follow.tilt,mix))
    const depth=lerp(this.garden.depth,this.follow.depth,mix)
    this.aim.copy(camera.position).addScaledVector(sight,-out.distance*lerp(1,depth,offset))
    camera.lookAt(this.aim)
    camera.fov=out.fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.centerBody(mix)
  }
}
