import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const url=process.argv.includes('--offline') ? pathToFileURL('dist/B612.html').href : 'http://127.0.0.1:5612/'
const name=process.argv[2] || 'C01'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true})
try {
  const page=await browser.newPage({viewport:{width:1448,height:1086}})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',msg=>{
    if(msg.type()==='error'){ console.error(msg.text()); errors.push(msg.text()) }
    if(msg.type()==='warning') console.warn(msg.text())
  })
  await mkdir('review',{recursive:true})
  await page.goto(url+(name==='test'?'?test':''),{waitUntil:'networkidle'})
  await page.waitForSelector('[role=status]',{state:'detached',timeout:15000})
  async function snap(suffix='') {
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    return page.screenshot({path:'review/'+name+suffix+'.png'})
  }
  const first=await snap()
  if(name==='C01'){
    await page.mouse.move(740,530)
    await page.mouse.down()
    await page.mouse.move(510,495,{steps:8})
    await page.mouse.up()
    assert(!first.equals(await snap('-orbit')))
    await page.keyboard.press('Home')
    await page.mouse.wheel(0,-670)
    await page.waitForTimeout(350)
    assert(!first.equals(await snap('-detail')))
    await page.mouse.dblclick(740,530)
    await page.waitForTimeout(200)
    assert(first.equals(await page.screenshot()),'Double click reset did not restore the C01 frame')
    await page.mouse.move(710,520)
    await page.mouse.down()
    await page.mouse.move(190,230,{steps:10})
    await page.mouse.up()
    await snap('-underside')
    await page.keyboard.press('Home')
    await page.setViewportSize({width:390,height:844})
    await snap('-portrait')
  }
  assert.deepEqual(errors,[])
  console.log(name, browser.version(),'OK')
} finally {await browser.close()}



