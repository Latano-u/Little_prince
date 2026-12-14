import { PAPER_LIGHT, paperLights, enableSoftShadows } from '../vendor/paperkit-3d.js'

export function lightStage(scene) {
  PAPER_LIGHT.leak.value.set('#7d5335')
  PAPER_LIGHT.trans.value = 0.16
  const lights = paperLights(scene, {
    key: '#ffdfad', keyIntensity: 3.95, keyDir: [-1,1.48,-0.72],
    fill: '#fff1eb', fillIntensity: 1.32, fillDir: [0.6,0.3,1],
    sky: '#fff0dd', ground: '#ddd0bd', skyIntensity: 0.78,
    mapSize: 2048, shadowExtent: 7.4, distance: 18
  })
  lights.key.shadow.bias = -0.00043
  lights.key.shadow.normalBias = 0.015
  enableSoftShadows(lights.key, {softness:0.12, sheet:0.09, minPenumbra:0.015, maxPenumbra:0.26})
  return lights
}
