import * as T from 'three'
import {tuning,GardenCameraPose as garden,depthOfField} from './config.js'
import {chapter} from './chapter.js'
import {colourMemory} from './colour.js'
import {paperPasses} from './relief.js'
import {footbridge,peaks,ground,cx,cz,R} from './layout.js'
import {Character} from './character.js'
import {makeWorld} from './world.js'
import {sampleSurface} from './surface.js'
import {CameraRig} from './camera.js'
import {bindInput} from './input.js'
import {addBackdrop,footShadow,waypoint,occlusion} from './effects.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {paperLights,PAPER_LIGHT,PaperPost,paperMaterial} from '../vendor/paperkit-3d.js'
import {cardstock} from '../src/materials.js'
import {land} from './land.js'
import {planting} from './planting.js'
import {itinerary} from './route.js'

const $=s=>document.querySelector(s)
async function populate(scene,paper,layout,world,mask,sprouts){
  const loader=new GLTFLoader()
  let actor
  const {map,normalMap}=paper('#ffffff')
  const mat=paperMaterial({map,normalMap,normalScale:0.47,vertexColors:true,side:T.DoubleSide})
  // A fine backlit edge makes the silhouette of a folded petal readable at a distance.
  const setup=mat.onBeforeCompile
  mat.customProgramCacheKey=()=> 'atlas-fibre'
  mat.onBeforeCompile=shader=>{
    setup(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = pow(max(0.0,1.0-abs(dot(normalize(vViewPosition),normal))),3.5);
      outgoingLight += vec3(0.58,0.28,0.085)*edge*smoothstep(-0.5,0.65,normal.y+normal.x*0.46);
      #include <opaque_fragment>`)
  }
  const lit=paperMaterial({map,vertexColors:true,side:T.DoubleSide,emissive:'#ff9328',emissiveIntensity:2.3})
  const costume=mat.clone()
  costume.onBeforeCompile=mat.onBeforeCompile
  costume.customProgramCacheKey=()=> 'prince-fibre'
  occlusion(mat,mask)
  occlusion(lit,mask)
  await Promise.all(Object.entries(files).map(async ([id,value])=>{
    const compressed=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
    const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))
    const glb=await loader.parseAsync(await new Response(stream).arrayBuffer(),'')
    const model=glb.scene
    if(id==='prince'){
      model.traverse(o=>{if(o.isMesh){o.material=costume;o.receiveShadow=true}})
      actor=new Character(model,layout.find(p=>p.id===id),world)
      scene.add(model)
      return
    }
    if(id==='sapling'){
      for(const p of layout.filter(p=>p.id===id)){
        const copy=model.clone()
        copy.position.set(p.x,p.y,p.z)
        copy.rotation.y=p.angle
        copy.scale.multiplyScalar(p.scale)
        copy.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=o.receiveShadow=true}})
        scene.add(copy)
        sprouts.push({copy,p})
      }
      return
    }
    if(id==='rose')model.getObjectByName('Blossom').rotation.x=0.055
    if(id==='volcano-smoke')model.getObjectByName('Smoke').scale.set(0.93,0.7,1)
    if(id==='volcano'){
      model.traverse(o=>{
        if(!o.isMesh)return
        o.material.emissive.set(0)
        const col=o.geometry.attributes.color
        for(let k=0;k<col.count;k++)if(col.getX(k)>0.91&&col.getZ(k)<0.17)
          col.setXYZ(k,0.3,0.17,0.105)
      })
    }
    model.updateMatrixWorld()
    const placements=layout.filter(p=>p.id===id).map(({x,y,z,angle,scale})=>{
      const m=new T.Matrix4().makeRotationY(angle)
      m.scale(Array.isArray(scale)?new T.Vector3(...scale):new T.Vector3().setScalar(scale))
      return m.setPosition(x,y,z)
    })
    model.traverse(o=>{
      if(!o.isMesh)return
      // Walkable timber and stone must stay opaque, even directly below the hero.
      const stock=id==='bridge'?costume:o.material.emissive.r?lit:mat
      const batch=new T.InstancedMesh(o.geometry,stock,placements.length)
      placements.forEach((m,i)=>batch.setMatrixAt(i,m.clone().multiply(o.matrixWorld)))
      batch.castShadow=batch.receiveShadow=true
      if(id==='bridge')batch.userData.surface='stone'
      scene.add(batch)
    })
  }))
  return actor
}

