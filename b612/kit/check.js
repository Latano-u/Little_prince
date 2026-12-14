import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1300,height:860}})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  await page.goto(pathToFileURL('B612-assets.html').href)
  await page.waitForSelector('body[data-ready]',{timeout:12000})
  mkdirSync('proof',{recursive:true})
  await page.screenshot({path:'proof/viewer.png'})
  const download=page.waitForEvent('download')
  await page.click('#save')
  const saved=await download
  assert(readFileSync(await saved.path()).equals(readFileSync('models/cottage.glb')))
  await page.click('#demo')
  await page.waitForSelector('body[data-ready="village"]')
  await page.screenshot({path:'proof/assembly.png'})
  await page.click('#top')
  await page.screenshot({path:'proof/seams.png'})
  const items=JSON.parse(readFileSync('catalog.json'))
  await page.setViewportSize({width:640,height:640})
  await page.addStyleTag({content:'aside,header,footer{display:none}body{display:block}main{height:100%}'})
  const shots=await page.evaluate(async()=>{
    const out=[]
    for(const a of window.preview.records){
      await window.preview.load(a.id)
      out.push(document.querySelector('canvas').toDataURL())
    }
    return out
  })
  const turns=await page.evaluate(async()=>{
    const out=[]
    for(const id of ['prince','lodge','tower','cart','waterwheel','rose','tree-green','volcano-smoke']){
      await window.preview.load(id)
      for(const side of ['front','iso','side','back','top']){
        window.preview.view(side)
        out.push(document.querySelector('canvas').toDataURL())
      }
    }
    return out
  })
  const grid=await browser.newPage({viewport:{width:1500,height:860}})
  async function sheet(list,name,columns){
    await grid.setContent('<style>body{margin:0;background:#f6e9da;font:18px Microsoft YaHei;color:#583824}main{display:grid;grid-template-columns:repeat('+columns+',1fr);gap:2px}div{text-align:center;background:radial-gradient(#fff8ed,#efddc9);padding:0 0 16px}img{width:100%;display:block}</style><main>'+list.map(({index,label})=>'<div><img src="'+shots[index]+'">'+label+'</div>').join('')+'</main>')
    await grid.locator('main').screenshot({path:'proof/'+name+'.png'})
  }
  const all=items.map((a,index)=>({index,label:a.title}))
  await sheet(all,'catalog',items.length>10?8:4)
  for(const category of new Set(items.map(a=>a.category)))
    await sheet(all.filter(a=>items[a.index].category===category),category,4)
  assert.equal(shots.length,items.length)
  const start=shots.push(...turns)-turns.length
  await sheet(turns.map((_,i)=>({index:start+i,label:['正面','斜视','侧面','背面','俯视'][i%5]})),'angles',5)
  assert.deepEqual(errors,[])
  console.log(items.length,'models parsed and rendered in',browser.version())
}finally{await browser.close()}
