import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {paperLights,PAPER_LIGHT,PaperPost,paperMaterial} from '../vendor/paperkit-3d.js'
import {cardstock} from '../src/materials.js'
import {land} from './land.js'
import {planting} from './planting.js'
import {backdrop} from './sky.js'
import {itinerary} from './route.js'

const $=s=>document.querySelector(s)
async function populate(scene,paper){
  const loader=new GLTFLoader(),layout=planting()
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
  await Promise.all(Object.entries(files).map(async ([id,value])=>{
    const compressed=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
    const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))
    const glb=await loader.parseAsync(await new Response(stream).arrayBuffer(),'')
    const model=glb.scene
    if(id==='prince'){
      model.getObjectByName('Head').rotation.y=-0.2
      model.getObjectByName('Leg_R').rotation.x=-0.3
      model.getObjectByName('Leg_L').rotation.x=0.27
      model.getObjectByName('Arm_R').rotation.x=0.21
      model.getObjectByName('Arm_L').rotation.x=-0.22
      const scarf=model.getObjectByName('ScarfTail')
      scarf.position.set(0.09,0.043,-0.223)
      scarf.rotation.y=-2.99
      scarf.scale.set(1.22,1.2,1)
    }
    if(id==='rose')model.getObjectByName('Blossom').rotation.x=0.48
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
      const batch=new T.InstancedMesh(o.geometry,o.material.emissive.r?lit:mat,placements.length)
      placements.forEach((m,i)=>batch.setMatrixAt(i,m.clone().multiply(o.matrixWorld)))
      batch.castShadow=batch.receiveShadow=true
      scene.add(batch)
    })
  }))
}

