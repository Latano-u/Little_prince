import { PerspectiveCamera, MathUtils } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { PaperPost } from '../vendor/paperkit-3d.js'

export function cameraRig(renderer, scene, test) {
  const camera = new PerspectiveCamera(25, 1, 0.3, 80)
  const orbit = new OrbitControls(camera, renderer.domElement)
  orbit.enablePan = false
  orbit.minDistance = 8
  orbit.maxDistance = 38
  orbit.maxPolarAngle = Math.PI * 0.88
  orbit.minPolarAngle = 0.04
  orbit.target.set(0, test ? 0.5 : -1.12, 0)
  const pitch = MathUtils.degToRad(31)
  camera.position.set(0,Math.sin(pitch),Math.cos(pitch)).multiplyScalar(test ? 9 : 24.5).add(orbit.target)
  orbit.update()
  orbit.saveState()
  renderer.domElement.addEventListener('dblclick', () => orbit.reset())
  window.addEventListener('keydown', e => { if (e.key === 'Home') orbit.reset() })
  const lens = new PaperPost(renderer, scene, camera, {
    ao:1.8, aoRadius:0.42, aoBias:0.014, aoTint:'#64341d',
    exposure:0.85, contrast:1.05, saturation:0.88, greenDesat:0.08,
    focusBand:0.44, ramp:0.37, depthWeight:0.42, nearGain:1, maxBlur:5.8, taps:24,
    hazeAmount:0, edgeLine:0.09, grain:0.007, sharpen:0.15, vignette:0.08, falloff:0.13
  })
  function resize() {
    const w = innerWidth, h = innerHeight
    camera.aspect = w/h
    camera.fov = MathUtils.radToDeg(2*Math.atan(Math.tan(MathUtils.degToRad(12.5))/Math.min(1,w/h*0.94)))
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w,h)
    if(scene.background.isTexture) {
      const r=camera.aspect/(4/3)
      const uv=scene.background
      uv.repeat.set(Math.min(1,r),Math.min(1,1/r))
      uv.offset.set((1-uv.repeat.x)/2,(1-uv.repeat.y)/2)
    }
    lens.setSize(renderer.domElement.width, renderer.domElement.height)
  }
  function draw() {
    lens.focus.copy(orbit.target)
    lens.render(0)
  }
  return { orbit, resize, draw }
}
