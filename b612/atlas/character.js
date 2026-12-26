import * as T from 'three'
import {navigatorFor} from './navigation.js'
import {tuning} from './config.js'

const m=tuning.motion
const up=new T.Vector3(0,1,0)
const angleDelta=a=>Math.atan2(Math.sin(a),Math.cos(a))
const damp=(rate,dt)=>1-Math.exp(-rate*dt)
export class Character {
  constructor(model,spawn,world){
    this.root=model
    this.world=world
    this.plan=navigatorFor(world)
    model.scale.setScalar(spawn.scale)
    this.height=new T.Box3().setFromObject(model,true).getSize(new T.Vector3()).y
    this.pos=model.position.set(spawn.x,world.height(spawn.x,spawn.z),spawn.z)
    this.yaw=spawn.angle
    this.path=[]
    this.clock=this.phase=this.walk=0
    const joint=name=>model.getObjectByName(name)
    this.legs=['Leg_L','Leg_R'].map(joint)
    this.arms=['Arm_L','Arm_R'].map(joint)
    this.torso=joint('Torso')
    this.head=joint('Head')
    this.scarf=joint('ScarfTail')
    this.scarf.position.set(0.09,0.043,-0.223)
    this.scarf.scale.set(1.22,1.2,1)
    this.ribbon=[]
    this.scarf.traverse(node=>{
      if(!node.isMesh)return
      const pos=node.geometry.attributes.position
      pos.setUsage(T.DynamicDrawUsage)
      this.ribbon.push({geo:node.geometry,pos,rest:pos.clone()})
    })
    this.sole=new T.Vector3()
    this.pose()
  }
  goTo(goal){
    this.path=this.plan(this.pos,goal)
    return this.path.length>0
  }
  stop(){this.path=[]}
  step(dt,axes,azimuth,playing){
    const p=this.pos,manual=playing&&(axes.x||axes.z)
    if(manual)this.stop()
    let x=0,z=0
    if(manual){
      const c=Math.cos(azimuth),s=Math.sin(azimuth)
      x=c*axes.x+s*axes.z
      z=-s*axes.x+c*axes.z
    }else if(playing&&this.path.length){
      x=this.path[0].x-p.x;z=this.path[0].z-p.z
    }
    const len=Math.hypot(x,z),speed=m.speed*dt
    let moved=0
    this.hit=null
    if(len>1e-7){
      const scale=(manual?speed:Math.min(speed,len))/len
      const oldX=p.x,oldZ=p.z
      this.hit=this.world.move(p,x*scale,z*scale)??null
      moved=Math.hypot(p.x-oldX,p.z-oldZ)
      const facing=moved>1e-6?Math.atan2(p.x-oldX,p.z-oldZ):Math.atan2(x,z)
      this.yaw+=angleDelta(facing-this.yaw)*damp(m.turnRate,dt)
      if(!manual&&moved<1e-7)this.stop()
    }
    if(playing&&this.path.length&&Math.hypot(p.x-this.path[0].x,p.z-this.path[0].z)<1e-5)this.path.shift()
    this.phase+=2*Math.PI*moved/m.stride
    this.clock+=dt
    this.walk+=((moved>1e-6?1:0)-this.walk)*damp(m.blendRate,dt)
  }
  pose(dt=0){
    const {pos:p,world,walk:w,phase:t,clock}=this
    const h=world.height,a=0.095
    const normal=new T.Vector3(h(p.x-a,p.z)-h(p.x+a,p.z),2*a,h(p.x,p.z-a)-h(p.x,p.z+a)).normalize()
    if(!this.normal)this.normal=normal
    else this.normal.lerp(normal,damp(m.leanResponse,dt)).normalize()
    this.root.quaternion.setFromUnitVectors(up,up.clone().lerp(this.normal,m.lean).normalize())
      .multiply(new T.Quaternion().setFromAxisAngle(up,this.yaw))
    const step=Math.sin(t)*w,breath=Math.sin(clock*m.breathHz*Math.PI*2)
    this.legs.forEach((leg,i)=>{
      const side=i===0?1:-1
      leg.rotation.x=step*side*m.legSwing
      const lift=Math.max(0,-side*Math.cos(t))*w
      leg.position.y=0.66
      // Use both heel and toe to keep the rigid shoe outside the uphill face.
      leg.updateWorldMatrix(true,false)
      let correction=-Infinity
      for(const z of [-0.105,0.21]){
        const foot=this.sole.set(0,-0.66,z).applyMatrix4(leg.matrixWorld)
        correction=Math.max(correction,h(foot.x,foot.z)-foot.y)
      }
      leg.position.y+=T.MathUtils.clamp(correction/this.root.scale.y,-m.soleCorrection,m.soleCorrection)+m.footLift*lift
      this.arms[i].rotation.x=-step*side*m.armSwing
    })
    this.torso.position.y=0.563+breath*m.breath*(1-0.6*w)+0.025*w*Math.cos(t*2)
    this.torso.rotation.set(0.08*w,0.064*step,-0.038*step)
    this.head.rotation.set(0.021*breath-0.037*w,0.045*Math.sin(clock*0.92),0.029*step)
    const wind=clock*2*Math.PI*m.windHz
    this.scarf.rotation.set(0.1*Math.sin(wind*0.7),-2.96+0.55*w+m.flutter*Math.sin(wind*0.56),
      m.flutter*(Math.sin(wind)+0.31*Math.sin(wind*2.3))+0.08*step)
    // Propagate the ripple away from the knot. Always sample the original fold.
    for(const {geo,pos,rest} of this.ribbon){
      for(let i=0;i<pos.count;i++){
        const s=T.MathUtils.clamp(-rest.getX(i)/1.23,0,1)
        const wave=wind-4.8*s
        const amplitude=m.scarfWave*(1+w*0.48)*s*s
        pos.setY(i,rest.getY(i)+amplitude*Math.sin(wave))
        pos.setZ(i,rest.getZ(i)+amplitude*Math.cos(wave*1.28))
      }
      pos.needsUpdate=true
      geo.computeVertexNormals()
    }
    const seated=this.seated||0
    this.torso.position.y-=.49*seated
    this.legs.forEach(leg=>{
      leg.rotation.x=T.MathUtils.lerp(leg.rotation.x,-1.28,seated)
      leg.position.y=T.MathUtils.lerp(leg.position.y,.26,seated)
    })
    this.state=w>0.1?'Walk':'Idle'
  }
}
