import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {planting} from './planting.js'
import {trails,pathDistance,bank} from './layout.js'

for(const {id,x,z} of planting()){
  if(id!=='bridge')assert(bank(x,z)>0,id+' is in water')
  if(id!=='prince')assert(pathDistance(x,z)>=0,id+' is on the path')
}
for(const path of trails)for(const [x,z] of path)assert(bank(x,z)>0,'submerged trail')

const browser=await chromium.launch({channel:'msedge',headless:true})
try{
  const draft=process.argv.includes('--draft')
  const viewport=draft?{width:1024,height:576}:{width:1672,height:941}
  const page=await browser.newPage({viewport})
  const errors=[]
  page.on('console',m=>{
    if(m.type()==='error')errors.push(m.text())
    if(m.type()==='error'||m.type()==='warning')console.log(m.text())
  })
  page.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  const dir='review/atlas/'
  mkdirSync(dir,{recursive:true})
  await page.goto(pathToFileURL('dist/B612-Atlas.html').href)
  await page.waitForSelector('[role=status]',{state:'detached',timeout:60000})
  async function shot(name){
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    console.log(name)
    return page.screenshot({path:dir+name+'.png'})
  }
  const key=k=>page.keyboard.press(k)
  await page.mouse.move(2,100)
  await key('h')
  const first=await shot('garden')
  // GPU rounding may change a channel by one level after resizing the render target.
  async function difference(name){
    const frame=await shot(name)
    const result=await page.evaluate(async pngs=>{
      const arrays=[]
      for(const png of pngs){
        const bytes=Uint8Array.from(atob(png),c=>c.charCodeAt(0))
        const bmp=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
        const ctx=new OffscreenCanvas(bmp.width,bmp.height).getContext('2d')
        ctx.drawImage(bmp,0,0)
        arrays.push(ctx.getImageData(0,0,bmp.width,bmp.height).data)
        bmp.close()
      }
      const [a,b]=arrays
      if(a.length!==b.length)throw Error('Frame size changed')
      let sum=0,max=0
      for(let i=0;i<a.length;i++){
        const delta=Math.abs(a[i]-b[i])
        sum+=delta
        max=Math.max(max,delta)
      }
      return {mean:sum/a.length,max}
    },[first,frame].map(p=>p.toString('base64')))
    console.log(name,result)
    return result
  }
  await key('2')
  const size=draft?768:1280
  await page.setViewportSize({width:size,height:size})
  await shot('planet')
  await key('h')
  await key('m')
  await shot('map')
  if(!draft){
    for(const name of ['石拱桥','南岸木桥']){
      await page.getByRole('button',{name,exact:true}).click()
      await key('Home')
      assert.equal(await page.locator('h1').textContent(),name)
      await key('m')
    }
    await page.getByRole('button',{name:'落日花园',exact:true}).click()
    await page.setViewportSize(viewport)
    await key('h')
    await page.mouse.move(620,430)
    await page.mouse.down()
    await page.mouse.move(723,465,{steps:3})
    await page.mouse.up()
    assert((await difference('orbit')).mean>2)
    await key('Home')
    await page.mouse.wheel(0,-262)
    await page.waitForTimeout(450)
    assert((await difference('zoom')).mean>2)
    await page.mouse.dblclick(500,500)
    const reset=await difference('reset')
    assert(reset.max<=1&&reset.mean<0.05)
    for(const [i,name] of ['peaks','village','pond'].entries()){
      await key(String(i+3));await shot(name)
    }
    await key('1');await key('h');await shot('desktop')
    await page.setViewportSize({width:390,height:844})
    await shot('phone')
    await key('m');await shot('phone-map')
  }
  assert.deepEqual(errors,[])
  console.log('OK',browser.version())
}finally{await browser.close()}
