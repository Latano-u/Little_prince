import { DoubleSide, Color } from 'three'
import { paperTextures, paperMaterial } from '../vendor/paperkit-3d.js'

export function cardstock(renderer) {
  const {map,normalMap} = paperTextures(renderer, {
    size:512, seed:612, color:'#faf7f3', unitsPerTile:4.3, fibres:1.25, normalStrength:2.7, mottle:0.055
  })
  const cache = new Map()
  return (color, glow = 0) => {
    const key = color + '/' + glow
    if (!cache.has(key)) {
      const stock = paperMaterial({
        color, map, normalMap, normalScale:0.6, side:DoubleSide,
        emissive: new Color(color), emissiveIntensity: glow
      })
      cache.set(key,stock)
    }
    return cache.get(key)
  }
}
