import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {planting} from './planting.js'
import {GameplayCamera,tuning} from './config.js'
import {trails,pathDistance,bank} from './layout.js'

for(const {id,x,z} of planting()){
  if(id!=='bridge')assert(bank(x,z)>0,id+' is in water')
  if(id!=='prince')assert(pathDistance(x,z)>=0,id+' is on the path')
}
for(const path of trails)for(const [x,z] of path)assert(bank(x,z)>0,'submerged trail')

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
try{
  const viewport={width:1280,height:720}
  const page=await browser.newPage({viewport})
  const errors=[]
  page.on('console',m=>{
    if(m.type()==='error')errors.push(m.text())
    if(m.type()==='error'||m.type()==='warning')console.log(m.text())
  })
  page.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  const dir=process.env.B612_CAPTURE_DIR||'review/play/'
  mkdirSync(dir,{recursive:true})
  // Legacy free-roam checks begin on a completed chapter.
  await page.addInitScript(()=>localStorage.setItem('B612.chapter01.v1',JSON.stringify({
    done:Array(7).fill(true),unlocked:true,pos:[-3,8.38],yaw:2.87
  })))
  await page.goto(pathToFileURL('dist/B612-Atlas.html').href+'?qa')
  await page.waitForSelector('[role=status]',{state:'detached',timeout:60000})
  const key=k=>page.keyboard.press(k)
  const shot=name=>page.screenshot({path:dir+name+'.png'})
  const wait=fn=>page.waitForFunction(fn,null,{timeout:15000})
  const ready=()=>wait(()=>!window.atlasQA.rig.transition)
  const state=()=>page.evaluate(()=>{
    const {actor:a,rig:r,world,mask}=window.atlasQA
    return {x:a.pos.x,y:a.pos.y,z:a.pos.z,height:a.height,angle:a.yaw,anim:a.state,
      phase:a.phase,breath:a.torso.position.y,scarf:a.scarf.rotation.z,step:a.legs[0].rotation.x,
      hit:a.hit,blocked:world.blocked(a.pos.x,a.pos.z),path:a.path.length,
      focus:r.current.focus.toArray(),camera:r.camera.position.toArray(),mode:r.mode,
      yaw:r.play.yaw,pitch:r.current.pitch*180/Math.PI,ratio:r.current.distance/a.height,desired:r.desired,
      fov:r.camera.fov,occluder:r.hit,mask:mask.value.w,clock:a.clock}
  })
  const near=(actual,expected,tol=0.003)=>assert(Math.abs(actual-expected)<tol,actual+' expected '+expected)
  const {yawOffset,distance,pitch}=await page.evaluate(()=>{
    const {garden,follow}=window.atlasQA.rig
    return {yawOffset:garden.yawOffset,distance:follow.distance,pitch:follow.pitch*180/Math.PI}
  })
  function standard(s){
    near(s.fov,36.1);near(s.pitch,pitch);near(s.ratio*s.height,distance);near(s.yaw-s.angle,yawOffset)
    near(s.desired,distance)
  }
  async function drag(x,y,button='right'){
    await page.mouse.move(220,240)
    await page.mouse.down({button})
    await page.mouse.move(220+x,240+y,{steps:6})
    await page.mouse.up({button})
  }
  // Place at a known fixture between tests. Movement and orbit use DOM events.
  async function place(x,z,yaw=Math.PI){
    await page.evaluate(([x,z,yaw])=>{
      const {actor:a,rig:r,world:w}=window.atlasQA
      if(w.blocked(x,z))throw new Error('Invalid start '+w.blocked(x,z))
      a.stop()
      a.pos.set(x,w.height(x,z),z)
      a.yaw=yaw
      r.play=r.standard()
      r.lift=0;r.armLimit=Infinity
      r.desired=r.play.distance
      r.update(0)
    },[x,z,yaw])
    await page.waitForTimeout(330)
  }
  await page.setViewportSize({width:1672,height:941})
  await key('h')
  await wait(()=>Math.abs(window.atlasQA.rig.camera.aspect-1672/941)<0.00001)
  async function followShot(){
    const s=await state()
    assert.equal(s.mode,'play')
    near(s.fov,36.1)
    const original=GameplayCamera.useOriginal
    const length=Math.hypot(...s.camera.map((v,i)=>v-s.focus[i]))
    near(length,Math.hypot(.6,1.183,6.49)*(original?1:GameplayCamera.distanceScale))
    if(!original)near(s.pitch,GameplayCamera.pitch)
    const hero=await page.evaluate(()=>window.atlasQA.project(-3,8.38))
    near(hero[0]/1672,original ? .37 : .5,.01)
    near(hero[1]/941,original ? .73 : .75,.02)
  }
  await followShot()
  await shot('garden-play')
  // Replay the same routes at 60 Hz against the actual rendered meshes.
  // A separate rig keeps the live player's inputs and orbit untouched.
  const traces=await page.evaluate(speed=>{
    const {actor,world,rig}=window.atlasQA
    return [
      ['stone',-1.5,1.96,4.9,0],['wood',-3,8.22,0,3.1],
      ['path',-3.15,8.95,0,-5],['north',3.26,-0.2,0,-4]
    ].map(([name,x,z,dx,dz])=>{
      const avatar={pos:actor.pos.clone(),height:actor.height,yaw:actor.yaw}
      const follow=new rig.constructor(avatar,world)
      follow.resize(innerWidth,innerHeight)
      const frames=Math.ceil(Math.hypot(dx,dz)*60/speed)
      let last=0,velocity=0,maxChange=0,maxZoom=0,maxPitch=0,maxStep=0
      const eye=follow.camera.position.clone()
      for(let i=-30;i<=frames;i++){
        const t=Math.max(0,i)/frames,u=x+dx*t,v=z+dz*t
        avatar.pos.set(u,world.height(u,v),v)
        if(i===-30)follow.play.focus=follow.pivot()
        follow.update(1/60)
        const y=follow.current.focus.y
        if(i>0){
          maxChange=Math.max(maxChange,Math.abs(y-last-velocity))
          maxZoom=Math.max(maxZoom,Math.abs(follow.current.distance-follow.desired))
          maxPitch=Math.max(maxPitch,Math.abs(follow.current.pitch-follow.play.pitch))
          maxStep=Math.max(maxStep,follow.camera.position.distanceTo(eye))
        }
        eye.copy(follow.camera.position)
        velocity=y-last
        last=y
      }
      return {name,maxChange,maxZoom,maxPitch,maxStep}
    })
  },tuning.motion.speed)
  console.log('Camera stability',traces)
  for(const trace of traces){
    assert(trace.maxChange<0.003,trace.name+' abrupt vertical acceleration')
    assert(trace.maxStep<0.25,trace.name+' camera position jumped')
    if(trace.name==='stone'||trace.name==='wood'){
      near(trace.maxZoom,0)
      near(trace.maxPitch,0)
    }
  }
  await drag(210,40)
  await page.mouse.wheel(0,-320)
  await page.waitForTimeout(250)
  near((await state()).desired,distance)
  await key('r');await ready()
  await followShot()
  await key('v');await ready()
  const map=await state()
  await page.mouse.wheel(0,-320)
  await page.waitForFunction(d=>window.atlasQA.rig.current.distance<d-.1,map.desired,{timeout:5000})
  await key('v');await ready()
  await followShot()
  // Orbit remains independent of the fixed play distance.
  const start=await state()
  await drag(680,26);await drag(680,-26)
  assert(Math.abs((await state()).yaw-start.yaw)>2*Math.PI)
  await page.mouse.wheel(0,1700)
  await page.waitForTimeout(250)
  near((await state()).desired,distance)
  await key('r');await ready()
  await followShot()
  await page.keyboard.down('a')
  // Stay inside the bridge rail clearance during the turn.
  await wait(()=>window.atlasQA.actor.pos.x< -3.28)
  await page.keyboard.up('a')
  const side=await state()
  assert(Math.abs(side.angle-start.angle)>1)
  await wait(()=>window.atlasQA.actor.state==='Idle')
  await page.waitForTimeout(800)
  near((await state()).yaw,start.yaw)
  near((await state()).pitch,start.pitch)
  await place(3.3,-2.08,-Math.PI/2)
  const obstructed=await state()
  assert.equal(obstructed.occluder,'cottage')
  assert(obstructed.ratio<start.ratio||obstructed.pitch>start.pitch)
  await shot('wide-wall')
  await page.mouse.wheel(0,-1100)
  near((await state()).desired,distance)
  // Look along the clear bank, past the corral fence.
  await drag(1010,0)
  await wait(()=>!window.atlasQA.rig.hit&&window.atlasQA.rig.lift<.001)
  await wait(()=>Math.abs(window.atlasQA.rig.current.distance-window.atlasQA.rig.desired)<.001)
  const clear=await state()
  near(clear.pitch,start.pitch,.06)
  near(clear.ratio,start.ratio)
  assert(Math.abs(clear.yaw-obstructed.yaw)>1.9)
  await shot('wide-clear')
  console.log('Fixed distance, map zoom, orbit, strafe, collision and recovery OK')
  await place(-3,8.38,2.87)
  await page.keyboard.down('w')
  await wait(()=>window.atlasQA.actor.pos.z<7.68)
  const heading=await page.evaluate(()=>{
    const {rig}=window.atlasQA
    const target=rig.homeYaw
    rig.reset()
    return target
  })
  await ready()
  await page.keyboard.up('w')
  await wait(()=>window.atlasQA.rig.camera.position.z<14.6)
  near((await state()).yaw,heading)
  near((await state()).fov,36.1)
  await place(-3,8.38,2.87)
  await key('h')
  await page.setViewportSize(viewport)
  await key('c');await ready()
  const initial=await state()
  standard(initial)
  await shot('play')
  await page.waitForTimeout(460)
  const idle=await state()
  assert.equal(idle.anim,'Idle')
  assert.notEqual(initial.breath,idle.breath)
  assert.notEqual(initial.scarf,idle.scarf)
  await page.keyboard.down('a')
  await wait(()=>window.atlasQA.actor.walk>0.4)
  const moving=await state()
  // Continue along the bridge so the rail cannot stop the stride mid-cycle.
  await page.keyboard.up('a')
  await page.keyboard.down('w')
  await wait(()=>Math.abs(window.atlasQA.actor.legs[0].rotation.x)>0.31)
  await shot('walk')
  await page.keyboard.up('w')
  assert.equal(moving.anim,'Walk')
  assert(moving.x<initial.x&&moving.phase>0)
  near(initial.yaw,moving.yaw)
  assert(Math.abs(moving.angle-initial.angle)>0.1)
  await wait(()=>window.atlasQA.actor.state==='Idle')
  await place(-3,8.38,2.87)
  await drag(680,55)
  const turned=await state()
  assert(Math.abs(turned.yaw-initial.yaw)>3)
  assert(turned.pitch>initial.pitch+14)
  await drag(680,-55)
  assert(Math.abs((await state()).yaw-initial.yaw)>2*Math.PI)
  await key('r')
  await ready()
  standard(await state())
  await drag(-135,31)
  const saved=await state()
  await key('v');await ready()
  await key('v');await ready()
  const restored=await state()
  near(saved.yaw,restored.yaw);near(saved.pitch,restored.pitch)
  await key('r');await ready()
  for(const delta of [-1400,1800]){
    await page.mouse.wheel(0,delta)
    await page.waitForTimeout(400)
    standard(await state())
  }
  await drag(154,37)
  await page.evaluate(()=>{
    const {rig:r}=window.atlasQA
    window.resetSamples=[]
    const record=()=>{
      if(r.transition)window.resetSamples.push([r.transition.time,r.camera.fov,r.current.pitch])
      if(!window.resetSamples.length||r.transition)requestAnimationFrame(record)
    }
    requestAnimationFrame(record)
  })
  await page.mouse.dblclick(600,370,{button:'middle',delay:35})
  await wait(()=>window.resetSamples.length>0)
  await ready()
  standard(await state())
  const samples=await page.evaluate(()=>window.resetSamples)
  assert(samples.at(-1)[0]<0.601&&samples.length>=2)
  console.log('middle reset samples',samples.length,samples[0][0],samples.at(-1)[0])
  await shot('reset')
  await key('v')
  await wait(()=>window.atlasQA.rig.switching&&window.atlasQA.rig.current.paper>0.05)
  await shot('switch')
  await ready()
  assert.equal((await state()).mode,'map')
  await key('m')
  await page.waitForSelector('#pins button',{state:'visible'})
  await shot('overview')
  await page.keyboard.down('w');await page.waitForTimeout(240);await page.keyboard.up('w')
  near((await state()).z,initial.z)
  for(const name of ['石拱桥','南岸木桥']){
    await page.getByRole('button',{name,exact:true}).click()
    await ready()
    assert.equal(await page.locator('h1').textContent(),name)
    await key('m');await ready()
  }
  await key('v');await ready()
  standard(await state())
  const [cx,cy]=await page.evaluate(()=>window.atlasQA.project(-3,7.03))
  await page.mouse.click(cx,cy)
  await wait(()=>window.atlasQA.actor.path.length>0)
  await shot('auto')
  await wait(()=>!window.atlasQA.actor.path.length)
  const arrived=await state()
  near(arrived.x,-3,0.08);near(arrived.z,7.03,0.08)
  await place(-3,8.38,2.87)
  await page.mouse.click(cx,cy)
  await page.keyboard.down('s')
  await wait(()=>!window.atlasQA.actor.path.length&&window.atlasQA.actor.pos.z>8.48)
  await page.keyboard.up('s')
  await place(3.3,-2.08,-Math.PI/2)
  const wall=await state()
  console.log('camera against cottage',wall)
  assert.equal(wall.occluder,'cottage')
  assert(wall.pitch>pitch||wall.ratio<initial.ratio)
  await shot('wall')
  await drag(1010,0)
  await wait(()=>!window.atlasQA.rig.hit&&window.atlasQA.rig.current.pitch<0.36)
  await shot('clear')
  await place(-3,8.99,Math.PI)
  await drag(0,-152)
  assert.equal((await state()).occluder,'ground')
  // Point the free-orbit camera along the route, accounting for the garden yaw.
  const east=-Math.PI/2-yawOffset
  await place(-3.11,5.53,east)
  await page.keyboard.down('w')
  await wait(()=>window.atlasQA.actor.hit==='rose')
  await page.keyboard.up('w')
  assert(!(await state()).blocked)
  await place(-1.43,1.96,east)
  await page.keyboard.down('w')
  await wait(()=>window.atlasQA.actor.pos.x>0.55)
  await page.keyboard.up('w')
  const onBridge=await state()
  console.log('bridge',onBridge)
  assert(onBridge.y>0.4)
  await shot('bridge')
  await page.keyboard.down('d')
  await wait(()=>window.atlasQA.actor.hit==='rail')
  await page.keyboard.up('d')
  assert(!(await state()).blocked)
  await place(-3,8.32,Math.PI-yawOffset)
  await page.keyboard.down('w')
  await wait(()=>window.atlasQA.actor.pos.z>11.83)
  await page.keyboard.up('w')
  assert(!(await state()).blocked)
  await shot('wood')
  await place(-1.5,1.96,east)
  await drag(0,50)
  // Project only after the previous obstacle lift has settled.
  await wait(()=>window.atlasQA.rig.lift===0)
  const [u,v]=await page.evaluate(()=>window.atlasQA.project(3.4,1.96))
  await page.mouse.click(u,v)
  await wait(()=>window.atlasQA.actor.path.length>0)
  await wait(()=>!window.atlasQA.actor.path.length)
  near((await state()).x,3.4,0.09)
  await place(-3,8.38,2.87)
  await key('v');await page.waitForTimeout(180);await key('v');await ready()
  assert.equal((await state()).mode,'play')
  standard(await state())
  await place(-3,8.38,2.87)
  await page.setViewportSize({width:390,height:844})
  await shot('phone')
  await key('m');await ready();await shot('phone-map')
  assert.deepEqual(errors,[])
  console.log('Verified in Edge',browser.version())
}finally{await browser.close()}
