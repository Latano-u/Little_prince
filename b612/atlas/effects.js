import * as T from 'three'
import {backdrop} from './sky.js'
import {tuning} from './config.js'

// One camera-aligned card blends both backgrounds without swapping the scene.
export function addBackdrop(scene){
  const uniforms={sky:{value:backdrop(true)},ivory:{value:backdrop(false)},
    dusk:{value:0},mixWeight:{value:0},crop:{value:new T.Vector2(1,1)}}
  const sheet=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms,
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:`
    varying vec2 vUv;
    uniform sampler2D sky,ivory;
    uniform vec2 crop;
    uniform float mixWeight,dusk;
    void main(){
      vec2 p=vUv*crop+(1.-crop)*vec2(.5,.8);
      vec4 day=vec4(mix(vec3(.95,.84,.7),vec3(.55,.62,.76),vUv.y),1.);
      gl_FragColor=mix(mix(day,texture2D(sky,p),dusk),texture2D(ivory,vUv),mixWeight);
    }`
  }))
  sheet.frustumCulled=false
  sheet.renderOrder=-1000
  scene.add(sheet)
  return (ratio,paper,dusk)=>{
    uniforms.dusk.value=dusk
    uniforms.mixWeight.value=paper
    uniforms.crop.value.set(Math.min(1,ratio*9/16),Math.min(1,16/9/ratio))
  }
}

// Per-fragment screen door for leaves, roof overhangs and other soft occluders.
// Only fragments between the camera and the moving silhouette are affected.
export function occlusion(material,mask){
  const key=material.customProgramCacheKey(),setup=material.onBeforeCompile
  material.customProgramCacheKey=()=>key+'-cutaway'
  material.onBeforeCompile=shader=>{
    setup(shader)
    shader.uniforms.heroMask=mask
    shader.fragmentShader='uniform vec4 heroMask;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(heroMask.w>0. && vViewPosition.z<heroMask.z-.095){
        vec2 screen=(-vViewPosition.xy/max(.001,vViewPosition.z))*heroMask.z;
        float r=length((screen-heroMask.xy)*vec2(1.,.61));
        float keep=smoothstep(heroMask.w*.8,heroMask.w*1.62,r)
          *smoothstep(.16,.45,vViewPosition.z);
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
        if(keep<noise)discard;
      }`)
  }
}

export function footShadow(scene,actor){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const ctx=canvas.getContext('2d')
  const grad=ctx.createRadialGradient(48,48,3,48,48,48)
  grad.addColorStop(0,'#431b0dcc');grad.addColorStop(0.45,'#58291482');grad.addColorStop(1,'#67250500')
  ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
  const geo=new T.PlaneGeometry(0.68,0.95,6,10)
  geo.rotateX(-Math.PI/2)
  const shadow=new T.Mesh(geo,mat),p=geo.attributes.position
  shadow.frustumCulled=false
  scene.add(shadow)
  const previous=new T.Vector3(Infinity,0,0)
  return ()=>{
    if(previous.equals(actor.pos))return
    previous.copy(actor.pos)
    shadow.position.copy(actor.pos)
    for(let j=0;j<p.count;j++){
      const x=p.getX(j)+actor.pos.x,z=p.getZ(j)+actor.pos.z
      p.setY(j,actor.world.height(x,z)-actor.pos.y+0.012)
    }
    p.needsUpdate=true
  }
}
export function waypoint(scene,actor){
  const ring=new T.Mesh(new T.RingGeometry(0.135,0.176,32),
    new T.MeshBasicMaterial({color:'#fff4b5',transparent:true,side:T.DoubleSide,depthWrite:false}))
  ring.rotation.x=-Math.PI/2
  scene.add(ring)
  let time=0
  return (dt,point,ok)=>{
    if(point){
      ring.position.set(point.x,actor.world.height(point.x,point.z)+0.065,point.z)
      ring.material.color.set(ok?'#fff4b5':'#e05c37')
      time=tuning.navigation.markerSeconds
    }
    time-=dt
    ring.visible=time>0||actor.path.length>0
    ring.scale.setScalar(1+0.16*Math.cos(6*actor.clock))
  }
}
