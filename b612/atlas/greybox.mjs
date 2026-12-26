import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {prince,rose,ground,crest,crescent,bridge,seat,peaks,trails,shelfHeight} from './layout.js'
import {makeWorld} from './world.js'
import {navigatorFor} from './navigation.js'
import {tuning} from './config.js'
import {chapterConfig} from './chapter.js'
import {closedState} from './folds.js'
// Follow the visible S bends to a point within reach of each crater.
// Reuse these ground targets in the real pointer-input chapter test.
export const climb=[
  [[-9.22,4.47],[-9.44,2.65]],
  [[-8.46,1.25],[-8.53,.25],[-10.53,-1.63],[-13.28,-3.35],[-14.06,-5.52],[-14.83,-7.65]],
  [[-13.25,-9.17],[-10.55,-10.62],[-8.48,-11.01],[-6.95,-13.39],[-4.82,-15.90]]
]
export const descent=[[-1.78,-13.5],[.46,-11.93],[.8,-9.15],[.19,-6.15],[.7,-4.47],
  [.36,-1.44],[-1.42,1.03],[-1.62,2.9]]
export const lookouts=[prince,[-3,8.46],[-8.39,6.13],...climb.map(leg=>leg.at(-1))]
export function walk(layout=[]){
  const state=closedState(),world=makeWorld(layout,undefined,state),plan=navigatorFor(world)
  const p=new Vector3(prince[0],0,prince[1])
  const path=([x,z])=>plan(p,{x,z})
  let distance=0
  function go(dest){
    const route=path(dest)
    assert(route.length,'No route '+JSON.stringify([p.x,p.z,dest,world.blocked(...dest)]))
    for(const q of route){
      const d=Math.hypot(q.x-p.x,q.z-p.z),n=Math.ceil(d/.024)
      distance+=d
      for(let i=n;i;i--)world.move(p,(q.x-p.x)/i,(q.z-p.z)/i)
      assert(Math.hypot(q.x-p.x,q.z-p.z)<.01,'stuck '+JSON.stringify(q))
    }
  }
  function open(key){state[key]=1;state.revision++}
  for(const point of [seat,bridge,climb[0].at(-1),[3.46,1.89]])assert(!path(point).length,'bypass '+point)
  for(const q of [[-3,8.46],[-4.37,8.14],[-6.32,7.78],[-8.39,6.13]])go(q)
  state.removed.fill(true);open('roots')
  for(const [i,leg] of climb.entries()){
    distance=0
    for(const q of leg)go(q)
    const [x,z]=peaks[i]
    assert(Math.hypot(x-p.x,z-p.z)<chapterConfig.ranges[i+3],'out of reach '+i)
    if(i){
      const seconds=distance/tuning.motion.speed
      console.log('Climb',i,seconds.toFixed(2),'seconds at normal walking speed')
      assert(seconds>=6&&seconds<=10,'climb leg pacing '+i)
    }
  }
  assert(!path(seat).length,'pass bypass')
  open('wind')
  for(const q of [...descent,seat])go(q)
  assert(!path([3.46,1.89]).length,'pasture bypass')
  open('shortcut');open('pasture')
  assert(path([-3,8.5]).length===1)
  go([-3,8.5]);go([3.46,1.89])
  console.log('Walked valley, three peaks, pass, garden, shortcut and pasture')
  for(const line of trails)for(const [x,z] of line){
    assert(!world.blocked(x,z),'blocked paving '+[x,z,world.blocked(x,z)])
  }
  // The paving must also be usable along the inside and outside of both
  // S bends. A free centreline alone misses intruding trunks and cut banks.
  const main=trails[1]
  for(let i=1;i<main.length-1;i++){
    const [x,z,half]=main[i]
    if(x>peaks[2][0]||z>peaks[0][1])continue
    const [a,b]=main[i-1],[u,v]=main[i+1],len=Math.hypot(u-a,v-b)
    for(const factor of [-1,-.5,.5,1]){
      const offset=factor*half/len,px=x+(v-b)*offset,pz=z-(u-a)*offset
      assert(!world.blocked(px,pz),'climb edge blocked '+[px,pz])
    }
  }
  for(const [x,z] of lookouts){
    const blocked=Array.from({length:99},(_,i)=>(i+1)/100).some(t=>{
      const a=x+(rose[0]-x)*t,b=z+(rose[1]-z)*t
      const lift=shelfHeight(a,b)
      const top=Math.max(crescent(a,b)<-.15?crest(a,b):0,ground(a,b)+lift)
      return top>(ground(x,z)+1.75)*(1-t)+1.4*t
    })
    assert(blocked,'rose visible from '+[x,z])
  }
  console.log('Six eye-level rose sightlines blocked')
}
if(process.argv[1].endsWith('greybox.mjs'))walk()
