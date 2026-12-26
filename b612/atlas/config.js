// Distances marked "Heights" use the standing GLB height after scene scaling.
// Public angles are degrees. Time is in seconds except for DOM double-click timing.
export const DefaultCameraPose=Object.freeze({
  fov:45, pitch:20, distanceHeights:3, behindDegrees:180, resetSeconds:0.6
})
// Original wide lens and the reference distance for the gameplay camera.
export const GardenCameraPose=Object.freeze({
  eye:[-2.31,1.74,13.37],target:[-1.88,0.73,6.36],fov:36.1,
  anchor:[-2.91,.557,6.88],heading:2.87,fullOffsetAspect:1.75
})
// Set useOriginal to true to restore the Phase 4.1 framing and depth of field.
// Pitch describes the boom; tilt is the added optical angle (down is positive).
export const GameplayCamera=Object.freeze({
  useOriginal:false, distanceScale:0.83, pitch:5.5, bodyCenter:0.5, tilt:-1.5,
  blurScale:0.46, extraFocusBand:0.06
})
export function depthOfField(paper,scenic,gameplay){
  return {
    focusBand:0.37+0.47*paper-0.145*scenic+GameplayCamera.extraFocusBand*gameplay,
    ramp:0.42+0.23*paper-0.145*scenic,
    depthWeight:0.55-0.42*paper-0.06*scenic,
    maxBlur:(5-2.8*paper+10*scenic)*(1+(GameplayCamera.blurScale-1)*gameplay)
  }
}
export const tuning={
  chapter:{
    opening:{yaw:.44},
    sunset:{yaw:-.045,pitch:8,seconds:1.4}
  },
  camera:{
    minPitch:-32,maxPitch:85,minHeights:2,
    targetHeights:0.59,near:0.045,far:160,follow:11,zoomDamping:13,recover:7,
    heightResponse:12,clearance:0.17,edgeBlend:0.9,topBlend:0.24,probeStep:0.095,
    modeSeconds:0.95,transitionLift:18,
    mapMin:22,mapMax:96,detailMin:2.7,detailMax:31,overviewPitch:[-47,88],
    orbitDegreesPerPixel:0.27,wheelScale:0.00165,occlusionRadius:0.49,
  },
  motion:{
    speed:2.18,turnRate:13,blendRate:12,maxDt:0.1,substep:1/90,
    stride:1.32,legSwing:0.47,armSwing:0.39,footLift:0.058,
    breathHz:0.285,breath:0.015,windHz:0.83,flutter:0.16,lean:0.38,
    soleCorrection:0.093,scarfWave:0.088,leanResponse:13
  },
  collision:{
    radius:0.225,bankMargin:0.055,rimMargin:0.55,step:0.046,
    approach:0.32,
    stone:{halfLength:1.76,halfWidth:0.67,rail:0.055,railHeight:0.52,top:0.556,rise:0.572},
    wood:{halfLength:1.213,halfWidth:0.68,rail:0.061,railHeight:0.28,top:0.038,rise:0.142},
    // Half-extents in asset space. Circles are used for trunks and rocks.
    boxes:{cottage:[2.14,1.88,5.24],lodge:[2.54,2.41,6.6],garden:[1.56,1.56,0.86],
      fence:[1.56,0.09,1.04],gate:[0.97,0.15,1.37],logs:[0.5,0.55,0.85]},
    radii:{rose:1.28,volcano:1.99,'volcano-smoke':1.99,tree:0.46,fir:0.43,
      'fir-small':0.27,'rock-3':0.67,'rock-2':0.38,outcrop:0.71,barrel:0.47,
      sign:0.18,lamp:0.16,lamb:0.57,sapling:0.14,bush:0.57}
  },
  navigation:{cell:0.18,sampleStep:0.045,markerSeconds:0.96},
  input:{doubleMs:340,slop:6},
  render:{maxPixels:1550000,maxDpr:1.5,shadowSize:2048,blurSamples:12}
}
