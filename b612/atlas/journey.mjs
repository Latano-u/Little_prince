import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import {climb,descent} from './greybox.mjs'
import assert from 'node:assert/strict'
const names=["00_B612_Overview","LV-01_Awakening","LV-02_Baobabs","LV-03_Volcanoes","LV-04_The_Rose","LV-05_Sunset"]
const out=process.env.B612_CHAPTER_DIR||'review/chapter01/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1600,height:900}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,1500));errors.push(m.text())}})
  await page.goto(pathToFileURL('dist/B612-Atlas.html').href+'?qa')
  const wait=fn=>page.waitForFunction(fn,null,{timeout:20000})
  const ready=()=>wait(()=>window.atlasQA&&!window.atlasQA.rig.transition)
  const key=k=>page.keyboard.press(k)
  const pause=ms=>page.waitForTimeout(ms)
  const info=()=>page.evaluate(()=>{
    const {actor:a,rig:r,story:s}=window.atlasQA
    return {x:a.pos.x,z:a.pos.z,yaw:r.play.yaw,pitch:r.play.pitch,distance:r.desired,
      active:s.active,done:s.done,mode:r.mode,hit:a.hit}
  })
  async function view(yaw,pitch=12,spin=false){
    const s=await info(),k=Math.PI*.27/180
    let delta=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw))+(spin?2*Math.PI:0)
    const dx=-delta/k,dy=(pitch*Math.PI/180-s.pitch)/k
    const n=Math.ceil(Math.max(Math.abs(dx)/610,Math.abs(dy)/310,1))
    for(let i=0;i<n;i++){
      await page.mouse.move(800,445);await page.mouse.down({button:'right'})
      await page.mouse.move(800+dx/n,445+dy/n,{steps:2});await page.mouse.up({button:'right'})
    }
    await pause(450)
    assert.equal((await info()).distance,s.distance)
  }
  async function sweep(){
    const initial=await info()
    await view(initial.yaw,20,true)
    assert(Math.abs((await info()).yaw-initial.yaw)>6.2)
    await view(initial.yaw,87,true)
    const high=await info()
    assert(Math.abs(high.yaw-initial.yaw)>12.4&&high.pitch>1.46)
    await view(-.35,-33)
    await key('r');await ready()
  }
  async function shot(i){
    await pause(850)
    await page.screenshot({path:out+'Actual_'+names[i]+'.png'})
    console.log(names[i],await info())
  }
  async function go(x,z){
    for(let attempt=0;attempt<4;attempt++){
      const p=await info()
      if(Math.hypot(p.x-x,p.z-z)<.12)return
      const d=Math.hypot(p.x-x,p.z-z)
      const f=Math.min(1,2.42/d)
      await view(Math.atan2(p.x-x,p.z-z)+.11,48)
      const [u,v]=await page.evaluate(([a,b])=>window.atlasQA.project(a,b),[p.x+(x-p.x)*f,p.z+(z-p.z)*f])
      assert(u>0&&u<1600&&v>0&&v<900,'outside '+[u,v,x,z])
      await page.mouse.click(u,v);await pause(180)
      await wait(()=>!window.atlasQA.actor.path.length)
      await pause(260)
    }
    const p=await info()
    assert(Math.hypot(p.x-x,p.z-z)<.16,JSON.stringify({x,z,p}))
  }
  async function care(i){
    const s=await info()
    assert.equal(s.active,i,JSON.stringify(s))
    await page.keyboard.down('e')
    await page.waitForFunction(i=>window.atlasQA.story.done[i],i,{timeout:12000})
    await page.keyboard.up('e')
  }
  await ready()
  await key('h');await key('v');await key('3')
  assert.equal((await info()).mode,'play')
  const locked=(await info()).distance
  await shot(1);await sweep()
  await view(0,23)
  await page.keyboard.down('s');await pause(800);await page.keyboard.up('s')
  assert.equal((await info()).mode,'play')
  assert((await info()).z<12.53)
  await go(-3,12.04)
  await go(-3,8.46);await sweep()
  await go(-5.43,8.37);await view(1.06,18);await shot(2);await care(0)
  await go(-6.32,7.78);await care(1)
  await go(-8.39,6.13)
  await go(-6.32,7.78)
  assert.equal((await info()).active,-1)
  await go(-8.39,6.13)
  assert.equal(await page.evaluate(()=>window.atlasQA.story.state.roots),0)
  await care(2);await wait(()=>window.atlasQA.story.state.roots===1)
  await page.reload();await ready();await key('h')
  assert((await info()).done.slice(0,3).every(Boolean))
  await sweep()
  for(const [i,leg] of climb.entries()){
    for(const point of leg){
      await go(...point)
      if(point===climb[1][0]){await view(.30,5.5);await shot(3)}
    }
    assert.equal(await page.evaluate(()=>window.atlasQA.story.state.wind),0)
    await care(i+3)
  }
  await wait(()=>window.atlasQA.story.state.wind===1)
  await sweep()
  for(const p of descent)await go(...p)
  await sweep();await go(-1.17,3.38);await view(3.36,15);await shot(4)
  await key('e');await key('Escape')
  assert.equal((await info()).done[6],false)
  await key('e');await key('3');await key('e')
  assert((await info()).done.every(Boolean))
  await key('e');assert.equal(await page.evaluate(()=>window.atlasQA.story.dialogue),0)
  await go(-2.99,4);await go(-3.07,5.55)
  await key('e');await key('f');await pause(320)
  await page.mouse.wheel(0,-180);await pause(150)
  assert.equal((await info()).distance,locked)
  assert.equal(await page.evaluate(()=>window.atlasQA.rig.transition?.kind),'watch')
  await page.mouse.move(800,445);await page.mouse.down({button:'right'})
  await page.mouse.move(880,445);await page.mouse.up({button:'right'})
  assert(await page.evaluate(()=>!window.atlasQA.rig.transition))
  await key('Escape')
  await key('v');assert.equal((await info()).mode,'play')
  await key('e');await key('f');await ready()
  assert.equal((await info()).distance,locked)
  await wait(()=>window.atlasQA.story.state.pasture===1)
  await shot(5)
  await key('v');await ready();await page.setViewportSize({width:1280,height:1280});await shot(0)
  await key('v');await ready();await page.setViewportSize({width:1600,height:900})
  assert.equal((await info()).distance,locked)
  await go(-3,8.46)
  assert.deepEqual(errors,[])
  console.log('Complete chapter and return shortcut verified')
}finally{await browser.close()}
