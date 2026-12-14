import * as T from 'three'
import { cameraRig } from './camera.js'
import { lightStage } from './lighting.js'
import { cardstock } from './materials.js'
import { sample } from './sample.js'
import { garden } from './foliage.js'
import { landmarks } from './landmarks.js'
import { prince } from './prince.js'
import { planet } from './planet.js'
import { sky } from './sky.js'

function start() {
  const test = new URLSearchParams(location.search).has('test')
  const renderer = new T.WebGLRenderer({canvas:document.querySelector('canvas')})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.BasicShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene()
  scene.background = new T.Color('#343853')
  const paper = cardstock(renderer)
  lightStage(scene)
  const rig = cameraRig(renderer,scene,test)
  if(test) sample(scene,paper)
  else {
    scene.background=sky()
    planet(scene,paper)
    landmarks(scene,paper)
    prince(scene,paper,-0.73,2.54)
    garden(scene,paper)
  }
  let pending = false
  function schedule() {
    if (pending) return
    pending=true
    requestAnimationFrame(()=>{
      pending=false
      rig.draw()
    })
  }
  rig.orbit.addEventListener('change',schedule)
  window.addEventListener('resize',()=>{rig.resize(); schedule()})
  rig.resize()
  rig.draw()
  document.querySelector('p').remove()
}
try { start() } catch (error) {
  document.querySelector('p').textContent='场景加载失败。请使用支持 WebGL 2 的浏览器并启用硬件加速。'
  throw error
}
