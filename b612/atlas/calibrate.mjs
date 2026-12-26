import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {GameplayCamera} from './config.js'
import {chapterConfig} from './chapter.js'

const directory=process.env.B612_CALIBRATION_DIR||'review/center83/'
const fixture={pos:[-7.59,3.2],yaw:3.08,done:Array(7).fill(true),unlocked:true}
mkdirSync(directory,{recursive:true})

// Only run in the test browser. Project the actual animated GLB positions,
// retaining both a tight screen box and a conservative 8-corner world box.
function measure(){
  const {actor,rig}=window.atlasQA
  const {root}=actor,{camera}=rig
  root.updateMatrixWorld(true)
  const point=actor.pos.clone()
  const low=point.clone().setScalar(Infinity),high=point.clone().setScalar(-Infinity)
  const box=()=>({left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity})
  const all=box(),body=box(),envelope=box()
  function grow(b,p){
    const x=50*(1+p.x),y=50*(1-p.y)
    b.left=Math.min(b.left,x); b.right=Math.max(b.right,x)
    b.top=Math.min(b.top,y); b.bottom=Math.max(b.bottom,y)
  }
  root.traverseVisible(o=>{
    if(!o.isMesh)return
    const tail=actor.ribbon.some(item=>item.geo===o.geometry)
    for(let i=0;i<o.geometry.attributes.position.count;i++){
      o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld)
      low.min(point);high.max(point)
      point.project(camera)
      grow(all,point)
      if(!tail)grow(body,point)
    }
  })
  for(const x of [low.x,high.x])for(const y of [low.y,high.y])for(const z of [low.z,high.z]){
    grow(envelope,point.set(x,y,z).project(camera))
  }
  const stats=b=>({...b,height:b.bottom-b.top,center:(b.left+b.right)/2})
  return {position:actor.pos.toArray(),heading:actor.yaw,time:actor.clock,
    viewport:[innerWidth*devicePixelRatio,innerHeight*devicePixelRatio],
    fov:camera.fov,distance:rig.current.distance,armPitch:rig.current.pitch*180/Math.PI,
    opticalPitch:Math.asin(camera.getWorldDirection(point).y)*-180/Math.PI,
    hit:rig.hit,mode:rig.mode,animation:actor.state,yaw:rig.play.yaw,
    full:stats(all),body:stats(body),worldBox:stats(envelope)}
}

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1692,height:930},deviceScaleFactor:1.5})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[chapterConfig.saveKey,fixture])
  // The same frame of idle breathing and scarf motion in each capture.
  const epoch=new Date('2026-01-01T12:00:00Z')
  await page.clock.install({time:epoch})
  await page.clock.pauseAt(new Date(+epoch+1000))
  async function load(){
    await page.goto(pathToFileURL('dist/B612-Atlas.html').href+'?qa')
    await page.waitForFunction(()=>window.atlasQA,null,{polling:100,timeout:60000})
  }
  let baseline
  async function shot(scale){
    const name=scale===1?'before':'distance-'+Math.round(100*scale)
    const row=await page.evaluate(measure)
    assert.deepEqual(row.viewport,[2538,1395])
    assert.equal(row.hit,null)
    assert.equal(row.heading,fixture.yaw)
    assert(Math.abs(row.fov-36.1)<1e-6)
    if(scale===1)baseline=row
    assert.deepEqual(row.position,baseline.position)
    assert.equal(row.time,baseline.time)
    assert(Math.abs(row.distance/baseline.distance-scale)<1e-6)
    if(!GameplayCamera.useOriginal&&scale===GameplayCamera.distanceScale){
      for(const b of [row.full,row.body,row.worldBox]){
        assert(b.height>=34&&b.height<=37,'height '+b.height)
        assert(b.bottom>=73&&b.bottom<=77,'bottom '+b.bottom)
      }
      assert(Math.abs(row.body.center-50)<1e-6,'body center '+row.body.center)
    }
    await page.screenshot({path:directory+name+'.png',timeout:20000})
    writeFileSync(directory+name+'.json',JSON.stringify(row,null,2)+'\n')
    console.log(name,{height:row.full.height,center:row.full.center,feet:row.full.bottom,bodyCenter:row.body.center})
  }
  // End on the shipping profile so motion tests use the actual gameplay rig.
  const scales=GameplayCamera.useOriginal?[1]:[1,.85,.79,GameplayCamera.distanceScale]
  for(const scale of scales){
    await load()
    // Use the unmodified shipping rig for the active profile.
    if(!GameplayCamera.useOriginal&&scale!==GameplayCamera.distanceScale){
      await page.evaluate(f=>{
        const r=window.atlasQA.rig
        if(f===1)r.follow=r.garden
        else r.follow.distance=r.garden.distance*f
      },scale)
    }
    await page.keyboard.press('r')
    for(let i=0;i<12;i++)await page.clock.fastForward(100)
    await shot(scale)
  }
  if(!GameplayCamera.useOriginal){
    assert.equal(GameplayCamera.distanceScale,.83)
    const samples=[]
    async function verify(action){
      let row=await page.evaluate(measure)
      // On leaving a crater the collision flag clears before the damped
      // arm has extended. Check the recovery as well as the final distance.
      const target=baseline.distance*GameplayCamera.distanceScale
      if(action==='orbit'&&samples.at(-1)?.hit&&!row.hit){
        for(let i=0;i<12&&row.distance<target-1e-6;i++){
          const before=row.distance
          await page.clock.fastForward(100)
          row=await page.evaluate(measure)
          assert(!row.hit&&row.distance>before&&row.distance<=target+1e-6,'orbit recovery')
          assert(Math.abs(row.body.center-50)<1e-6,'recovery center')
        }
      }
      const {body,animation,distance,hit,yaw}=row
      assert(Math.abs(body.center-50)<1e-6,action+' center '+body.center)
      if(!hit)assert(Math.abs(distance/baseline.distance-.83)<1e-6,action+' distance '+distance)
      samples.push({action,animation,distance,hit,yaw,center:body.center})
      return row
    }
    await page.keyboard.down('a')
    for(let i=0;i<3;i++){
      await page.clock.fastForward(75)
      assert.equal((await verify('strafe')).animation,'Walk')
    }
    await page.keyboard.up('a')
    await page.mouse.move(300,400)
    await page.mouse.down({button:'right'})
    for(const x of [490,690,900,1100,1320,1550]){
      await page.mouse.move(x,460)
      await page.clock.fastForward(100)
      await verify('orbit')
    }
    await page.mouse.up({button:'right'})
    await page.keyboard.press('r')
    await page.clock.fastForward(200)
    await page.mouse.wheel(0,-1200)
    await page.keyboard.press('c')
    await page.clock.fastForward(100)
    await verify('reset')
    assert.equal(await page.evaluate(()=>window.atlasQA.rig.transition?.kind),'reset')
    for(let i=0;i<10;i++)await page.clock.fastForward(100)
    await verify('settled')
    await page.setViewportSize({width:390,height:844})
    await page.clock.fastForward(100)
    await verify('phone')
    writeFileSync(directory+'motion.json',JSON.stringify(samples,null,2)+'\n')
    console.log('Body centre verified across',samples.length,'motion and viewport samples')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