const mapScale=R/13.3
const views=[
  ['玫瑰','落日花园',garden.eye,garden.target,garden.fov,'M12 20V12 M5 4Q12 5 19 4Q21 12 12 13Q3 12 5 4 M12 20Q6 21 4 16Q10 15 12 20 M12 20Q18 21 20 16Q14 15 12 20'],
  ['总览','星球总览',[cx,36*mapScale,cz+42*mapScale],[cx,-5.28*mapScale,cz],32.4,'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0 M2 12H22 M12 3Q2 12 12 21Q22 12 12 3'],
  ['火山','三峰高地',[4.4,14,14],[-10.45,1.35,-7.65],44,'M2 19L9 7H13L20 19Z M6 13L9 12L11 14L13 11L17 14 M11 4L13 2'],
  ['牧场','灯火牧场',[-2.45,4.4,8.64],[5.89,0.76,0.51],35,'M2 11L12 3L22 11M5 9V21H19V9 M10 21V14H14V21'],
  ['池畔','睡莲水岸',[10,5.66,13],[5.01,0.08,6.13],41,'M2 12Q5 9 8 12T14 12T22 12 M2 18Q5 15 8 18T14 18T22 18 M12 8A3 3 0 1 0 12 2A3 3 0 1 0 12 8']
]
async function start(){
  const canvas=$('canvas'),scene=new T.Scene()
  const renderer=new T.WebGLRenderer({canvas})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const paper=cardstock(renderer),backdrop=addBackdrop(scene)
  PAPER_LIGHT.trans.value=0.21
  PAPER_LIGHT.leak.value.set('#71382c')
  const {key}=paperLights(scene,{key:'#ffdaab',keyIntensity:5.6,keyDir:[0.69,0.86,-1.04],
    fill:'#ffede7',fillIntensity:0.95,fillDir:[-0.62,0.52,1],
    sky:'#ffedef',ground:'#e3b9a1',skyIntensity:0.91,mapSize:tuning.render.shadowSize,shadowExtent:R+5.9,distance:40})
  key.shadow.bias=-0.00019
  key.shadow.normalBias=0.011
  key.shadow.radius=4.2
  land(scene,paper)
  const story=chapter(),sprouts=[],folds=paperPasses(scene,paper)
  let surface
  const layout=planting(),world=makeWorld(layout,(x,z)=>surface?.(x,z),story.state),mask={value:new T.Vector4()}
  const actor=await populate(scene,paper,layout,world,mask,sprouts)
  const routes=itinerary(world),surfaces=[],ray=new T.Raycaster()
  scene.add(routes)
  scene.updateMatrixWorld()
  scene.traverse(o=>{if(o.userData.surface)surfaces.push(o)})
  surface=sampleSurface(surfaces)
  actor.pos.y=world.height(actor.pos.x,actor.pos.z)
  const rig=new CameraRig(actor,world),camera=rig.camera
  const post=new PaperPost(renderer,scene,camera,{
    ao:1.73,aoRadius:0.38,aoBias:0.013,aoTint:'#613522',exposure:0.87,contrast:1.06,
    saturation:0.93,greenDesat:0.059,taps:tuning.render.blurSamples,edgeLine:0.091,grain:0.009,sharpen:0.12,
    vignette:0.088,falloff:-0.14,falloffTint:-0.06,haze:'#ff995d',hazeStart:5,hazeEnd:19,
    nearGain:2.2,farGain:0.4
  })
  const colour=colourMemory(post,actor,story.state)
  story.attach(actor,rig)
  if(!story.done.some(Boolean)&&actor.pos.z>11.7){
    rig.frameChapter('opening')
  }
  const shadow=footShadow(scene,actor),mark=waypoint(scene,actor)
  function click(x,y){
    if(rig.switching||story.sitting||story.dialogue||story.held)return
    ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
    const hit=ray.intersectObjects(surfaces,false)[0]
    if(!hit||hit.object.userData.surface==='water'){actor.stop();return}
    const ok=actor.goTo(hit.point)
    mark(0,hit.point,ok)
  }
  let index=-1,detail=null,labels=false
  const pins=[
    ['三峰高地',peaks[1][0],ground(...peaks[1])+2.75,peaks[1][1],2],['落日花园',-1.65,1.78,5.2,0],['灯火牧场',6.9,1.15,1.52,3],
    ['睡莲池',6.93,0.1,6.42,4],['南岸木桥',footbridge[0],0.28,footbridge[1],0],['石拱桥',0.85,1.07,2,3]
  ].map(([title,x,y,z,i])=>{
    const button=document.createElement('button')
    button.textContent=title
    const point=new T.Vector3(x,y,z)
    button.onclick=()=>select(i,false,title.includes('桥')?{title,point}:null)
    $('#pins').append(button)
    return {button,point}
  })
  function ui(){
    document.body.classList.toggle('locked',!story.unlocked)
    document.body.classList.toggle('map',index===1)
    document.body.classList.toggle('playing',rig.playing)
    $('h1').textContent=rig.playing?'第一章 · 在乎':detail?.title??views[index][1]
    $('#labels').setAttribute('aria-pressed',labels)
    for(const b of $('nav').children)b.setAttribute('aria-pressed',Number(b.dataset.view)===index)
    $('footer').textContent=rig.playing?'WASD 移动　·　左键前往　·　右键环绕　·　R 回正　·　H 隐藏界面'+(story.unlocked?'　·　V 总览':''):
      '拖动环绕　·　滚轮缩放　·　双击复位　·　M 路线　·　V 游玩'
  }
  function select(i,show=false,place=null){
    if(!story.unlocked)return
    if(story.sitting)story.stand()
    input.clear()
    actor.stop()
    index=i;detail=place;labels=show
    if(i===-1)rig.enter()
    else if(place){
      const {x,y,z}=place.point
      rig.overview([x+3.7,y+3.2,z+5.3],[x,y,z],views[i][4],false)
    }else rig.overview(views[i][2],views[i][3],views[i][4],i===1)
    ui()
  }
  function reset(){
    if(rig.playing)rig.reset()
    else select(index,labels,detail)
  }
  function toggleLabels(){
    if(index===1){labels=!labels;ui()}
    else select(1,true)
  }
  const restart=$('#restart-dialog')
  function askRestart(){
    input.clear()
    story.release()
    $('#restart-error').hidden=true
    restart.showModal()
  }
  function keydown(e){
    if(restart.open)return
    if(e.shiftKey&&e.code==='KeyN'){askRestart();return}
    if(story.dialogue&&/^[1-3]$/.test(e.key)){story.reply(+e.key-1);return}
    if(e.code==='Escape'&&(story.sitting||story.dialogue)){story.stand();return}
    switch(e.code){
      case 'KeyE':story.press();break
      case 'KeyF':if(story.sitting)rig.frameChapter('sunset');break
      case 'KeyR':case 'Home':reset();break
      case 'KeyV':select(rig.playing?1:-1);break
      case 'KeyM':toggleLabels();break
      case 'KeyH':$('#hide').click();break
      case 'Escape':
        if(document.body.classList.contains('clean'))$('#hide').click()
        else if(!rig.playing)select(-1)
        else actor.stop()
        break
      default:if(/^[1-5]$/.test(e.key))select(+e.key-1)
    }
  }
  const input=bindInput(canvas,{key:keydown,release:story.release,click,reset,playing:()=>rig.playing,
    rotate:(dx,dy)=>rig.rotate(dx,dy),zoom:d=>rig.zoom(d)})
  for(const i of [-1,1,0,2,3,4]){
    const [title,,,,,icon]=i<0?['游玩',null,null,null,null,'M9 4L21 12L9 20Z']:views[i]
    const b=document.createElement('button')
    b.dataset.view=i
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icon+'"/></svg>'+title
    b.onclick=()=>select(i)
    b.title=i<0?'游玩 · V':views[i][1]+' · '+(i+1)
    $('nav').append(b)
  }
  $('#hide').onclick=()=>{document.body.classList.toggle('clean');$('#hide').blur()}
  $('#labels').onclick=toggleLabels
  $('#reset').onclick=reset
  $('#restart').disabled=false
  $('#restart').onclick=askRestart
  restart.onkeydown=e=>e.stopPropagation()
  restart.onclose=input.clear
  $('#restart-cancel').onclick=()=>restart.close()
  $('#restart-confirm').onclick=()=>{
    if(!story.restart())$('#restart-error').hidden=false
  }
  function resize(){
    const w=innerWidth,h=innerHeight
    const {maxDpr,maxPixels}=tuning.render
    renderer.setPixelRatio(Math.min(devicePixelRatio,maxDpr,Math.sqrt(maxPixels/(w*h))))
    renderer.setSize(w,h)
    post.setSize(w,h)
    rig.resize(w,h)
  }
  window.addEventListener('resize',resize)
  resize()
  ui()
  const position=new T.Vector3()
  const sunsetTint=new T.Color('#ffbc7d')
  let previousDusk=0,previous=performance.now(),mapReady=story.unlocked
  function draw(now){
    const elapsed=Math.max(0,(now-previous)*0.001)
    previous=now
    if(restart.open){requestAnimationFrame(draw);return}
    const dt=Math.min(elapsed,tuning.motion.maxDt)
    const steps=Math.max(1,Math.ceil(dt/tuning.motion.substep))
    const axes=input.axes()
    for(let j=0;j<steps;j++)actor.step(dt/steps,axes,rig.viewYaw,rig.playing&&!rig.switching)
    const unlocked=story.unlocked
    story.update(dt,axes)
    if(unlocked!==story.unlocked)ui()
    if(!mapReady&&story.state.pasture===1){
      mapReady=true
      routes.clear()
      routes.add(itinerary(world))
    }
    colour(story.progress,story.full)
    if(folds(story.state,story.progress))renderer.shadowMap.needsUpdate=true
    for(const {p,copy} of sprouts){
      const t=story.progress[p.bud]
      copy.rotation.z=.24*Math.sin(t*10)+t*t*1.6
      copy.position.y=p.y+.69*t*t
      copy.scale.setScalar(p.scale*(1-Math.pow(t,8)))
      copy.visible=t<1
    }
    actor.pose(dt)
    rig.update(elapsed)
    shadow()
    mark(dt)
    const {paper:weight,wide=0,distance,gameplay=0}=rig.current
    backdrop(camera.aspect,weight,story.dusk)
    key.color.set('#fff2de').lerp(sunsetTint,story.dusk)
    key.intensity=4.55+story.dusk*1.05
    if(Math.abs(previousDusk-story.dusk)>.002){
      key.position.set(.69+.14*story.dusk,.86-.24*story.dusk,-1.04).normalize().multiplyScalar(40)
      previousDusk=story.dusk
      renderer.shadowMap.needsUpdate=true
    }
    const play=rig.playing&&!rig.switching
    position.copy(actor.pos)
    position.y+=actor.height*0.5
    position.applyMatrix4(camera.matrixWorldInverse)
    mask.value.set(position.x,position.y,-position.z,play?tuning.camera.occlusionRadius:0)
    routes.visible=labels&&!rig.transition&&!document.body.classList.contains('clean')
    $('#pins').hidden=!routes.visible
    if(routes.visible)for(const {button,point} of pins){
      const {x,y,z}=position.copy(point).project(camera)
      button.hidden=camera.position.y<0||Math.abs(x)>0.93||Math.abs(y)>0.87||Math.abs(z)>1
      button.style.left=(x*0.5+0.5)*100+'%'
      button.style.top=(0.5-y*0.5)*100+'%'
    }
    post.focus.copy(rig.aim)
    const scenic=index===0&&!detail?1-weight:wide*Math.min(1,distance/rig.garden.distance)
    Object.assign(post.o,depthOfField(weight,scenic,gameplay),{hazeAmount:0.093*(1-weight)*story.dusk})
    post.apply()
    post.render(0)
    requestAnimationFrame(draw)
  }
  if(new URLSearchParams(location.search).has('qa')){
    window.atlasQA={story,actor,rig,world,mask,project(x,z){
      const p=new T.Vector3(x,world.height(x,z),z).project(camera)
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]
    }}
  }
  draw(previous)
  $('[role=status]').remove()
}
start().catch(e=>{
  $('[role=status]').textContent='无法加载星球，请用支持 WebGL 2 的新版 Edge 或 Chrome 打开。'
  console.error(e)
})