const views=[
  ['玫瑰','落日花园',[-2.31,1.74,13.37],[-1.88,0.73,6.36],36.1,'M12 20V12 M5 4Q12 5 19 4Q21 12 12 13Q3 12 5 4 M12 20Q6 21 4 16Q10 15 12 20 M12 20Q18 21 20 16Q14 15 12 20'],
  ['总览','星球总览',[0,39,46],[0,-4.66,0],31.5,'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0 M2 12H22 M12 3Q2 12 12 21Q22 12 12 3'],
  ['火山','三峰高地',[4.25,6.8,4.8],[-6.48,1.12,-2.15],44,'M2 19L9 7H13L20 19Z M6 13L9 12L11 14L13 11L17 14 M11 4L13 2'],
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
  const camera=new T.PerspectiveCamera(35,1,0.11,145)
  const control=new OrbitControls(camera,canvas)
  control.enablePan=false
  control.minPolarAngle=0.03
  const paper=cardstock(renderer)
  const sky=backdrop(true),ivory=backdrop(false)
  PAPER_LIGHT.trans.value=0.21
  PAPER_LIGHT.leak.value.set('#71382c')
  const {key}=paperLights(scene,{key:'#ffdaab',keyIntensity:5.6,keyDir:[0.69,0.86,-1.04],
    fill:'#ffede7',fillIntensity:0.95,fillDir:[-0.62,0.52,1],
    sky:'#ffedef',ground:'#e3b9a1',skyIntensity:0.91,mapSize:3072,shadowExtent:15.3,distance:40})
  key.shadow.bias=-0.00019
  key.shadow.normalBias=0.011
  key.shadow.radius=4.2
  const post=new PaperPost(renderer,scene,camera,{
    ao:1.73,aoRadius:0.38,aoBias:0.013,aoTint:'#613522',exposure:0.87,contrast:1.06,
    saturation:0.93,greenDesat:0.059,taps:24,edgeLine:0.091,grain:0.009,sharpen:0.12,
    vignette:0.088,falloff:-0.14,falloffTint:-0.06,haze:'#ff995d',hazeStart:5,hazeEnd:19
  })
  land(scene,paper)
  await populate(scene,paper)
  const routes=itinerary()
  scene.add(routes)
  let index=0,pending=false,detail=null
  function labels(enable){
    routes.visible=enable
    $('#pins').hidden=!enable
    $('#labels').setAttribute('aria-pressed',enable)
  }
  const pins=[
    ['三峰高地',-6.8,3.7,-3,2],['落日花园',-1.65,1.78,5.2,0],['灯火牧场',6.9,1.15,1.52,3],
    ['睡莲池',6.93,0.1,6.42,4],['南岸木桥',-3,0.28,10.61,0],['石拱桥',0.85,1.07,2,3]
  ].map(([title,x,y,z,i])=>{
    const button=document.createElement('button')
    button.textContent=title
    button.onclick=()=>{
      select(i)
      if(title==='南岸木桥'||title==='石拱桥'){
        detail=button
        $('h1').textContent=title
        control.target.set(x,y,z)
        camera.position.set(x+3.7,y+3.2,z+5.3)
        control.update()
      }
    }
    $('#pins').append(button)
    return {button,point:new T.Vector3(x,y,z)}
  })
  function draw(){
    pending=false
    post.focus.copy(control.target)
    post.render(0)
    for(const {button,point} of pins){
      const {x,y,z}=point.clone().project(camera)
      button.hidden=camera.position.y<0||Math.abs(x)>0.93||Math.abs(y)>0.87||Math.abs(z)>1
      button.style.left=(x*0.5+0.5)*100+'%'
      button.style.top=(0.5-y*0.5)*100+'%'
    }
  }
  function schedule(){
    if(!pending)requestAnimationFrame(draw)
    pending=true
  }
  function resize(){
    const ratio=camera.aspect=innerWidth/innerHeight
    const fov=views[index][4]
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(fov*Math.PI/360)/Math.min(1,ratio/(index===1?1:1.12))))
    camera.updateProjectionMatrix()
    sky.repeat.set(Math.min(1,ratio*9/16),Math.min(1,16/9/ratio))
    sky.offset.set((1-sky.repeat.x)*0.5,(1-sky.repeat.y)*0.8)
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,2304/Math.max(innerWidth,innerHeight)))
    renderer.setSize(innerWidth,innerHeight)
    post.setSize(canvas.width,canvas.height)
    schedule()
  }
  function select(i,mark=false){
    index=i
    detail=null
    const map=i===1,hero=i===0
    document.body.classList.toggle('map',map)
    $('h1').textContent=views[i][1]
    Array.from($('nav').children).forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
    labels(mark)
    control.minDistance=map?20:2.7
    control.maxDistance=map?95:27
    control.maxPolarAngle=map?2.4:1.49
    camera.position.set(...views[i][2])
    control.target.set(...views[i][3])
    control.update()
    scene.background=map?ivory:sky
    Object.assign(post.o,{focusBand:map?0.84:hero?0.225:0.34,ramp:map?0.65:hero?0.275:0.4,depthWeight:map?0.13:hero?0.49:0.57,
      maxBlur:map?2.2:hero?15:6,nearGain:2.2,farGain:0.4,hazeAmount:map?0:0.093})
    post.apply()
    resize()
  }
  views.forEach(([title,,,,,icon],i)=>{
    const b=document.createElement('button')
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icon+'"/></svg>'+title
    b.onclick=()=>select(i)
    b.title=views[i][1]+' · '+(i+1)
    $('nav').append(b)
  })
  $('#hide').onclick=()=>{document.body.classList.toggle('clean');$('#hide').blur()}
  $('#labels').onclick=()=>select(1,$('#pins').hidden)
  $('#reset').onclick=canvas.ondblclick=()=>detail?detail.click():select(index,!$('#pins').hidden)
  window.onkeydown=e=>{
    if(e.key==='Home')$('#reset').click()
    if(e.key.toLowerCase()==='h'||e.key==='Escape'&&document.body.classList.contains('clean'))$('#hide').click()
    if(e.key.toLowerCase()==='m')$('#labels').click()
    if(/^[1-5]$/.test(e.key))select(+e.key-1)
  }
  control.addEventListener('change',schedule)
  window.onresize=resize
  select(0)
  requestAnimationFrame(()=>$('[role=status]').remove())
}
start().catch(e=>{
  $('[role=status]').textContent='无法加载星球，请用支持 WebGL 2 的新版 Edge 或 Chrome 打开。'
  console.error(e)
})
