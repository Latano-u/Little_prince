import assert from 'node:assert/strict'
import {Vector3,Group,Mesh,BoxGeometry,Raycaster,MeshBasicMaterial,DoubleSide} from 'three'
import {planting} from './planting.js'
import {prince,bridge,footbridge,rose} from './layout.js'
import {paperPasses} from './relief.js'
import {makeWorld} from './world.js'
import {Character} from './character.js'
import {CameraRig} from './camera.js'
import {GameplayCamera,depthOfField,tuning} from './config.js'
import {sampleSurface} from './surface.js'

import {walk,lookouts} from './greybox.mjs'
const layout=planting(),world=makeWorld(layout)
walk(layout)
// Cast against actual paper geometry, including its cut silhouettes. Ignore
// other props so this reports even potential glimpses between leaves.
{
  const slope=new Group(),stock=new MeshBasicMaterial({side:DoubleSide}),ray=new Raycaster()
  paperPasses(slope,()=>stock)
  slope.updateMatrixWorld()
  const flower=new Vector3(rose[0],1.28,rose[1])
  for(const [x,z] of lookouts){
    const eye=new CameraRig({pos:new Vector3(x,world.height(x,z),z),height:1.233,yaw:Math.PI},world)
    eye.resize(1600,900)
    const seen=[]
    for(const pitch of [-32,8,20,45,65,85])for(const d of [2.47,4.9,eye.follow.distance,6.61])for(let yaw=0;yaw<360;yaw+=10){
      eye.lift=0;eye.armLimit=Infinity
      Object.assign(eye.play,{yaw:yaw*Math.PI/180,pitch:pitch*Math.PI/180,distance:d})
      eye.desired=d;eye.update(1)
      const from=eye.camera.position,screen=flower.clone().project(eye.camera)
      if(Math.max(Math.abs(screen.x),Math.abs(screen.y),Math.abs(screen.z))>1)continue
      ray.set(from,flower.clone().sub(from).normalize())
      ray.far=from.distanceTo(flower)
      if(!ray.intersectObject(slope,true).length){
        if(!GameplayCamera.useOriginal)assert.notEqual(d,eye.follow.distance,'rose visible at gameplay distance '+[x,z,pitch,yaw])
        seen.push(pitch)
      }
    }
    assert(!seen.some(angle=>angle<=20),'early rose reveal '+[x,z])
    if(seen.length)console.log('Potential high-angle glimpses',x,z,seen)
  }
}
Object.assign(world.state,{roots:1,wind:1,shortcut:1,pasture:1,removed:[true,true,true]})
const check=(a,b,eps=1e-5)=>assert(Math.abs(a-b)<eps,a+' vs '+b)
const loc=(x,z)=>new Vector3(x,world.height(x,z),z)
const dummy=new Group()
for(const name of ['Head','Leg_L','Leg_R','Arm_L','Arm_R','ScarfTail','Torso']){
  const g=new Group();g.name=name;dummy.add(g)
}
dummy.add(new Mesh(new BoxGeometry(0.5,2.2024,0.5)))
const actor=new Character(dummy,layout.find(p=>p.id==='prince'),world)
const still={x:0,z:0}
assert.equal(world.blocked(-1.68,6.2),'rose','Include the broad lip at the foot of the flower bed')
for(const [x,z,name] of [[-1.68,5.14,'rose'],[5.5,-2.08,'cottage'],[6.87,-6.66,'lodge'],
  [1.52,4.42,'water'],[0,13,'rim'],[4.25,1.68,'gate'],[7,0.4,'fence'],[-18.03,-7.65,'volcano-smoke'],
  [-5.68,11.06,'tree-gold'],[-3+0.6,9.68,'rail'],[0.87,2.5,'rail']]){
  assert.equal(world.blocked(x,z),name)
}
for(const [start,delta,hit] of [[[-3.08,5.14],[1.23,0],'rose'],[[3.3,-2.08],[4,0],'cottage'],
  [[-14.83,-7.65],[-4,0],'volcano-smoke'],[bridge,[0,2],'rail'],[footbridge,[2,0],'rail'],
  [[-3,12],[0,2],'rim']]){
  const p=loc(...start)
  assert.equal(world.move(p,...delta),hit,hit+' tunnelling')
  assert(!world.blocked(p.x,p.z))
}
const slab=new Mesh(new BoxGeometry(2,0.3,1))
slab.position.set(1,2,0);slab.rotation.z=0.2;slab.updateMatrixWorld()
const sample=sampleSurface([slab])
check(sample(1,0),2+0.15/Math.cos(0.2))
assert.equal(sample(4,0),undefined)
// A lower triangle in a plank seam or a higher rail must not move the walker.
for(const [center,profile,vertical] of [[bridge,tuning.collision.stone,false],[footbridge,tuning.collision.wood,true]]){
  const seams=makeWorld([],x=>Math.sin(x*500)>0?-0.4:1.4)
  for(let i=-100;i<=100;i++){
    const u=profile.halfLength*i/100
    const y=seams.height(center[0]+(vertical?0:u),center[1]+(vertical?u:0))
    check(y,profile.top-profile.rise*(i/100)**2)
  }
}
for(const [x,z] of [[3.4,1.96],[-3,12],[4.2,5.81],[-7.36,3.18]]){
  actor.pos.copy(loc(...prince))
  assert(actor.goTo({x,z}))
  let highest=-Infinity
  for(let j=0;actor.path.length&&j<2000;j++){
    actor.step(1/90,still,0,true)
    const p=actor.pos
    assert(!world.blocked(p.x,p.z))
    highest=Math.max(highest,p.y)
  }
  check(actor.pos.x,x);check(actor.pos.z,z)
  if(x===3.4)assert(highest>0.52)
  console.log('arrived',x,z,'peak Y',highest)
}
assert(!actor.goTo({x:1.52,z:4.42}))
actor.pos.copy(loc(...prince));actor.yaw=2.87
const rig=new CameraRig(actor,world)
rig.resize(1672,941)
const checkFollow=()=>{
  check(rig.camera.fov,36.1)
  const base=Math.hypot(.6,1.183,6.49)
  check(rig.garden.distance,base)
  if(GameplayCamera.useOriginal){
    check(rig.camera.position.distanceTo(rig.pivot().add(new Vector3(.6,1.183,6.49))),0)
    check(rig.aim.distanceTo(rig.pivot().add(new Vector3(1.03,.173,-.52))),0)
    return
  }
  check(rig.camera.position.distanceTo(rig.pivot()),base*GameplayCamera.distanceScale)
  check(rig.current.pitch,GameplayCamera.pitch*Math.PI/180)
  const aim=rig.camera.getWorldDirection(new Vector3())
  check(-Math.asin(aim.y),(GameplayCamera.pitch+GameplayCamera.tilt)*Math.PI/180)
  check(rig.current.gameplay,1)
  assert(depthOfField(0,1,1).maxBlur<depthOfField(0,1,0).maxBlur)
}
checkFollow()
const locked=rig.follow.distance
rig.frameChapter('opening')
check(rig.current.distance,locked)
check(rig.play.pitch,rig.follow.pitch)
rig.frameChapter('sunset')
rig.update(.2)
rig.zoom(-5000)
assert.equal(rig.transition.kind,'watch')
check(rig.desired,locked)
rig.rotate(12,0)
assert(!rig.transition)
check(rig.play.distance,locked)
rig.reset();rig.update(.6)
checkFollow()
rig.zoom(-5000);check(rig.desired,locked)
rig.zoom(5000);check(rig.desired,locked)
rig.rotate(360/tuning.camera.orbitDegreesPerPixel,0)
check(rig.play.yaw,rig.homeYaw-2*Math.PI)
rig.rotate(300,60)
rig.reset()
rig.update(0.3);assert(rig.transition)
rig.zoom(5000);assert.equal(rig.transition.kind,'reset')
rig.update(0.3);assert(!rig.transition)
checkFollow()
check(rig.current.yaw,rig.homeYaw)
rig.overview([0,32,16],[0,0,0],40,true)
rig.update(1)
rig.zoom(-5000);check(rig.desired,tuning.camera.mapMin)
rig.zoom(5000);check(rig.desired,tuning.camera.mapMax)
rig.enter();rig.update(1)
checkFollow()
actor.pos.copy(loc(3.3,-2.08))
rig.play.focus=rig.pivot()
rig.play.yaw=Math.PI/2
rig.update(1/60)
assert.equal(rig.hit,'cottage')
assert(rig.current.pitch>rig.play.pitch||rig.current.distance<rig.desired)
rig.zoom(5000);check(rig.desired,locked)
rig.play.yaw=0
for(let i=0;i<180;i++)rig.update(1/60)
check(rig.current.pitch,rig.play.pitch,0.001)
check(rig.current.distance,rig.desired,0.001)
console.log('Controller, collisions, both crossings, orbit and reset OK')
// Repeated substeps must never jump through a narrow rail, the coast or a building.
for(const [x,z] of [prince,bridge,footbridge,[3.3,-2.08],[-14.83,-7.65]]){
  for(let i=0;i<32;i++){
    const p=loc(x,z)
    const a=2*Math.PI*i/32
    world.move(p,Math.sin(a)*7,Math.cos(a)*7)
    assert(!world.blocked(p.x,p.z))
    assert(Number.isFinite(p.y))
  }
}
console.log('160 long collision probes OK')
